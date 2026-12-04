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
    <article className="group flex flex-col overflow-hidden rounded-[16px] border border-sand bg-ivory-soft shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:border-sand-dark hover:shadow-card-hover">
      {/* Image-First Editorial Media Container */}
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-sand/60 bg-ivory-muted">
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

        {/* Top Category Tag & Accessible Wishlist Control */}
        <div className="pointer-events-none absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
          <span className="rounded-full border border-sand bg-ivory-soft/95 px-2.5 py-1 text-[11px] font-medium tracking-wide text-charcoal shadow-sm backdrop-blur-sm">
            {property.category}
          </span>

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
            title={saved ? 'Remove from wishlist' : 'Save to wishlist'}
            className={`pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-full border shadow-sm backdrop-blur-sm transition-all active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
              saved
                ? 'border-terracotta bg-terracotta-light text-terracotta-dark'
                : 'border-sand bg-ivory-soft/95 text-charcoal hover:scale-105 hover:border-terracotta hover:text-terracotta-dark'
            }`}
          >
            <Heart
              className={`h-4 w-4 ${saved ? 'fill-terracotta text-terracotta' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Crisp Botanical Linen Card Body */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="truncate font-medium text-charcoal-soft">
              {property.neighborhood}, {property.city}
            </span>
            <span
              className="inline-flex shrink-0 items-center gap-1 font-medium tabular-nums text-charcoal"
              title="Catalogue listing rating"
            >
              <Star
                className="h-3.5 w-3.5 fill-terracotta text-terracotta"
                aria-hidden="true"
              />
              <span>{property.rating.toFixed(2)}</span>
              <span className="text-charcoal-muted">({property.reviewCount})</span>
            </span>
          </div>

          <h3 className="mt-1 font-display text-[19px] font-semibold leading-snug tracking-[-0.01em] text-charcoal">
            <Link
              to={detailHref}
              className="rounded transition-colors hover:text-terracotta-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            >
              {property.title}
            </Link>
          </h3>

          <p className="mt-1 text-xs text-charcoal-muted">
            Up to {property.maxGuests}{' '}
            {property.maxGuests === 1 ? 'guest' : 'guests'} ·{' '}
            {property.bedrooms}{' '}
            {property.bedrooms === 1 ? 'bedroom' : 'bedrooms'}
          </p>
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-sand/60 pt-2.5">
          <p className="text-sm tabular-nums text-charcoal">
            <strong className="font-semibold">
              {formatInr(property.nightlyPriceInr)}
            </strong>{' '}
            <span className="text-xs text-charcoal-muted">/ night</span>
          </p>

          {nightsCount && nightsCount > 0 ? (
            <span className="text-[11px] font-semibold tabular-nums text-sage">
              {formatInr(property.nightlyPriceInr * nightsCount)} demo subtotal
            </span>
          ) : (
            <span className="text-[11px] text-charcoal-muted">
              Demo tariff
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
