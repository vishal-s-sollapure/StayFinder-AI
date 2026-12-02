import { BedDouble, MapPin, Star, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StayArtwork } from '../assets/StayArtwork';
import { formatInr } from '../services/stayService';
import type { Property } from '../types/stay';

interface PropertyCardProps {
  property: Property;
}

export function PropertyCard({ property }: PropertyCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-sand bg-ivory-soft shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover">
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        <StayArtwork
          variant={property.artworkVariant}
          label={`${property.title} in ${property.city}`}
          className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute left-3.5 right-3.5 top-3.5 flex items-center justify-between gap-2">
          <span className="rounded-full border border-sand/80 bg-ivory/95 px-3 py-1 text-[11px] font-semibold text-charcoal">
            {property.category}
          </span>
          <span className="rounded-full bg-charcoal/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ivory">
            Demo Stay
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-charcoal-muted">
            <span className="inline-flex items-center gap-1 font-medium text-charcoal-soft">
              <MapPin className="h-3.5 w-3.5 text-terracotta-dark" aria-hidden="true" />
              {property.neighborhood}, {property.city}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-charcoal">
              <Star className="h-3.5 w-3.5 fill-terracotta text-terracotta" aria-hidden="true" />
              {property.rating.toFixed(2)}
              <span className="font-normal text-charcoal-muted">
                ({property.reviewCount})
              </span>
            </span>
          </div>

          <h3 className="mt-2 font-display text-2xl font-semibold text-charcoal leading-snug">
            {property.title}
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

        <div className="mt-5 flex items-end justify-between border-t border-sand/70 pt-4">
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
          </div>

          <Link
            to={`/search?destination=${encodeURIComponent(property.city)}`}
            className="btn-secondary px-3.5 py-2 text-xs"
          >
            View {property.city}
          </Link>
        </div>
      </div>
    </article>
  );
}
