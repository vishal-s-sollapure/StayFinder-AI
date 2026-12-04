import { useState } from 'react';
import { ArrowRight, Heart, Star } from 'lucide-react';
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
}

export function PropertyCard({
  property,
  searchContext,
  nightsCount,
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

  return (
    <article className="group flex flex-col overflow-hidden rounded-[16px] border border-sand bg-ivory-soft shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-sand-dark hover:shadow-card-hover">
      {/* 1. Editorial Property Image */}
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-sand bg-ivory-muted">
        <Link
          to={detailHref}
          aria-label={`View details for ${property.title}`}
          className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-terracotta"
        >
          <StayPhoto
            src={photoUrl}
            artworkVariant={property.artworkVariant}
            alt={`${property.title} — ${property.category} in ${property.neighborhood}, ${property.city}`}
            className="h-full w-full"
            zoomOnHover
          />
        </Link>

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
                ? `Remove ${property.title} from wishlist`
                : `Save ${property.title} to wishlist`
            }
            title={saved ? 'Saved in wishlist (click to remove)' : 'Save to wishlist'}
            className={`pointer-events-auto inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full border shadow-sm transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
              saved
                ? 'border-terracotta bg-terracotta px-2.5 text-[11px] font-semibold text-[var(--accent-primary-text)]'
                : 'w-9 border-sand bg-ivory-soft/95 text-charcoal hover:border-terracotta hover:bg-ivory-muted hover:text-terracotta-dark'
            }`}
          >
            <Heart
              className={`h-4 w-4 ${saved ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            {saved && <span>Saved</span>}
          </button>
        </div>
      </div>

      {/* Editorial Rooms & Suites Inspired Card Body */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div className="space-y-1.5">
          {/* Top Category Kicker + View Details Micro-Link */}
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-semibold uppercase tracking-[0.08em] text-sage">
              {property.category}
            </span>
            <Link
              to={detailHref}
              className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-charcoal-muted transition-colors duration-150 hover:text-terracotta-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            >
              <span>View Details</span>
              <ArrowRight
                className="h-3 w-3 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          {/* 2. Property Name */}
          <h3 className="font-display text-[20px] font-semibold leading-snug tracking-[-0.01em] text-charcoal">
            <Link
              to={detailHref}
              className="rounded transition-colors duration-150 hover:text-terracotta-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            >
              {property.title}
            </Link>
          </h3>

          {/* 3. Location + 4. Rating & Demo Disclosure */}
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs">
            <span className="truncate font-medium text-charcoal-muted">
              {property.neighborhood}, {property.city}
            </span>
            <span
              className="price-amount inline-flex shrink-0 items-center gap-1 font-medium text-charcoal"
              title="Seeded catalogue rating"
            >
              <Star
                className="h-3.5 w-3.5 fill-terracotta text-terracotta"
                aria-hidden="true"
              />
              <span>{property.rating.toFixed(2)}</span>
              <span className="text-charcoal-muted">({property.reviewCount})</span>
            </span>
          </div>

          {/* 5. Short Property Description */}
          {property.shortDescription && (
            <p className="line-clamp-2 pt-0.5 text-xs leading-relaxed text-charcoal-muted">
              {property.shortDescription}
            </p>
          )}
        </div>

        {/* 6. Clear INR Nightly Price & Demo Capacity Footer */}
        <div className="mt-3.5 flex items-baseline justify-between gap-2 border-t border-sand pt-2.5">
          <p className="nightly-price text-xs text-charcoal-muted">
            Starting from{' '}
            <strong className="text-sm font-semibold text-charcoal">
              {formatInr(property.nightlyPriceInr)}
            </strong>{' '}
            <span>/ night</span>
          </p>

          {nightsCount && nightsCount > 0 ? (
            <span className="price text-[11px] font-semibold text-sage">
              {formatInr(property.nightlyPriceInr * nightsCount)} demo total
            </span>
          ) : (
            <span className="text-[11px] text-charcoal-muted">
              Up to {property.maxGuests} · Demo
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
