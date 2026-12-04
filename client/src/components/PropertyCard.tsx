import { useState } from 'react';
import { Heart, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StayArtwork } from '../assets/StayArtwork';
import { useWishlist } from '../hooks/useWishlist';
import { formatInr } from '../services/stayService';
import type { Property } from '../types/stay';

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

  return (
    <article className="group flex flex-col">
      {/* Image-First Media Container */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-sand/80 bg-ivory-muted shadow-card transition-shadow duration-300 group-hover:shadow-card-hover">
        <Link
          to={detailHref}
          aria-label={`View details for ${property.title}`}
          className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-terracotta"
        >
          <StayArtwork
            variant={property.artworkVariant}
            label={`${property.title} in ${property.neighborhood}, ${property.city}`}
            className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>

        <div className="pointer-events-none absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
          <span className="rounded-full border border-sand/80 bg-ivory/95 px-2.5 py-1 text-[11px] font-semibold text-charcoal backdrop-blur-sm">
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
            className={`pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-sm transition-all active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
              saved
                ? 'border-terracotta bg-terracotta-light text-terracotta-dark'
                : 'border-sand/90 bg-ivory/90 text-charcoal hover:scale-105 hover:border-terracotta hover:text-terracotta-dark'
            }`}
          >
            <Heart
              className={`h-4 w-4 ${saved ? 'fill-terracotta text-terracotta' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>

        <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-charcoal/85 px-2.5 py-0.5 text-[10px] font-medium tracking-wide text-ivory backdrop-blur-sm">
          Demo Stay
        </span>
      </div>

      {/* Crisp Marketplace Metadata */}
      <div className="mt-3 flex flex-1 flex-col justify-between px-0.5">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="truncate font-semibold text-charcoal">
              {property.neighborhood}, {property.city}
            </span>
            <span
              className="inline-flex shrink-0 items-center gap-1 font-medium text-charcoal"
              title="Seeded demonstration rating"
            >
              <Star
                className="h-3.5 w-3.5 fill-terracotta text-terracotta"
                aria-hidden="true"
              />
              <span>{property.rating.toFixed(2)}</span>
              <span className="text-charcoal-muted">({property.reviewCount})</span>
            </span>
          </div>

          <h3 className="mt-1 font-display text-xl font-semibold leading-snug text-charcoal">
            <Link
              to={detailHref}
              className="rounded transition-colors hover:text-terracotta-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            >
              {property.title}
            </Link>
          </h3>

          <p className="mt-0.5 text-xs text-charcoal-muted">
            Up to {property.maxGuests}{' '}
            {property.maxGuests === 1 ? 'guest' : 'guests'} ·{' '}
            {property.bedrooms}{' '}
            {property.bedrooms === 1 ? 'bedroom' : 'bedrooms'}
          </p>
        </div>

        <div className="mt-2 flex items-baseline justify-between gap-2">
          <p className="text-sm text-charcoal">
            <strong className="font-semibold">
              {formatInr(property.nightlyPriceInr)}
            </strong>{' '}
            <span className="text-xs text-charcoal-muted">night</span>
          </p>

          {nightsCount && nightsCount > 0 ? (
            <span className="text-[11px] font-medium text-sage-dark">
              {formatInr(property.nightlyPriceInr * nightsCount)} demo subtotal
            </span>
          ) : (
            <span className="text-[11px] text-charcoal-muted">
              Demo listing
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
