import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabasePublicClient } from '../config/database';
import { DEMO_DESTINATIONS, DEMO_PROPERTIES } from '../data/demoData';
import type { DataSource, Destination, DestinationSlug } from '../types/api';
import {
  handleSupabaseQueryFailure,
  isSupabaseUnavailableError,
} from '../utils/supabaseErrors';

export interface DestinationWithCount extends Destination {
  propertyCount: number;
}

export interface DestinationListResult {
  destinations: DestinationWithCount[];
  source: DataSource;
}

interface DestinationRow {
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

export function mapDestinationRow(row: DestinationRow): Destination {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    state: row.state,
    regionTag: row.region_tag,
    tagline: row.tagline,
    description: row.description,
    averageNightlyInr: row.average_nightly_inr,
    bestSeason: row.best_season,
    highlights: row.highlights ?? [],
    isDemoData: true,
  };
}

function listDemoDestinationsFallback(): DestinationWithCount[] {
  return DEMO_DESTINATIONS.map((destination) => {
    const propertyCount = DEMO_PROPERTIES.filter(
      (property) => property.destinationSlug === destination.slug
    ).length;

    return {
      ...destination,
      propertyCount,
    };
  });
}

export async function listDestinations(
  clientOverride?: SupabaseClient | null
): Promise<DestinationListResult> {
  const client =
    clientOverride !== undefined ? clientOverride : getSupabasePublicClient();

  if (!client) {
    console.warn(
      '[StayFinder API] Supabase client unavailable; serving controlled demo-data fallback for destinations.'
    );
    return {
      destinations: listDemoDestinationsFallback(),
      source: 'demo-fallback',
    };
  }

  try {
    const [destRes, propRes] = await Promise.all([
      client
        .from('destinations')
        .select(
          'id, slug, name, state, region_tag, tagline, description, average_nightly_inr, best_season, highlights, is_demo_data'
        )
        .order('name', { ascending: true }),
      client
        .from('properties')
        .select('destination_slug')
        .eq('is_published', true),
    ]);

    if (destRes.error) {
      if (isSupabaseUnavailableError(destRes.error)) {
        console.warn(
          `[StayFinder API] Supabase unavailable (${destRes.error.code ?? 'network'}); serving controlled demo-data fallback for destinations.`
        );
        return {
          destinations: listDemoDestinationsFallback(),
          source: 'demo-fallback',
        };
      }
      handleSupabaseQueryFailure('destinations', destRes.error);
    }

    if (propRes.error) {
      if (isSupabaseUnavailableError(propRes.error)) {
        console.warn(
          `[StayFinder API] Supabase unavailable (${propRes.error.code ?? 'network'}); serving controlled demo-data fallback for destinations.`
        );
        return {
          destinations: listDemoDestinationsFallback(),
          source: 'demo-fallback',
        };
      }
      handleSupabaseQueryFailure('destination property counts', propRes.error);
    }

    const countsBySlug = new Map<string, number>();
    for (const row of propRes.data ?? []) {
      const slug = row.destination_slug as string;
      countsBySlug.set(slug, (countsBySlug.get(slug) ?? 0) + 1);
    }

    const destinations: DestinationWithCount[] = (
      (destRes.data ?? []) as DestinationRow[]
    ).map((row) => ({
      ...mapDestinationRow(row),
      propertyCount: countsBySlug.get(row.slug) ?? 0,
    }));

    return {
      destinations,
      source: 'supabase',
    };
  } catch (err) {
    if (isSupabaseUnavailableError(err)) {
      console.warn(
        '[StayFinder API] Supabase unreachable; serving controlled demo-data fallback for destinations.'
      );
      return {
        destinations: listDemoDestinationsFallback(),
        source: 'demo-fallback',
      };
    }
    throw err;
  }
}
