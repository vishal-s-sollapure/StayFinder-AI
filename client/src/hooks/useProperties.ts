import { useEffect, useState } from 'react';
import { filterFallbackProperties } from '../data/demoData';
import { fetchProperties } from '../services/stayService';
import type {
  DataSourceMode,
  Property,
  PropertySearchParams,
} from '../types/stay';

export function useProperties(params: PropertySearchParams) {
  const [properties, setProperties] = useState<Property[]>(() =>
    filterFallbackProperties(params)
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [source, setSource] = useState<DataSourceMode>('fallback');
  const [error, setError] = useState<string>('');

  const key = JSON.stringify({
    destination: params.destination ?? '',
    guests: params.guests ?? '',
    category: params.category ?? '',
    minPrice: params.minPrice ?? '',
    maxPrice: params.maxPrice ?? '',
    minRating: params.minRating ?? '',
    amenities: params.amenities ?? [],
    featured: params.featured ?? '',
    q: params.q ?? '',
    sort: params.sort ?? 'featured',
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    fetchProperties(params)
      .then((result) => {
        if (!active) return;
        setProperties(result.items);
        setSource(result.source);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setProperties([]);
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load demonstration properties.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { properties, loading, source, error };
}
