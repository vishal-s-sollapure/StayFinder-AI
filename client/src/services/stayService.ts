import {
  FALLBACK_DESTINATIONS,
  filterFallbackProperties,
} from '../data/demoData';
import type {
  ApiSuccessResponse,
  DataSourceMode,
  Destination,
  Property,
  PropertySearchParams,
} from '../types/stay';
import { apiGet } from './apiClient';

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
        maxPrice: params.maxPrice,
        featured: params.featured,
        q: params.q,
        sort: params.sort,
      }
    );

    return {
      items: response.data,
      source: 'api',
    };
  } catch {
    return {
      items: filterFallbackProperties(params),
      source: 'fallback',
    };
  }
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
