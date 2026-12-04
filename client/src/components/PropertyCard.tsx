import { useState } from 'react';
import { Heart, Star } from 'lucide-react';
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
      {/* 1. Property Image & Accessible Wishlist Control */}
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

      {/* Linen Surface Card Body — Structured Hierarchy */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="space-y-1.5">
          {/* 2. Property Name */}
          <h3 className="font-display text-[19px] font-semibold leading-snug tracking-[-0.01em] text-charcoal">
            <Link
              to={detailHref}
              className="rounded transition-colors duration-150 hover:text-terracotta-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            >
              {property.title}
            </Link>
          </h3>

          {/* 3. Location & Property Type */}
          <p className="truncate text-xs font-medium text-charcoal-muted">
            {property.neighborhood}, {property.city} · {property.category}
          </p>

          {/* 4. Rating & Demo-Data Disclosure */}
          <div className="flex items-center justify-between gap-2 text-xs">
            <span
              className="price-amount inline-flex items-center gap-1 font-medium text-charcoal"
              title="Seeded catalogue rating"
            >
              <Star
                className="h-3.5 w-3.5 fill-terracotta text-terracotta"
                aria-hidden="true"
              />
              <span>{property.rating.toFixed(2)}</span>
              <span className="text-charcoal-muted">({property.reviewCount})</span>
            </span>
            <span className="text-[11px] text-charcoal-muted">
              Up to {property.maxGuests} {property.maxGuests === 1 ? 'guest' : 'guests'} · Demo listing
            </span>
          </div>

          {/* 5. Short Property Description */}
          {property.shortDescription && (
            <p className="line-clamp-2 pt-0.5 text-xs leading-relaxed text-charcoal-muted">
              {property.shortDescription}
            </p>
          )}
        </div>

        {/* 6. Clear INR Nightly Price */}
        <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-sand pt-2.5">
          <p className="nightly-price text-sm text-charcoal">
            <strong className="font-semibold">
              {formatInr(property.nightlyPriceInr)}
            </strong>{' '}
            <span className="text-xs text-charcoal-muted">/ night</span>
          </p>

          {nightsCount && nightsCount > 0 ? (
            <span className="price text-[11px] font-semibold text-sage">
              {formatInr(property.nightlyPriceInr * nightsCount)} demo subtotal
            </span>
          ) : (
            <span className="text-[11px] text-charcoal-muted">
              {property.bedrooms} {property.bedrooms === 1 ? 'bedroom' : 'bedrooms'}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
