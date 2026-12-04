import {
  ArrowLeft,
  Bath,
  BedDouble,
  Check,
  Compass,
  Heart,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { BookingPriceCalculator } from '../components/BookingPriceCalculator';
import { DemoNoticeBanner } from '../components/DemoNoticeBanner';
import { StayGallery } from '../components/StayGallery';
import { usePropertyDetail } from '../hooks/usePropertyDetail';
import { useWishlist } from '../hooks/useWishlist';
import { getDestinationContext } from '../services/stayService';

export function PropertyDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const { property, loading, source, notFoundReason } = usePropertyDetail(slug);
  const { isWishlisted, toggleWishlist, error: wishlistError } = useWishlist();

  const initialCheckIn = searchParams.get('checkIn') ?? undefined;
  const initialCheckOut = searchParams.get('checkOut') ?? undefined;
  const guestsParam = Number(searchParams.get('guests') ?? '0');
  const initialGuests =
    Number.isFinite(guestsParam) && guestsParam > 0 ? guestsParam : undefined;

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-5 w-48 animate-pulse rounded-full bg-ivory-muted" />
        <div className="mt-5 h-10 w-2/3 animate-pulse rounded-2xl bg-ivory-muted" />
        <div className="mt-6 h-[360px] animate-pulse rounded-3xl border border-sand bg-ivory-soft" />
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="h-56 animate-pulse rounded-3xl border border-sand bg-ivory-soft lg:col-span-7" />
          <div className="h-80 animate-pulse rounded-3xl border border-sand bg-ivory-soft lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <section className="mx-auto flex max-w-3xl flex-col items-center px-4 py-20 text-center sm:px-6">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-sand bg-ivory-soft text-terracotta-dark">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-terracotta-dark">
          Stay Not Found
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-charcoal sm:text-4xl">
          We couldn&apos;t find that demonstration stay
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-charcoal-soft">
          {notFoundReason ||
            'The requested stay slug does not match any of our 12 seeded demonstration properties.'}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/search" className="btn-primary">
            Explore All Demo Stays
          </Link>
          <Link to="/" className="btn-secondary">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Home
          </Link>
        </div>
      </section>
    );
  }

  const saved = isWishlisted(property.slug);
  const destinationContext = getDestinationContext(property.destinationSlug);

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
      {/* Breadcrumb & Back Link */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center justify-between gap-3 text-xs text-charcoal-muted"
      >
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link to="/" className="hover:text-charcoal">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link to="/search" className="hover:text-charcoal">
              Explore Stays
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              to={`/search?destination=${encodeURIComponent(property.city)}`}
              className="hover:text-charcoal"
            >
              {property.city}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="font-medium text-charcoal" aria-current="page">
            {property.title}
          </li>
        </ol>

        <Link
          to="/search"
          className="inline-flex items-center gap-1.5 font-semibold text-terracotta-dark hover:text-charcoal"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to results
        </Link>
      </nav>

      {/* Title & Save Action */}
      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-sand bg-ivory-soft px-3 py-1 text-xs font-semibold text-charcoal">
              {property.category}
            </span>
            <span className="rounded-full bg-charcoal px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-ivory">
              Demo Listing
            </span>
          </div>

          <h1 className="mt-2.5 font-display text-3xl font-semibold leading-tight text-charcoal sm:text-5xl">
            {property.title}
          </h1>
          <p className="mt-1 text-base text-charcoal-soft sm:text-lg">
            {property.subtitle}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-charcoal-soft">
            <span className="inline-flex items-center gap-1.5">
              <MapPin
                className="h-4 w-4 text-terracotta-dark"
                aria-hidden="true"
              />
              {property.neighborhood}, {property.city}, {property.state}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-charcoal">
              <Star
                className="h-4 w-4 fill-terracotta text-terracotta"
                aria-hidden="true"
              />
              {property.rating.toFixed(2)}
              <span className="font-normal text-charcoal-muted">
                ({property.reviewCount} demo reviews)
              </span>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            void toggleWishlist(property.slug);
          }}
          aria-pressed={saved}
          className={`inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
            saved
              ? 'border-terracotta bg-terracotta-light text-terracotta-dark'
              : 'border-sand bg-ivory-soft text-charcoal hover:border-charcoal'
          }`}
        >
          <Heart
            className={`h-4 w-4 ${saved ? 'fill-terracotta text-terracotta' : ''}`}
            aria-hidden="true"
          />
          {saved ? 'Saved to Wishlist' : 'Save to Wishlist'}
        </button>
      </div>

      {wishlistError && (
        <p
          role="alert"
          className="mt-4 rounded-2xl border border-terracotta/40 bg-terracotta-light px-4 py-2.5 text-xs font-medium text-terracotta-dark"
        >
          {wishlistError}
        </p>
      )}

      {/* Large Multi-Scene Gallery */}
      <div className="mt-6">
        <StayGallery property={property} />
      </div>

      <div className="mt-5">
        <DemoNoticeBanner source={source} compact />
      </div>

      {/* Main Content + Sticky Booking Sidebar */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-6 lg:col-span-7">
          {/* Quick Capacity Bar */}
          <div className="grid grid-cols-1 gap-3 rounded-3xl border border-sand bg-ivory-soft p-5 text-sm sm:grid-cols-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-terracotta-light text-terracotta-dark">
                <Users className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-semibold text-charcoal">
                  Up to {property.maxGuests}{' '}
                  {property.maxGuests === 1 ? 'guest' : 'guests'}
                </p>
                <p className="text-xs text-charcoal-muted">Maximum capacity</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sage-light text-sage-dark">
                <BedDouble className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-semibold text-charcoal">
                  {property.bedrooms}{' '}
                  {property.bedrooms === 1 ? 'bedroom' : 'bedrooms'}
                </p>
                <p className="text-xs text-charcoal-muted">Sleeping quarters</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-ivory-muted text-charcoal">
                <Bath className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-semibold text-charcoal">
                  {property.bathrooms}{' '}
                  {property.bathrooms === 1 ? 'bathroom' : 'bathrooms'}
                </p>
                <p className="text-xs text-charcoal-muted">Private bath</p>
              </div>
            </div>
          </div>

          {/* Stay Description & Vibes */}
          <section className="rounded-3xl border border-sand bg-ivory-soft p-6 sm:p-7">
            <h2 className="font-display text-2xl font-semibold text-charcoal sm:text-3xl">
              About this demonstration stay
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-charcoal-soft sm:text-base">
              {property.shortDescription}
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              {property.vibeTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-ivory px-3 py-1 text-xs font-medium text-charcoal-soft"
                >
                  <Sparkles
                    className="h-3 w-3 text-terracotta-dark"
                    aria-hidden="true"
                  />
                  {tag}
                </span>
              ))}
            </div>
          </section>

          {/* Seeded Amenities */}
          <section className="rounded-3xl border border-sand bg-ivory-soft p-6 sm:p-7">
            <h2 className="font-display text-2xl font-semibold text-charcoal sm:text-3xl">
              Included demonstration amenities
            </h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {property.amenities.map((amenity) => (
                <li
                  key={amenity}
                  className="flex items-center gap-2.5 rounded-2xl border border-sand/70 bg-ivory px-4 py-3 text-sm text-charcoal"
                >
                  <Check
                    className="h-4 w-4 shrink-0 text-sage-dark"
                    aria-hidden="true"
                  />
                  <span>{amenity}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Neighbourhood & Region Context */}
          {destinationContext && (
            <section className="rounded-3xl border border-sand bg-ivory-muted/50 p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-widest text-terracotta-dark">
                  Neighbourhood &amp; Region Context
                </p>
                <span className="text-xs font-medium text-sage-dark">
                  Best season: {destinationContext.bestSeason}
                </span>
              </div>
              <h2 className="mt-1 font-display text-2xl font-semibold text-charcoal">
                {destinationContext.name}, {destinationContext.state}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-charcoal-soft">
                {destinationContext.description}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {destinationContext.highlights.map((highlight) => (
                  <span
                    key={highlight}
                    className="rounded-full border border-sand bg-ivory-soft px-3 py-1 text-xs font-medium text-charcoal-soft"
                  >
                    {highlight}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Simulated Booking Notice */}
          <div className="flex items-start gap-3 rounded-3xl border border-sand bg-ivory-soft p-5 text-xs leading-relaxed text-charcoal-soft">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-sage-dark"
              aria-hidden="true"
            />
            <p>
              <strong className="text-charcoal">
                Simulated Reservation Guarantee:
              </strong>{' '}
              Selecting dates and clicking Reserve Demo Stay walks you through a
              demonstration review and confirmation stored under your account. No
              live room inventory is held and no payment is collected.
            </p>
          </div>
        </div>

        {/* Sticky Booking Price Calculator */}
        <div className="lg:sticky lg:top-24 lg:col-span-5">
          <BookingPriceCalculator
            property={property}
            initialCheckIn={initialCheckIn}
            initialCheckOut={initialCheckOut}
            initialGuests={initialGuests}
          />
        </div>
      </div>
    </div>
  );
}
