import type { SupabaseClient } from '@supabase/supabase-js';
import type { DataSource, Property, PropertyQueryFilters } from '../types/api';
import { matchesAmenityFilter } from './propertyService';
import {
  extractStayPreferences,
  generateGroundedExplanation,
  type ConversationTurn,
  type ExtractedStayPreferences,
  type GeminiTransport,
} from './geminiService';
import { listProperties } from './propertyService';

export interface MatchedPropertyRecommendation {
  property: Property;
  matchReason: string;
  matchedCriteria: string[];
}

export interface AssistantQueryResult {
  reply: string;
  matchType: 'exact' | 'alternatives' | 'none' | 'off_topic';
  extractedPreferences: ExtractedStayPreferences;
  recommendations: MatchedPropertyRecommendation[];
  dataSource: DataSource;
  availabilityNote: string | null;
  limitationNote: string | null;
  refinementChips: string[];
}

const KNOWN_CITIES = [
  'bengaluru',
  'coorg',
  'goa',
  'mysuru',
  'mumbai',
  'jaipur',
  'karnataka',
  'maharashtra',
  'rajasthan',
];

const NEARBY_REGION_MAP: Record<string, string[]> = {
  bengaluru: ['bengaluru', 'coorg', 'mysuru'],
  mysuru: ['mysuru', 'coorg', 'bengaluru'],
  coorg: ['coorg', 'mysuru', 'bengaluru'],
  goa: ['goa', 'mumbai'],
  mumbai: ['mumbai', 'goa'],
  jaipur: ['jaipur'],
};

function isKnownDestinationTerm(destination: string | null): boolean {
  if (!destination) return true;
  const lower = destination.trim().toLowerCase();
  return KNOWN_CITIES.some(
    (city) => city === lower || lower.includes(city) || city.includes(lower)
  );
}

function buildDeterministicReason(
  property: Property,
  extracted: ExtractedStayPreferences
): string {
  const parts: string[] = [
    `${property.category} in ${property.neighborhood}, ${property.city} at ₹${property.nightlyPriceInr.toLocaleString('en-IN')}/night (demo)`,
  ];
  if (extracted.guests) {
    parts.push(`fits up to ${property.maxGuests} guests`);
  }
  if (property.amenities.length > 0) {
    parts.push(`includes ${property.amenities.slice(0, 2).join(' and ')}`);
  }
  return `${parts.join(', ')}.`;
}

function buildDeterministicSummary(
  matchType: 'exact' | 'alternatives' | 'none',
  properties: Property[],
  extracted: ExtractedStayPreferences
): string {
  if (matchType === 'none' || properties.length === 0) {
    return 'No stays in our current 6-region Indian demo catalogue match all of those requirements. Try adjusting your budget, guest count, or exploring Bengaluru, Coorg, Goa, Mysuru, Mumbai, or Jaipur.';
  }
  if (matchType === 'alternatives') {
    return `No exact match was found for every constraint, so here are ${properties.length} closest verified demo ${properties.length === 1 ? 'stay' : 'stays'} from our catalogue${extracted.maxPriceInr ? ` keeping budget context in mind` : ''}.`;
  }
  return `Found ${properties.length} verified demo ${properties.length === 1 ? 'stay' : 'stays'} matching your preferences in our catalogue.`;
}

function formatAvailabilityNote(extracted: ExtractedStayPreferences): string | null {
  if (!extracted.checkIn && !extracted.checkOut) return null;
  return 'Dates noted for planning only — live calendar availability is not verified in this demo catalogue.';
}

const AMENITY_CHIP_LABEL: Record<string, string> = {
  wifi: 'Wi-Fi',
  workspace: 'Workspace',
  kitchen: 'Kitchen',
  ac: 'Air conditioning',
  outdoor: 'Courtyard / Outdoor',
  breakfast: 'Breakfast / Coffee',
  parking: 'Parking',
};

const SUPPORTED_DESTINATION_LIST = [
  'Bengaluru',
  'Coorg',
  'Goa',
  'Mysuru',
  'Mumbai',
  'Jaipur',
];

