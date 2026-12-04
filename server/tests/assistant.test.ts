import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApp } from '../src/app';
import { runAssistantDiscovery } from '../src/services/assistantService';
import {
  extractStayPreferences,
  generateGroundedExplanation,
  type GeminiTransport,
} from '../src/services/geminiService';

test('extractStayPreferences validates output and normalizes inverted price bounds', async () => {
  const mockTransport: GeminiTransport = async () =>
    JSON.stringify({
      intent: 'search',
      destination: 'Bengaluru',
      nearDestination: false,
      checkIn: null,
      checkOut: null,
      guests: 2,
      minPriceInr: 9000,
      maxPriceInr: 5000,
      category: 'Boutique Loft',
      amenities: ['wifi', 'workspace'],
      travelPreferences: ['work-friendly'],
      sortPreference: 'featured',
      keywords: null,
    });

  const extracted = await extractStayPreferences(
    'Work-friendly apartment in Bengaluru between 5000 and 9000 with Wi-Fi',
    [],
    mockTransport
  );

  assert.equal(extracted.destination, 'Bengaluru');
  assert.equal(extracted.category, 'Boutique Loft');
  assert.equal(extracted.minPriceInr, 5000);
  assert.equal(extracted.maxPriceInr, 9000);
  assert.deepEqual(extracted.amenities, ['wifi', 'workspace']);
});

test('extractStayPreferences forwards previousPreferences context in user prompt', async () => {
  let capturedPrompt = '';
  const mockTransport: GeminiTransport = async ({ userPrompt }) => {
    capturedPrompt = userPrompt;
    return JSON.stringify({
      intent: 'search',
      destination: 'Jaipur',
      nearDestination: false,
      checkIn: null,
      checkOut: null,
      guests: 4,
      minPriceInr: null,
      maxPriceInr: 7000,
      category: 'Heritage Haveli',
      amenities: ['wifi', 'outdoor'],
      travelPreferences: ['courtyard'],
      sortPreference: 'price_asc',
      keywords: null,
    });
  };

  await extractStayPreferences(
    'Include Wi-Fi',
    [{ role: 'user', content: 'A heritage homestay in Jaipur with a courtyard' }],
    mockTransport,
    { destination: 'Jaipur', category: 'Heritage Haveli', amenities: ['outdoor'] }
  );

  assert.match(capturedPrompt, /<previous_preferences>/);
  assert.match(capturedPrompt, /"destination":"Jaipur"/);
});

test('generateGroundedExplanation strips hallucinated property slugs from Gemini output', async () => {
  const mockTransport: GeminiTransport = async () =>
    JSON.stringify({
      summary: 'Here is our verified Bengaluru loft with fast Wi-Fi.',
      reasons: [
        {
          slug: 'indiranagar-canopy-loft',
          reason: 'Boutique Loft in Indiranagar with fast fiber Wi-Fi and dedicated workspace.',
        },
        {
          slug: 'invented-fake-palace',
          reason: 'Luxury palace that does not exist in database.',
        },
      ],
    });

  const result = await generateGroundedExplanation(
    {
      message: 'Work-friendly loft in Bengaluru',
      history: [],
      extracted: {
        intent: 'search',
        destination: 'Bengaluru',
        nearDestination: false,
        checkIn: null,
        checkOut: null,
        guests: 2,
        minPriceInr: null,
        maxPriceInr: null,
        category: 'Boutique Loft',
        amenities: ['wifi'],
        travelPreferences: [],
        sortPreference: 'featured',
        keywords: null,
      },
      properties: [
        {
          id: 'prop-1',
          slug: 'indiranagar-canopy-loft',
          title: 'Indiranagar Canopy Loft',
          subtitle: 'Airy loft',
          city: 'Bengaluru',
          destinationSlug: 'bengaluru',
          neighborhood: 'Indiranagar',
          state: 'Karnataka',
          category: 'Boutique Loft',
          nightlyPriceInr: 5400,
          maxGuests: 3,
          bedrooms: 1,
          bathrooms: 1,
          rating: 4.88,
          reviewCount: 41,
          featured: true,
          vibeTags: ['workation'],
          shortDescription: 'Work-ready loft.',
          amenities: ['Fast Fiber Wi-Fi', 'Dedicated Workspace'],
          artworkVariant: 'bengaluru',
          isDemoData: true,
        },
      ],
      matchType: 'exact',
    },
    mockTransport
  );

  assert.equal(result.reasons.length, 1);
  assert.equal(result.reasons[0]?.slug, 'indiranagar-canopy-loft');
});

