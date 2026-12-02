import { Info } from 'lucide-react';
import type { DataSourceMode } from '../types/stay';

interface DemoNoticeBannerProps {
  source?: DataSourceMode;
  compact?: boolean;
}

export function DemoNoticeBanner({
  source = 'api',
  compact = false,
}: DemoNoticeBannerProps) {
  return (
    <div
      className={`flex items-start gap-2.5 rounded-2xl border border-sand bg-ivory-soft text-xs text-charcoal-soft ${
        compact ? 'px-3.5 py-2.5' : 'px-4 py-3'
      }`}
      role="status"
    >
      <Info
        className="mt-0.5 h-4 w-4 shrink-0 text-terracotta-dark"
        aria-hidden="true"
      />
      <p className="leading-relaxed">
        <span className="font-semibold text-charcoal">
          Demonstration Catalogue:
        </span>{' '}
        All stays, tariffs, and destinations shown here are seeded demonstration
        records for Phase 2 preview and do not represent live bookable listings.
        {source === 'fallback'
          ? ' Showing local demonstration catalogue (backend API not connected).'
          : ' Loaded from the StayFinder AI REST API.'}
      </p>
    </div>
  );
}