function computeMatchedCriteria(
  property: Property,
  extracted: ExtractedStayPreferences
): string[] {
  const criteria: string[] = [];

  if (extracted.destination) {
    const destLower = extracted.destination.trim().toLowerCase();
    const sameCity =
      property.city.toLowerCase().includes(destLower) ||
      property.destinationSlug.toLowerCase() === destLower ||
      property.state.toLowerCase().includes(destLower);
    if (sameCity) {
      criteria.push(property.city);
    } else if (extracted.nearDestination) {
      criteria.push(`Near ${extracted.destination} (${property.city})`);
    }
  } else {
    criteria.push(property.city);
  }

  if (extracted.guests && property.maxGuests >= extracted.guests) {
    criteria.push(`Fits ${extracted.guests}+ guests`);
  }

  if (
    extracted.maxPriceInr !== null &&
    property.nightlyPriceInr <= extracted.maxPriceInr
  ) {
    criteria.push(`Under ₹${extracted.maxPriceInr.toLocaleString('en-IN')}`);
  }

  if (extracted.category && property.category === extracted.category) {
    criteria.push(property.category);
  }

  for (const amenityToken of extracted.amenities) {
    if (matchesAmenityFilter(property.amenities, amenityToken)) {
      criteria.push(AMENITY_CHIP_LABEL[amenityToken] ?? amenityToken);
    }
  }

  return Array.from(new Set(criteria));
}

function buildLimitationNote(
  matchType: 'exact' | 'alternatives' | 'none' | 'off_topic',
  extracted: ExtractedStayPreferences,
  properties: Property[]
): string | null {
  if (matchType === 'off_topic') return null;

  if (extracted.destination && !isKnownDestinationTerm(extracted.destination)) {
    return `"${extracted.destination}" is outside our 6-city Indian demo catalogue (${SUPPORTED_DESTINATION_LIST.join(', ')}).`;
  }

  if (matchType === 'none') {
    const hints: string[] = [];
    if (extracted.maxPriceInr !== null && extracted.maxPriceInr < 4000) {
      hints.push('catalogue rates start around ₹4,400/night');
    }
    if (extracted.guests !== null && extracted.guests > 6) {
      hints.push('seeded properties accommodate up to 6 guests');
    }
    if (hints.length > 0) {
      return `No exact catalogue stays matched because ${hints.join(' and ')}.`;
    }
    return 'No catalogue stays met every requested filter simultaneously.';
  }

  if (matchType !== 'alternatives' || properties.length === 0) {
    return null;
  }

  const notes: string[] = [];
  if (
    extracted.category &&
    !properties.some((p) => p.category === extracted.category)
  ) {
    notes.push(
      `No "${extracted.category}" stays matched in this selection; showing closest available categories (${Array.from(
        new Set(properties.map((p) => p.category))
      ).join(', ')})`
    );
  }
  if (extracted.maxPriceInr !== null) {
    const withinBudget = properties.some(
      (p) => p.nightlyPriceInr <= extracted.maxPriceInr!
    );
    if (!withinBudget) {
      const lowest = Math.min(...properties.map((p) => p.nightlyPriceInr));
      notes.push(
        `closest stays start at ₹${lowest.toLocaleString('en-IN')}/night (above your ₹${extracted.maxPriceInr.toLocaleString('en-IN')} target)`
      );
    }
  }
  if (extracted.guests !== null) {
    const fitsGuests = properties.some((p) => p.maxGuests >= extracted.guests!);
    if (!fitsGuests) {
      const highestCap = Math.max(...properties.map((p) => p.maxGuests));
      notes.push(`maximum guest capacity shown is ${highestCap} guests`);
    }
  }
  if (extracted.amenities.length > 0) {
    const missingAmenities = extracted.amenities.filter(
      (token) => !properties.some((p) => matchesAmenityFilter(p.amenities, token))
    );
    if (missingAmenities.length > 0) {
      notes.push(
        `could not verify ${missingAmenities
          .map((a) => AMENITY_CHIP_LABEL[a] ?? a)
          .join(', ')} on these listings`
      );
    }
  }

  return notes.length > 0 ? `${notes.join('; ')}.` : null;
}

