import type {
  DestinationSlug,
  PropertySearchParams,
} from '../types/stay';
import {
  FALLBACK_DESTINATIONS,
  FALLBACK_PROPERTIES,
  filterFallbackProperties,
} from '../data/demoData';
import { ApiHttpError, apiGet } from './apiClient';
import type {
  ApiSuccessResponse,
  DataSourceMode,
  Destination,
  Property,
} from '../types/stay';

export interface FetchResult<T> {
  items: T;
  source: DataSourceMode;
}

export async function fetchDestinations(): Promise<FetchResult<Destination[]>> {
  try {
    const response =
      await apiGet<ApiSuccessResponse<Destination[]>>('/destinations');
    return {
      items: response.data,
      source: 'api',
    };
  } catch {
    return {
      items: FALLBACK_DESTINATIONS,
      source: 'fallback',
    };
  }
}

export async function fetchProperties(
  params: PropertySearchParams = {}
): Promise<FetchResult<Property[]>> {
  try {
    const response = await apiGet<ApiSuccessResponse<Property[]>>(
      '/properties',
      {
        destination: params.destination,
        guests: params.guests,
        category: params.category || undefined,
        minPrice: params.minPrice,
        maxPrice: params.maxPrice,
        minRating: params.minRating,
        amenities:
          params.amenities && params.amenities.length > 0
            ? params.amenities.join(',')
            : undefined,
        featured: params.featured,
        q: params.q,
        sort: params.sort,
      }
    );

    return {
      items: response.data,
      source: 'api',
    };
  } catch (error) {
    if (
      error instanceof ApiHttpError &&
      error.status >= 400 &&
      error.status < 500
    ) {
      throw error;
    }

    return {
      items: filterFallbackProperties(params),
      source: 'fallback',
    };
  }
}

export async function fetchPropertyBySlug(slug: string): Promise<{
  property: Property | null;
  source: DataSourceMode;
  notFoundReason?: string;
}> {
  const trimmed = slug.trim();
  if (!trimmed) {
    return {
      property: null,
      source: 'fallback',
      notFoundReason: 'No stay identifier was provided.',
    };
  }

  try {
    const response = await apiGet<ApiSuccessResponse<Property>>(
      `/properties/${encodeURIComponent(trimmed)}`
    );
    return {
      property: response.data,
      source: 'api',
    };
  } catch (error) {
    if (
      error instanceof ApiHttpError &&
      (error.status === 404 || error.status === 400)
    ) {
      return {
        property: null,
        source: 'api',
        notFoundReason: error.message,
      };
    }

    const fallback = FALLBACK_PROPERTIES.find(
      (item) => item.slug.toLowerCase() === trimmed.toLowerCase()
    );

    return {
      property: fallback ?? null,
      source: 'fallback',
      ...(fallback
        ? {}
        : {
            notFoundReason: `No demonstration property matches "${trimmed}".`,
          }),
    };
  }
}

export function getDestinationContext(slug: DestinationSlug): Destination | undefined {
  return FALLBACK_DESTINATIONS.find((dest) => dest.slug === slug);
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
