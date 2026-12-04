import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabasePublicClient } from '../config/database';
import { DEMO_DESTINATIONS, DEMO_PROPERTIES } from '../data/demoData';
import type {
  DataSource,
  DestinationSlug,
  Property,
  PropertyCategory,
  PropertyDetail,
  PropertyQueryFilters,
} from '../types/api';
import {
  handleSupabaseQueryFailure,
  isSupabaseUnavailableError,
} from '../utils/supabaseErrors';
import { mapDestinationRow } from './destinationService';

const AMENITY_FILTER_KEYWORDS: Record<string, string[]> = {
  wifi: ['wi-fi', 'wifi'],
  workspace: ['workspace', 'desk', 'work table'],
  kitchen: ['kitchen', 'kitchenette'],
  ac: ['air conditioning'],
  outdoor: [
    'outdoor',
    'balcony',
    'balconies',
    'terrace',
    'deck',
    'lawn',
    'courtyard',
    'veranda',
    'sit-out',
    'trails',
  ],
  breakfast: ['breakfast', 'coffee', 'espresso', 'pour-over', 'tea'],
  parking: ['parking', 'ev charging'],
};

interface AmenityJoinItem {
  amenities:
    | {
        slug: string;
        name: string;
        filter_group: string | null;
      }
    | Array<{
        slug: string;
        name: string;
        filter_group: string | null;
      }>
    | null;
}

export interface PropertyRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  city: string;
  destination_slug: DestinationSlug;
  neighborhood: string;
  state: string;
  category: PropertyCategory;
  nightly_price_inr: number;
  max_guests: number;
  bedrooms: number;
  bathrooms: number;
  rating: number | string;
  review_count: number;
  featured: boolean;
  vibe_tags: string[] | null;
  short_description: string;
  artwork_variant: DestinationSlug;
  is_demo_data: boolean;
  property_amenities?: AmenityJoinItem[] | null;
  destinations?:
    | {
        id: string;
        slug: DestinationSlug;
        name: string;
        state: string;
        region_tag: string;
        tagline: string;
        description: string;
        average_nightly_inr: number;
        best_season: string;
        highlights: string[] | null;
        is_demo_data: boolean;
      }
    | Array<{
        id: string;
        slug: DestinationSlug;
        name: string;
        state: string;
        region_tag: string;
        tagline: string;
        description: string;
        average_nightly_inr: number;
        best_season: string;
        highlights: string[] | null;
        is_demo_data: boolean;
      }>
    | null;
}

interface NormalizedAmenity {
  slug: string;
  name: string;
  filterGroup: string | null;
}

export interface PropertyListResult {
  properties: Property[];
  source: DataSource;
}

export interface PropertyDetailResult {
  property: PropertyDetail | undefined;
  source: DataSource;
}

function extractAmenities(
  joins: AmenityJoinItem[] | null | undefined
): NormalizedAmenity[] {
  const result: NormalizedAmenity[] = [];
  for (const join of joins ?? []) {
    if (!join.amenities) continue;
    const entries = Array.isArray(join.amenities)
      ? join.amenities
      : [join.amenities];
    for (const entry of entries) {
      if (entry?.name) {
        result.push({
          slug: entry.slug,
          name: entry.name,
          filterGroup: entry.filter_group,
        });
      }
    }
  }
  return result;
}

export function mapPropertyRow(row: PropertyRow): {
  property: PropertyDetail;
  amenityMeta: NormalizedAmenity[];
} {
  const amenityMeta = extractAmenities(row.property_amenities);
  const rawDest = Array.isArray(row.destinations)
    ? row.destinations[0]
    : row.destinations;
  const destination = rawDest ? mapDestinationRow(rawDest) : undefined;

  return {
    property: {
      id: row.id,
      slug: row.slug,
      title: row.title,
      subtitle: row.subtitle,
      city: row.city,
      destinationSlug: row.destination_slug,
      neighborhood: row.neighborhood,
      state: row.state,
      category: row.category,
      nightlyPriceInr: row.nightly_price_inr,
      maxGuests: row.max_guests,
      bedrooms: row.bedrooms,
      bathrooms: row.bathrooms,
      rating: Number(row.rating),
      reviewCount: row.review_count,
      featured: row.featured,
      amenities: amenityMeta.map((a) => a.name),
      vibeTags: row.vibe_tags ?? [],
      shortDescription: row.short_description,
      artworkVariant: row.artwork_variant,
      isDemoData: true,
      ...(destination ? { destination } : {}),
    },
    amenityMeta,
  };
}

export function matchesAmenityFilter(
  propertyAmenities: string[],
  requestedAmenity: string,
  amenityMeta?: NormalizedAmenity[]
): boolean {
  const token = requestedAmenity.trim().toLowerCase();
  if (!token) return true;

  if (amenityMeta?.some((a) => a.filterGroup?.toLowerCase() === token || a.slug.toLowerCase() === token)) {
    return true;
  }

  const keywords = AMENITY_FILTER_KEYWORDS[token] ?? [token];
  const normalizedAmenities = propertyAmenities.map((item) => item.toLowerCase());

  return normalizedAmenities.some((amenity) =>
    keywords.some((keyword) => amenity.includes(keyword))
  );
}