function buildRefinementChips(
  extracted: ExtractedStayPreferences,
  properties: Property[]
): string[] {
  const chips: string[] = [];

  if (extracted.maxPriceInr === null || extracted.maxPriceInr > 5000) {
    const target = extracted.maxPriceInr
      ? Math.max(4000, extracted.maxPriceInr - 1500)
      : 6500;
    chips.push(`Lower budget under ₹${target.toLocaleString('en-IN')}`);
  } else {
    chips.push('Show stays under ₹9,000');
  }

  if (extracted.category !== 'Coastal Villa') {
    chips.push('Show villas only');
  } else {
    chips.push('Show all stay types');
  }

  if (!extracted.amenities.includes('wifi')) {
    chips.push('Include Wi-Fi');
  } else if (!extracted.amenities.includes('workspace')) {
    chips.push('Include dedicated workspace');
  }

  if (properties.length > 0) {
    chips.push('Find similar stays');
  }

  const currentDest = extracted.destination?.trim().toLowerCase() ?? '';
  const alternateCity =
    SUPPORTED_DESTINATION_LIST.find(
      (city) => !currentDest.includes(city.toLowerCase())
    ) ?? 'Goa';
  chips.push(`Change destination to ${alternateCity}`);

  return chips.slice(0, 5);
}

