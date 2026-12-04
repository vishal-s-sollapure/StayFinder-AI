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
      className="group flex flex-col bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E3A2F]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EBE7DF]">
        <StayPhoto
          src={photoUrl}
          artworkVariant={destination.slug}
          alt={`${destination.name}, ${destination.state} — regional hospitality atmosphere`}
          className="h-full w-full"
          zoomOnHover
        />
        <span className="absolute left-3 top-3 border border-[#1F2720]/10 bg-[#F6F4EF]/90 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.15em] text-[#1F2720] backdrop-blur-sm">
          {destination.regionTag}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between pt-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-2xl font-medium leading-tight text-[#1F2720] transition-colors group-hover:text-[#4A5D4E]">
                {destination.name}
              </h3>
              <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.12em] text-[#1F2720]/50">
                {destination.state} · Best {destination.bestSeason}
              </p>
            </div>
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[#1F2720]/15 text-[#1F2720] transition-colors duration-200 group-hover:border-[#2E3A2F] group-hover:bg-[#2E3A2F] group-hover:text-[#F6F4EF]">
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>

          <p className="mt-2.5 text-[13px] leading-relaxed text-[#1F2720]/70">
            {destination.tagline}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#2E3A2F]/10 pt-3.5 text-xs">
          <span className="tabular-nums text-[#1F2720]/60">
            Avg.{' '}
            <strong className="font-semibold text-[#1F2720]">
              {formatInr(destination.averageNightlyInr)}
            </strong>{' '}
            / night
          </span>
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#4A5D4E]">
            {destination.propertyCount ?? 2} stays
          </span>
        </div>
      </div>
    </Link>
  );
}
