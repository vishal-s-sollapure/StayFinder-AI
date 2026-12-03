import { useState } from 'react';
import { BedDouble, Heart, MapPin, Star, Users } from 'lucide-react';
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
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-sand bg-ivory-soft shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover">
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        <Link
          to={detailHref}
          aria-label={`View details for ${property.title}`}
          className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-terracotta"
        >
          <StayArtwork
            variant={property.artworkVariant}
            label={`${property.title} in ${property.city}`}
            className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>

        <div className="pointer-events-none absolute left-3.5 right-3.5 top-3.5 flex items-center justify-between gap-2">
          <span className="rounded-full border border-sand/80 bg-ivory/95 px-3 py-1 text-[11px] font-semibold text-charcoal">
            {property.category}
          </span>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <span className="rounded-full bg-charcoal/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ivory">
              Demo Stay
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
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
                saved
                  ? 'border-terracotta bg-terracotta-light text-terracotta-dark'
                  : 'border-sand/90 bg-ivory/95 text-charcoal hover:border-terracotta hover:text-terracotta-dark'
              }`}
            >
              <Heart
                className={`h-4 w-4 ${saved ? 'fill-terracotta text-terracotta' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal-muted">
            <span className="inline-flex min-w-0 items-center gap-1 font-medium text-charcoal-soft">
              <MapPin
                className="h-3.5 w-3.5 shrink-0 text-terracotta-dark"
                aria-hidden="true"
              />
              <span className="truncate">
                {property.neighborhood}, {property.city}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-charcoal">
              <Star
                className="h-3.5 w-3.5 fill-terracotta text-terracotta"
                aria-hidden="true"
              />
              {property.rating.toFixed(2)}
              <span className="font-normal text-charcoal-muted">
                ({property.reviewCount})
              </span>
            </span>
          </div>

          <h3 className="mt-2 font-display text-2xl font-semibold text-charcoal leading-snug">
            <Link
              to={detailHref}
              className="transition-colors hover:text-terracotta-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta rounded"
            >
              {property.title}
            </Link>
          </h3>
          <p className="mt-1 text-sm text-charcoal-soft leading-relaxed">
            {property.shortDescription}
          </p>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {property.amenities.slice(0, 3).map((amenity) => (
              <span
                key={amenity}
                className="rounded-full border border-sand/80 bg-ivory px-2.5 py-1 text-[11px] font-medium text-charcoal-soft"
              >
                {amenity}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-5 flex items-end justify-between gap-3 border-t border-sand/70 pt-4">
          <div>
            <div className="flex items-center gap-3 text-xs text-charcoal-muted">
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                Up to {property.maxGuests}
              </span>
              <span className="inline-flex items-center gap-1">
                <BedDouble className="h-3.5 w-3.5" aria-hidden="true" />
                {property.bedrooms} {property.bedrooms === 1 ? 'bed' : 'beds'}
              </span>
            </div>
            <p className="mt-1 text-base font-semibold text-charcoal">
              {formatInr(property.nightlyPriceInr)}{' '}
              <span className="text-xs font-normal text-charcoal-muted">
                / night (demo)
              </span>
            </p>
            {nightsCount && nightsCount > 0 ? (
              <p className="text-[11px] font-medium text-sage-dark">
                {formatInr(property.nightlyPriceInr * nightsCount)} demo
                subtotal ({nightsCount}{' '}
                {nightsCount === 1 ? 'night' : 'nights'})
              </p>
            ) : null}
          </div>

          <Link to={detailHref} className="btn-secondary shrink-0 px-3.5 py-2 text-xs">
            View Stay
          </Link>
        </div>
      </div>
    </article>
  );
}
