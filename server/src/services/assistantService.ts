import type { SupabaseClient } from '@supabase/supabase-js';
import type { DataSource, Property, PropertyQueryFilters } from '../types/api';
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
}

export interface AssistantQueryResult {
  reply: string;
  matchType: 'exact' | 'alternatives' | 'none' | 'off_topic';
  extractedPreferences: ExtractedStayPreferences;
  recommendations: MatchedPropertyRecommendation[];
  dataSource: DataSource;
  availabilityNote: string | null;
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

export async function runAssistantDiscovery(
  params: {
    message: string;
    history?: ConversationTurn[];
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
    deps?.geminiTransport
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
    })
  );

  return {
    reply,
    matchType,
    extractedPreferences: extracted,
    recommendations,
    dataSource: primaryResult.source,
    availabilityNote: formatAvailabilityNote(extracted),
  };
}