function listDemoPropertiesFallback(filters: PropertyQueryFilters = {}): Property[] {
  const normalizedDestination = filters.destination?.trim().toLowerCase();
  const normalizedSearch = filters.q?.trim().toLowerCase();

  let results = DEMO_PROPERTIES.filter((property) => {
    if (normalizedDestination && normalizedDestination !== 'all') {
      const matchesCity =
        property.destinationSlug.toLowerCase() === normalizedDestination ||
        property.city.toLowerCase().includes(normalizedDestination) ||
        property.neighborhood.toLowerCase().includes(normalizedDestination) ||
        property.state.toLowerCase().includes(normalizedDestination);
      if (!matchesCity) return false;
    }

    if (typeof filters.guests === 'number' && property.maxGuests < filters.guests) {
      return false;
    }

    if (filters.category && property.category !== filters.category) {
      return false;
    }

    if (
      typeof filters.minPrice === 'number' &&
      property.nightlyPriceInr < filters.minPrice
    ) {
      return false;
    }

    if (
      typeof filters.maxPrice === 'number' &&
      property.nightlyPriceInr > filters.maxPrice
    ) {
      return false;
    }

    if (
      typeof filters.minRating === 'number' &&
      property.rating < filters.minRating
    ) {
      return false;
    }

    if (filters.slugs && filters.slugs.length > 0) {
      if (!filters.slugs.includes(property.slug)) {
        return false;
      }
    }

    if (filters.amenities && filters.amenities.length > 0) {
      const hasAllRequested = filters.amenities.every((requested) =>
        matchesAmenityFilter(property.amenities, requested)
      );
      if (!hasAllRequested) return false;
    }

    if (typeof filters.featured === 'boolean' && property.featured !== filters.featured) {
      return false;
    }

    if (normalizedSearch) {
      const searchableText = [
        property.title,
        property.subtitle,
        property.city,
        property.neighborhood,
        property.state,
        property.category,
        ...property.vibeTags,
        ...property.amenities,
      ]
        .join(' ')
        .toLowerCase();

      if (!searchableText.includes(normalizedSearch)) return false;
    }

    return true;
  });

  switch (filters.sort) {
    case 'price_asc':
      results = [...results].sort((a, b) => a.nightlyPriceInr - b.nightlyPriceInr);
      break;
    case 'price_desc':
      results = [...results].sort((a, b) => b.nightlyPriceInr - a.nightlyPriceInr);
      break;
    case 'rating_desc':
      results = [...results].sort((a, b) => b.rating - a.rating);
      break;
    case 'featured':
    default:
      results = [...results].sort((a, b) => {
        if (a.featured !== b.featured) {
          return a.featured ? -1 : 1;
        }
        return b.rating - a.rating;
      });
      break;
  }

  return results;
}

function sanitizePostgrestFilterTerm(value: string): string {
  return value.replace(/[,()%*\\]/g, ' ').trim();
}

