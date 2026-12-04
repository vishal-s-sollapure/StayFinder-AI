import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatInr } from '../services/stayService';
import type { Destination } from '../types/stay';
import { getDestinationPhotoUrl } from '../utils/propertyMedia';
import { StayPhoto } from './StayPhoto';

interface DestinationCardProps {
  destination: Destination;
}

export function DestinationCard({ destination }: DestinationCardProps) {
  const photoUrl = getDestinationPhotoUrl(destination.slug);

  return (
    <Link
      to={`/search?destination=${encodeURIComponent(destination.name)}`}
      className="group flex flex-col overflow-hidden rounded-[18px] border border-sand bg-ivory-soft shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-terracotta/60 hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        <StayPhoto
          src={photoUrl}
          artworkVariant={destination.slug}
          alt={`${destination.name}, ${destination.state} — regional hospitality atmosphere`}
          className="h-full w-full"
          zoomOnHover
        />
        <span className="absolute left-3.5 top-3.5 rounded-full border border-sand/90 bg-ivory/95 px-3 py-1 text-[11px] font-semibold tracking-wide text-charcoal shadow-sm backdrop-blur-sm">
          {destination.regionTag}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-2xl font-semibold leading-tight text-charcoal">
                {destination.name}
              </h3>
              <p className="mt-0.5 text-xs font-medium text-charcoal-muted">
                {destination.state} · Best {destination.bestSeason}
              </p>
            </div>
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-sand bg-ivory text-charcoal transition-colors group-hover:border-terracotta group-hover:bg-terracotta group-hover:text-ivory">
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-charcoal-soft">
            {destination.tagline}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-sand/70 pt-3.5 text-xs">
          <span className="tabular-nums text-charcoal-muted">
            Demo avg.{' '}
            <strong className="font-semibold text-charcoal">
              {formatInr(destination.averageNightlyInr)}
            </strong>{' '}
            / night
          </span>
          <span className="font-medium text-sage">
            {destination.propertyCount ?? 2} stays
          </span>
        </div>
      </div>
    </Link>
  );
}