export async function runAssistantDiscovery(
  params: {
    message: string;
    history?: ConversationTurn[];
    previousPreferences?: Partial<ExtractedStayPreferences>;
  },
  deps?: {
    geminiTransport?: GeminiTransport;
    supabaseClientOverride?: SupabaseClient | null;
  }
): Promise<AssistantQueryResult> {
  const history = params.history ?? [];
  const extracted = await extractStayPreferences(
    params.message,
    history,
    deps?.geminiTransport,
    params.previousPreferences
  );

  if (extracted.intent === 'off_topic') {
    return {
      reply:
        'I can help you discover and compare curated demo stays across Bengaluru, Coorg, Goa, Mysuru, Mumbai, and Jaipur—for example by INR budget, guest count, stay style, or amenities.',
      matchType: 'off_topic',
      extractedPreferences: extracted,
      recommendations: [],
      dataSource: 'supabase',
      availabilityNote: null,
      limitationNote: null,
      refinementChips: [
        'A peaceful villa in Coorg for four guests under ₹8,000',
        'A heritage homestay in Jaipur with a courtyard',
        'A work-friendly apartment in Bengaluru with reliable Wi-Fi',
      ],
    };
  }

  const baseFilters: PropertyQueryFilters = {
    ...(extracted.destination ? { destination: extracted.destination } : {}),
    ...(extracted.guests ? { guests: extracted.guests } : {}),
    ...(extracted.minPriceInr !== null ? { minPrice: extracted.minPriceInr } : {}),
    ...(extracted.maxPriceInr !== null ? { maxPrice: extracted.maxPriceInr } : {}),
    ...(extracted.category ? { category: extracted.category } : {}),
    ...(extracted.amenities.length > 0 ? { amenities: extracted.amenities } : {}),
    sort: extracted.sortPreference,
  };

  let primaryResult = await listProperties(
    baseFilters,
    deps?.supabaseClientOverride
  );
  let matchType: 'exact' | 'alternatives' | 'none' =
    primaryResult.properties.length > 0 ? 'exact' : 'none';
  let candidateProperties = primaryResult.properties;

  // Handle "near <City>" queries (e.g., "family-friendly stays near Bengaluru")
  if (
    extracted.nearDestination &&
    extracted.destination &&
    candidateProperties.length < 2
  ) {
    const nearbyCities =
      NEARBY_REGION_MAP[extracted.destination.trim().toLowerCase()] ?? [];
    if (nearbyCities.length > 1) {
      const nearbyRes = await listProperties(
        {
          guests: extracted.guests ?? undefined,
          minPrice: extracted.minPriceInr ?? undefined,
          maxPrice: extracted.maxPriceInr ?? undefined,
          amenities:
            extracted.amenities.length > 0 ? extracted.amenities : undefined,
          sort: extracted.sortPreference,
        },
        deps?.supabaseClientOverride
      );

      const combined = nearbyRes.properties.filter((p) =>
        nearbyCities.includes(p.destinationSlug)
      );
      if (combined.length > candidateProperties.length) {
        candidateProperties = combined;
        matchType = candidateProperties.length > 0 ? 'exact' : 'none';
      }
    }
  }

  // Fallback alternatives ONLY when destination is known (or omitted) and relaxing
  // secondary constraints yields genuine catalog stays — never fabricate unsupported destinations
  const destinationSupported = isKnownDestinationTerm(extracted.destination);
  if (
    (candidateProperties.length === 0 ||
      extracted.intent === 'budget_alternatives') &&
    destinationSupported
  ) {
    if (candidateProperties.length === 0) {
      const relaxedRes = await listProperties(
        {
          ...(extracted.destination ? { destination: extracted.destination } : {}),
          ...(extracted.guests ? { guests: extracted.guests } : {}),
          ...(extracted.maxPriceInr !== null
            ? { maxPrice: extracted.maxPriceInr }
            : {}),
          sort: 'price_asc',
        },
        deps?.supabaseClientOverride
      );

      if (relaxedRes.properties.length > 0) {
        candidateProperties = relaxedRes.properties;
        matchType = 'alternatives';
        primaryResult = relaxedRes;
      } else if (
        extracted.intent === 'budget_alternatives' &&
        extracted.maxPriceInr !== null
      ) {
        // Check across all 6 regions within budget + guest capacity
        const budgetRes = await listProperties(
          {
            ...(extracted.guests ? { guests: extracted.guests } : {}),
            maxPrice: extracted.maxPriceInr,
            sort: 'price_asc',
          },
          deps?.supabaseClientOverride
        );
        if (budgetRes.properties.length > 0) {
          candidateProperties = budgetRes.properties;
          matchType = 'alternatives';
          primaryResult = budgetRes;
        }
      } else if (
        extracted.destination &&
        (extracted.guests === null || extracted.guests <= 6) &&
        (extracted.maxPriceInr === null || extracted.maxPriceInr >= 4000)
      ) {
        // Near-miss within a supported city (e.g. Coorg for 4 guests at ₹8,200 vs ₹8,000 target)
        const cityOnlyRes = await listProperties(
          {
            destination: extracted.destination,
            sort: 'price_asc',
          },
          deps?.supabaseClientOverride
        );
        if (cityOnlyRes.properties.length > 0) {
          candidateProperties = cityOnlyRes.properties;
          matchType = 'alternatives';
          primaryResult = cityOnlyRes;
        }
      }
    }
  }

  const topProperties = candidateProperties.slice(0, 6);
  if (topProperties.length === 0) {
    matchType = 'none';
  }

  let reply = buildDeterministicSummary(matchType, topProperties, extracted);
  const reasonBySlug = new Map<string, string>();

  try {
    const explanation = await generateGroundedExplanation(
      {
        message: params.message,
        history,
        extracted,
        properties: topProperties,
        matchType,
      },
      deps?.geminiTransport
    );
    reply = explanation.summary;
    for (const item of explanation.reasons) {
      reasonBySlug.set(item.slug, item.reason);
    }
  } catch {
    // Stage 1 extraction & Stage 2 verified DB query already succeeded;
    // keep deterministic grounded explanations if Stage 3 explanation call fails.
  }

  const recommendations: MatchedPropertyRecommendation[] = topProperties.map(
    (property) => ({
      property,
      matchReason:
        reasonBySlug.get(property.slug) ??
        buildDeterministicReason(property, extracted),
      matchedCriteria: computeMatchedCriteria(property, extracted),
    })
  );

  return {
    reply,
    matchType,
    extractedPreferences: extracted,
    recommendations,
    dataSource: primaryResult.source,
    availabilityNote: formatAvailabilityNote(extracted),
    limitationNote: buildLimitationNote(matchType, extracted, topProperties),
    refinementChips: buildRefinementChips(extracted, topProperties),
  };
}
