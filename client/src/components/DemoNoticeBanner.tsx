import { useState } from 'react';
import { Info, X } from 'lucide-react';
import type { DataSourceMode } from '../types/stay';

const DISMISS_STORAGE_KEY = 'stayfinder_demo_notice_dismissed_v1';

interface DemoNoticeBannerProps {
  source?: DataSourceMode;
  compact?: boolean;
}

function isDismissedInSession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(DISMISS_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function DemoNoticeBanner({
  source = 'api',
  compact = false,
}: DemoNoticeBannerProps) {
  const [dismissed, setDismissed] = useState<boolean>(isDismissedInSession);

  if (dismissed) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore storage failures in restricted contexts
    }
  };

  return (
    <div
      role="status"
      className={`flex items-center justify-between gap-3 rounded-[14px] border border-sand bg-ivory-soft/90 text-xs text-charcoal-muted ${
        compact ? 'px-3.5 py-2' : 'px-4 py-2.5'
      }`}
    >
      <div className="flex min-w-0 items-center gap-2">
        <Info
          className="h-3.5 w-3.5 shrink-0 text-terracotta"
          aria-hidden="true"
        />
        <p className="leading-snug">
          <span className="font-semibold text-charcoal">
            Demonstration catalogue:
          </span>{' '}
          Illustrative photography, seeded stays, and INR tariffs are preview
          data only—not live inventory or real reservations.
          {source === 'fallback' ? ' (Offline fallback active.)' : ''}
        </p>
      </div>

      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Dismiss demonstration notice for this session"
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-charcoal-muted transition-colors hover:bg-ivory-muted hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