export async function listProperties(
  filters: PropertyQueryFilters = {},
  clientOverride?: SupabaseClient | null
): Promise<PropertyListResult> {
  const client =
    clientOverride !== undefined ? clientOverride : getSupabasePublicClient();

  if (!client) {
    console.warn(
      '[StayFinder API] Supabase client unavailable; serving controlled demo-data fallback for properties.'
    );
    return {
      properties: listDemoPropertiesFallback(filters),
      source: 'demo-fallback',
    };
  }

  try {
    let query = client
      .from('properties')
      .select(
        `
        id, slug, title, subtitle, city, destination_slug, neighborhood, state,
        category, nightly_price_inr, max_guests, bedrooms, bathrooms, rating,
        review_count, featured, vibe_tags, short_description, artwork_variant,
        is_demo_data,
        property_amenities (
          amenities ( slug, name, filter_group )
        )
      `
      )
      .eq('is_published', true);

    const normalizedDestination = filters.destination?.trim();
    if (normalizedDestination && normalizedDestination.toLowerCase() !== 'all') {
      const safeTerm = sanitizePostgrestFilterTerm(normalizedDestination);
      if (safeTerm) {
        query = query.or(
          `destination_slug.ilike.%${safeTerm}%,city.ilike.%${safeTerm}%,neighborhood.ilike.%${safeTerm}%,state.ilike.%${safeTerm}%`
        );
      }
    }

    if (typeof filters.guests === 'number') {
      query = query.gte('max_guests', filters.guests);
    }

    if (filters.category) {
      query = query.eq('category', filters.category);
    }

    if (typeof filters.minPrice === 'number') {
      query = query.gte('nightly_price_inr', filters.minPrice);
    }

    if (typeof filters.maxPrice === 'number') {
      query = query.lte('nightly_price_inr', filters.maxPrice);
    }

    if (typeof filters.minRating === 'number') {
      query = query.gte('rating', filters.minRating);
    }

    if (filters.slugs && filters.slugs.length > 0) {
      query = query.in('slug', filters.slugs);
    }

    if (typeof filters.featured === 'boolean') {
      query = query.eq('featured', filters.featured);
    }

    switch (filters.sort) {
      case 'price_asc':
        query = query.order('nightly_price_inr', { ascending: true });
        break;
      case 'price_desc':
        query = query.order('nightly_price_inr', { ascending: false });
        break;
      case 'rating_desc':
        query = query.order('rating', { ascending: false });
        break;
      case 'featured':
      default:
        query = query
          .order('featured', { ascending: false })
          .order('rating', { ascending: false });
        break;
    }

    const { data, error } = await query;

    if (error) {
      if (isSupabaseUnavailableError(error)) {
        console.warn(
          `[StayFinder API] Supabase unavailable (${error.code ?? 'network'}); serving controlled demo-data fallback for properties.`
        );
        return {
          properties: listDemoPropertiesFallback(filters),
          source: 'demo-fallback',
        };
      }
      handleSupabaseQueryFailure('properties', error);
    }

    const mapped = ((data ?? []) as PropertyRow[]).map(mapPropertyRow);
    const normalizedSearch = filters.q?.trim().toLowerCase();

    const filtered = mapped.filter(({ property, amenityMeta }) => {
      if (filters.amenities && filters.amenities.length > 0) {
        const hasAllRequested = filters.amenities.every((requested) =>
          matchesAmenityFilter(property.amenities, requested, amenityMeta)
        );
        if (!hasAllRequested) return false;
      }

      if (normalizedSearch) {
        const searchableText = [
          property.title,
          property.subtitle,
          property.city,
          property.neighborhood,
          property.state,
          property.category,
          ...property.vibeTags,
          ...property.amenities,
        ]
          .join(' ')
          .toLowerCase();

        if (!searchableText.includes(normalizedSearch)) return false;
      }

      return true;
    });

    return {
      properties: filtered.map(({ property }) => property),
      source: 'supabase',
    };
  } catch (err) {
    if (isSupabaseUnavailableError(err)) {
      console.warn(
        '[StayFinder API] Supabase unreachable; serving controlled demo-data fallback for properties.'
      );
      return {
        properties: listDemoPropertiesFallback(filters),
        source: 'demo-fallback',
      };
    }
    throw err;
  }
}

function getDemoPropertyFallbackBySlug(
  slug: string
): PropertyDetail | undefined {
  const normalized = slug.trim().toLowerCase();
  const prop = DEMO_PROPERTIES.find(
    (item) => item.slug.toLowerCase() === normalized
  );
  if (!prop) return undefined;

  const dest = DEMO_DESTINATIONS.find((d) => d.slug === prop.destinationSlug);
  return {
    ...prop,
    ...(dest ? { destination: dest } : {}),
  };
}

export async function getPropertyBySlug(
  slug: string,
  clientOverride?: SupabaseClient | null
): Promise<PropertyDetailResult> {
  const normalized = slug.trim().toLowerCase();
  const client =
    clientOverride !== undefined ? clientOverride : getSupabasePublicClient();

  if (!client) {
    console.warn(
      '[StayFinder API] Supabase client unavailable; serving controlled demo-data fallback for property detail.'
    );
    return {
      property: getDemoPropertyFallbackBySlug(normalized),
      source: 'demo-fallback',
    };
  }

  try {
    const { data, error } = await client
      .from('properties')
      .select(
        `
        id, slug, title, subtitle, city, destination_slug, neighborhood, state,
        category, nightly_price_inr, max_guests, bedrooms, bathrooms, rating,
        review_count, featured, vibe_tags, short_description, artwork_variant,
        is_demo_data,
        destinations (
          id, slug, name, state, region_tag, tagline, description,
          average_nightly_inr, best_season, highlights, is_demo_data
        ),
        property_amenities (
          amenities ( slug, name, filter_group )
        )
      `
      )
      .eq('slug', normalized)
      .eq('is_published', true)
      .maybeSingle();

    if (error) {
      if (isSupabaseUnavailableError(error)) {
        console.warn(
          `[StayFinder API] Supabase unavailable (${error.code ?? 'network'}); serving controlled demo-data fallback for property detail.`
        );
        return {
          property: getDemoPropertyFallbackBySlug(normalized),
          source: 'demo-fallback',
        };
      }
      handleSupabaseQueryFailure(`property "${normalized}"`, error);
    }

    if (!data) {
      return {
        property: undefined,
        source: 'supabase',
      };
    }

    const { property } = mapPropertyRow(data as PropertyRow);
    return {
      property,
      source: 'supabase',
    };
  } catch (err) {
    if (isSupabaseUnavailableError(err)) {
      console.warn(
        '[StayFinder API] Supabase unreachable; serving controlled demo-data fallback for property detail.'
      );
      return {
        property: getDemoPropertyFallbackBySlug(normalized),
        source: 'demo-fallback',
      };
    }
    throw err;
  }
}
