import { useState } from 'react';
import { ArrowRight, Heart, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useWishlist } from '../hooks/useWishlist';
import { formatInr } from '../services/stayService';
import type { Property } from '../types/stay';
import { getPropertyPhotoUrl } from '../utils/propertyMedia';
import { StayPhoto } from './StayPhoto';

interface PropertyCardProps {
  property: Property;
  searchContext?: {
    checkIn?: string;
    checkOut?: string;
    guests?: number;
  };
  nightsCount?: number | null;
  matchLabel?: string;
}

export function PropertyCard({
  property,
  searchContext,
  nightsCount,
  matchLabel,
}: PropertyCardProps) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [toggling, setToggling] = useState(false);
  const saved = isWishlisted(property.slug);

  const handleToggleWishlist = async () => {
    if (toggling) return;
    setToggling(true);
    try {
      await toggleWishlist(property.slug);
    } finally {
      setToggling(false);
    }
  };

  const detailParams = new URLSearchParams();
  if (searchContext?.checkIn) detailParams.set('checkIn', searchContext.checkIn);
  if (searchContext?.checkOut) detailParams.set('checkOut', searchContext.checkOut);
  if (searchContext?.guests) detailParams.set('guests', String(searchContext.guests));
  const detailQuery = detailParams.toString();
  const detailHref = detailQuery
    ? `/stays/${property.slug}?${detailQuery}`
    : `/stays/${property.slug}`;

  const photoUrl = getPropertyPhotoUrl(property);
  const hoverVibeLabel = matchLabel || property.vibeTags?.[0] || 'AI Vibe Match';

  return (
    <article className="group flex flex-col bg-transparent">
      {/* 1. Portrait 3:4 Editorial Gallery Image Frame */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#EBE7DF]">
        <Link
          to={detailHref}
          aria-label={`View details for ${property.title}`}
          className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2E3A2F]"
        >
          <StayPhoto
            src={photoUrl}
            artworkVariant={property.artworkVariant}
            alt={`${property.title} — ${property.category} in ${property.neighborhood}, ${property.city}`}
            className="h-full w-full"
            zoomOnHover
          />
        </Link>

        {/* Subtle Frosted AI Vibe Pill on Hover */}
        <div className="pointer-events-none absolute bottom-3 left-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <span className="inline-flex items-center gap-1.5 border border-[#1F2720]/10 bg-[#F6F4EF]/90 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#1F2720] backdrop-blur-sm">
            <Sparkles className="h-2.5 w-2.5 text-[#4A5D4E]" aria-hidden="true" />
            <span>{hoverVibeLabel}</span>
          </span>
        </div>

        {/* Minimalist Wishlist Action */}
        <div className="pointer-events-none absolute right-3 top-3 flex items-center justify-end">
          <button
            type="button"
            disabled={toggling}
            onClick={() => {
              void handleToggleWishlist();
            }}
            aria-pressed={saved}
            aria-label={
              saved
                ? `Remove ${property.title} from saved stays`
                : `Save ${property.title} to shortlist`
            }
            title={saved ? 'Saved in shortlist (click to remove)' : 'Save to shortlist'}
            className={`pointer-events-auto inline-flex min-h-[34px] items-center justify-center gap-1.5 border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E3A2F] ${
              saved
                ? 'border-[#2E3A2F] bg-[#2E3A2F] px-2.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#F6F4EF]'
                : 'w-[34px] border-[#1F2720]/15 bg-[#F6F4EF]/85 text-[#1F2720] opacity-90 backdrop-blur-sm hover:border-[#2E3A2F] hover:bg-[#F6F4EF] group-hover:opacity-100'
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            {saved && <span>Saved</span>}
          </button>
        </div>
      </div>

      {/* 2. Gallery Typography & Metadata */}
      <div className="flex flex-1 flex-col justify-between pt-5">
        <div>
          {/* Category Label + Micro Action */}
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-medium uppercase tracking-[0.15em] text-[#4A5D4E]">
              {property.category}
            </span>
            <Link
              to={detailHref}
              className="inline-flex shrink-0 items-center gap-1 text-xs font-normal text-[#1F2720]/50 transition-colors duration-200 hover:text-[#1F2720] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E3A2F]"
            >
              <span>View Details</span>
              <ArrowRight
                className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          {/* Serif Stay Title */}
          <h3 className="mt-2 font-display text-[23px] font-medium leading-[1.2] tracking-[-0.01em] text-[#1F2720]">
            <Link
              to={detailHref}
              className="transition-colors duration-200 hover:text-[#4A5D4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E3A2F]"
            >
              {property.title}
            </Link>
          </h3>

          {/* Location Subtitle */}
          <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.12em] text-[#1F2720]/50">
            {property.neighborhood}, {property.city}
          </p>

          {/* Editorial 2-Line Description */}
          {property.shortDescription && (
            <p className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-[#1F2720]/70">
              {property.shortDescription}
            </p>
          )}
        </div>

        {/* 3. Sharp 1px Top-Bordered INR Price Footer */}
        <div className="mt-5 flex items-baseline justify-between gap-2 border-t border-[#2E3A2F]/10 pt-3.5">
          <p
            className="nightly-price text-xs text-[#1F2720]/60"
            title="Illustrative nightly demo rate excluding GST"
          >
            <span>Starting from </span>
            <strong className="price-amount text-sm font-semibold text-[#1F2720]">
              {formatInr(property.nightlyPriceInr)}
            </strong>{' '}
            <span className="text-[11px] text-[#1F2720]/50">+ GST</span>
          </p>

          {nightsCount && nightsCount > 0 ? (
            <span className="price-amount text-[11px] font-medium text-[#4A5D4E]">
              {formatInr(property.nightlyPriceInr * nightsCount)} demo total
            </span>
          ) : (
            <span
              className="price-amount text-[11px] font-medium text-[#1F2720]/50"
              title="Seeded catalogue rating & capacity"
            >
              ★ {property.rating.toFixed(1)} · {property.maxGuests} guests
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