test('runAssistantDiscovery handles Coorg villa < 8000 for 4 guests honestly as catalog alternatives', async () => {
  let callCount = 0;
  const mockTransport: GeminiTransport = async () => {
    callCount += 1;
    if (callCount === 1) {
      return JSON.stringify({
        intent: 'search',
        destination: 'Coorg',
        nearDestination: false,
        checkIn: null,
        checkOut: null,
        guests: 4,
        minPriceInr: null,
        maxPriceInr: 8000,
        category: 'Coastal Villa',
        amenities: [],
        travelPreferences: ['peaceful'],
        sortPreference: 'featured',
        keywords: null,
      });
    }
    return JSON.stringify({
      summary:
        'Coorg does not have Coastal Villas, and Arabica Mist Veranda fits 4 guests at ₹8,200/night (demo), slightly above your ₹8,000 target.',
      reasons: [
        {
          slug: 'pollibetta-arabica-veranda',
          reason: 'Estate Cottage in Pollibetta Ridge for up to 4 guests at ₹8,200/night demo tariff.',
        },
      ],
    });
  };

  const discovery = await runAssistantDiscovery(
    { message: 'A peaceful villa in Coorg for four guests under ₹8,000 per night' },
    {
      geminiTransport: mockTransport,
      supabaseClientOverride: null,
    }
  );

  assert.equal(discovery.matchType, 'alternatives');
  assert.ok(discovery.recommendations.length >= 1);
  assert.ok(
    discovery.recommendations.every((r) => r.property.destinationSlug === 'coorg')
  );
  assert.ok(discovery.limitationNote);
  assert.match(discovery.limitationNote, /Coastal Villa/);
  assert.ok(discovery.refinementChips.length >= 3);
});

test('runAssistantDiscovery returns matchType=none for unsupported cities without inventing stays', async () => {
  const mockTransport: GeminiTransport = async () =>
    JSON.stringify({
      intent: 'search',
      destination: 'Shimla',
      nearDestination: false,
      checkIn: null,
      checkOut: null,
      guests: 2,
      minPriceInr: null,
      maxPriceInr: 7000,
      category: null,
      amenities: [],
      travelPreferences: [],
      sortPreference: 'featured',
      keywords: null,
    });

  const discovery = await runAssistantDiscovery(
    { message: 'Cottage in Shimla under ₹7,000' },
    {
      geminiTransport: mockTransport,
      supabaseClientOverride: null,
    }
  );

  assert.equal(discovery.matchType, 'none');
  assert.equal(discovery.recommendations.length, 0);
  assert.ok(discovery.limitationNote);
  assert.match(discovery.limitationNote, /Shimla/);
});

test('runAssistantDiscovery resolves exact Jaipur heritage haveli with courtyard & grounded matchedCriteria', async () => {
  let callCount = 0;
  const mockTransport: GeminiTransport = async () => {
    callCount += 1;
    if (callCount === 1) {
      return JSON.stringify({
        intent: 'search',
        destination: 'Jaipur',
        nearDestination: false,
        checkIn: null,
        checkOut: null,
        guests: null,
        minPriceInr: null,
        maxPriceInr: null,
        category: 'Heritage Haveli',
        amenities: ['outdoor'],
        travelPreferences: ['heritage', 'courtyard'],
        sortPreference: 'featured',
        keywords: null,
      });
    }
    return JSON.stringify({
      summary: 'Found a restored Heritage Haveli in Jaipur with a sunlit courtyard.',
      reasons: [
        {
          slug: 'civil-lines-sandstone-haveli',
          reason: 'Restored Heritage Haveli in Civil Lines featuring a lime-plaster courtyard.',
        },
      ],
    });
  };

  const discovery = await runAssistantDiscovery(
    { message: 'A heritage homestay in Jaipur with a courtyard' },
    {
      geminiTransport: mockTransport,
      supabaseClientOverride: null,
    }
  );

  assert.equal(discovery.matchType, 'exact');
  assert.equal(discovery.recommendations.length, 1);
  assert.equal(
    discovery.recommendations[0]?.property.slug,
    'civil-lines-sandstone-haveli'
  );
  assert.ok(
    discovery.recommendations[0]?.matchedCriteria.includes('Jaipur')
  );
  assert.ok(
    discovery.recommendations[0]?.matchedCriteria.includes('Heritage Haveli')
  );
  assert.ok(
    discovery.recommendations[0]?.matchedCriteria.includes('Courtyard / Outdoor')
  );
});

test('Assistant HTTP routes validate payloads strictly and return starter suggestions', async () => {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

  try {
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    const baseUrl = `http://127.0.0.1:${addr.port}/api/v1/assistant`;

    const sugRes = await fetch(`${baseUrl}/suggestions`);
    assert.equal(sugRes.status, 200);
    const sugBody = (await sugRes.json()) as { success: boolean; data: string[] };
    assert.equal(sugBody.success, true);
    assert.ok(sugBody.data.length >= 3);

    const shortRes = await fetch(`${baseUrl}/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'a' }),
    });
    assert.equal(shortRes.status, 400);

    const strictRes = await fetch(`${baseUrl}/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Goa villa', unexpectedField: true }),
    });
    assert.equal(strictRes.status, 400);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
});
