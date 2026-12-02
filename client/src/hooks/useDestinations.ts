import { useEffect, useState } from 'react';
import { FALLBACK_DESTINATIONS } from '../data/demoData';
import { fetchDestinations } from '../services/stayService';
import type { DataSourceMode, Destination } from '../types/stay';

export function useDestinations() {
  const [destinations, setDestinations] =
    useState<Destination[]>(FALLBACK_DESTINATIONS);
  const [loading, setLoading] = useState<boolean>(true);
  const [source, setSource] = useState<DataSourceMode>('fallback');

  useEffect(() => {
    let active = true;

    fetchDestinations()
      .then((result) => {
        if (!active) return;
        setDestinations(result.items);
        setSource(result.source);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return { destinations, loading, source };
}
