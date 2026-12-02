import { useEffect, useState } from 'react';
import { fetchPropertyBySlug } from '../services/stayService';
import type { DataSourceMode, Property } from '../types/stay';

export function usePropertyDetail(slug: string | undefined) {
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [source, setSource] = useState<DataSourceMode>('fallback');
  const [notFoundReason, setNotFoundReason] = useState<string>('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFoundReason('');

    fetchPropertyBySlug(slug ?? '')
      .then((result) => {
        if (!active) return;
        setProperty(result.property);
        setSource(result.source);
        setNotFoundReason(result.notFoundReason ?? '');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  return { property, loading, source, notFoundReason };
}
