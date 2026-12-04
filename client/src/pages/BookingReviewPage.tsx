import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Info,
  Loader2,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom';
import { StayPhoto } from '../components/StayPhoto';
import { getPropertyPhotoUrl } from '../utils/propertyMedia';
import { BookingStepper } from '../components/BookingStepper';
import { useAuth } from '../hooks/useAuth';
import { ApiHttpError } from '../services/apiClient';
import { createSimulatedBooking } from '../services/bookingService';
import { fetchPropertyBySlug, formatInr } from '../services/stayService';
import type { Property } from '../types/stay';
import {
  addDaysIso,
  calculateDemoStayEstimate,
  calculateNightsBetween,
  getDefaultDemoDates,
} from '../utils/pricing';

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `sf_${crypto.randomUUID()}`;
  }
  return `sf_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

export function BookingReviewPage() {
  const { isAuthenticated, isLoading: isAuthLoading, session } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const propertySlug = (searchParams.get('property') ?? '').trim().toLowerCase();
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const defaults = useMemo(() => getDefaultDemoDates(3), []);

  const [checkIn, setCheckIn] = useState<string>(
    searchParams.get('checkIn') || defaults.checkIn
  );
  const [checkOut, setCheckOut] = useState<string>(
    searchParams.get('checkOut') || defaults.checkOut
  );
  const [guests, setGuests] = useState<number>(() => {
    const parsed = Number(searchParams.get('guests') || '2');
    return Number.isInteger(parsed) && parsed > 0 ? parsed : 2;
  });

  const [property, setProperty] = useState<Property | null>(null);
  const [loadingProperty, setLoadingProperty] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Preserve a single idempotency key per (property, checkIn, checkOut, guests) selection
  const selectionSignature = `${propertySlug}|${checkIn}|${checkOut}|${guests}`;
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    generateIdempotencyKey()
  );

  useEffect(() => {
    setIdempotencyKey(generateIdempotencyKey());
  }, [selectionSignature]);

  useEffect(() => {
    if (!propertySlug) {
      setLoadingProperty(false);
      setLoadError('No stay was selected for reservation review.');
      return;
    }

    let cancelled = false;
    setLoadingProperty(true);
    setLoadError('');

    fetchPropertyBySlug(propertySlug)
      .then((res) => {
        if (cancelled) return;
        if (!res.property) {
          setProperty(null);
          setLoadError(
            res.notFoundReason || 'The selected demo stay could not be found.'
          );
          return;
        }
        setProperty(res.property);
        setGuests((prev) =>
          Math.max(1, Math.min(prev, res.property?.maxGuests ?? prev))
        );
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError('Unable to load property details right now.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingProperty(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [propertySlug]);

  const nights = useMemo(
    () => calculateNightsBetween(checkIn, checkOut),
    [checkIn, checkOut]
  );

  const validationError = useMemo(() => {
    if (!checkIn || !checkOut) {
      return 'Both check-in and check-out dates are required.';
    }
    if (checkIn < todayIso) {
      return 'Check-in date cannot be in the past.';
    }
    if (nights === null) {
      return 'Check-out date must be after check-in.';
    }
    if (nights > 60) {
      return 'Simulated bookings support up to 60 nights per stay.';
    }
    if (property && (guests < 1 || guests > property.maxGuests)) {
      return `${property.title} accommodates up to ${property.maxGuests} guests.`;
    }
    return '';
  }, [checkIn, checkOut, guests, nights, property, todayIso]);

  const estimate = useMemo(() => {
    if (!property || !nights || validationError) return null;
    return calculateDemoStayEstimate(property.nightlyPriceInr, nights);
  }, [property, nights, validationError]);

  if (!isAuthLoading && !isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={{ from: `${location.pathname}${location.search}` }}
        replace
      />
    );
  }

  const handleConfirmBooking = async () => {
    if (!property || !estimate || !session?.accessToken || submitting) return;

    setSubmitError('');
    setSubmitting(true);

    try {
      const booking = await createSimulatedBooking(session.accessToken, {
        propertyId: property.id,
        slug: property.slug,
        checkIn,
        checkOut,
        guests,
        idempotencyKey,
      });

      navigate(`/booking/confirmation/${booking.id}`, {
        replace: true,
        state: { booking },
      });
    } catch (err) {
      if (err instanceof ApiHttpError) {
        setSubmitError(err.message);
      } else {
        setSubmitError(
          'Unable to create your simulated booking right now. Please try again.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (isAuthLoading || loadingProperty) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="flex items-center gap-3 rounded-3xl border border-sand bg-ivory-soft p-8 text-sm text-charcoal-soft">
          <Loader2 className="h-5 w-5 animate-spin text-terracotta-dark" />
          <span>Preparing your simulated booking review...</span>
        </div>
      </section>
    );
  }

  if (loadError || !property) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-sand bg-ivory-soft p-8 shadow-card">
          <div className="flex items-start gap-3 text-terracotta-dark">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <h1 className="font-display text-2xl font-semibold text-charcoal">
                Stay not available for review
              </h1>
              <p className="mt-2 text-sm text-charcoal-soft">{loadError}</p>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/search" className="btn-primary text-xs">
              Explore Indian Stays
            </Link>
            <Link to="/my-bookings" className="btn-secondary text-xs">
              View My Bookings
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const guestOptions = Array.from(
    { length: property.maxGuests },
    (_, index) => index + 1
  );

  return (
    <section className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/stays/${property.slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta-dark hover:text-charcoal"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to stay details
        </Link>
        <span className="rounded-full border border-sand bg-ivory-soft px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-charcoal-muted">
          Simulated Reservation Flow
        </span>
      </div>

      <BookingStepper currentStep="review" />

      <div
        role="note"
        className="flex items-start gap-3 rounded-2xl border border-terracotta/30 bg-terracotta-light/60 p-4 text-xs leading-relaxed text-charcoal"
      >
        <Info
          className="mt-0.5 h-4 w-4 shrink-0 text-terracotta-dark"
          aria-hidden="true"
        />
        <p>
          <strong>Important Demo Notice:</strong> This is a simulated booking for
          demonstration purposes. No real accommodation reservation is created and
          no payment is collected.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left column: Stay summary & editable trip preferences */}
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-3xl border border-sand bg-ivory-soft shadow-card">
            <div className="grid sm:grid-cols-5">
              <StayPhoto
                src={getPropertyPhotoUrl(property)}
                artworkVariant={property.artworkVariant}
                alt={property.title}
                className="h-44 sm:col-span-2 sm:h-full"
              />
              <div className="space-y-2 p-5 sm:col-span-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-terracotta-dark">
                  {property.category} · Demo Property
                </p>
                <h1 className="font-display text-2xl font-semibold text-charcoal">
                  {property.title}
                </h1>
                <p className="flex items-center gap-1.5 text-xs text-charcoal-soft">
                  <MapPin
                    className="h-3.5 w-3.5 text-terracotta-dark"
                    aria-hidden="true"
                  />
                  {property.neighborhood}, {property.city}, {property.state}
                </p>
                <p className="pt-1 text-xs leading-relaxed text-charcoal-muted">
                  {property.subtitle}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-3xl border border-sand bg-ivory-soft p-6 shadow-card">
            <h2 className="font-display text-xl font-semibold text-charcoal">
              Review Dates & Guests
            </h2>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="review-checkin"
                  className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted"
                >
                  <Calendar
                    className="h-3.5 w-3.5 text-terracotta-dark"
                    aria-hidden="true"
                  />
                  Check-in
                </label>
                <input
                  id="review-checkin"
                  type="date"
                  value={checkIn}
                  min={todayIso}
                  onChange={(e) => {
                    const nextIn = e.target.value;
                    setCheckIn(nextIn);
                    if (nextIn && checkOut && checkOut <= nextIn) {
                      setCheckOut(addDaysIso(nextIn, 1));
                    }
                  }}
                  className="input-field"
                />
              </div>

              <div>
                <label
                  htmlFor="review-checkout"
                  className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted"
                >
                  <Calendar
                    className="h-3.5 w-3.5 text-terracotta-dark"
                    aria-hidden="true"
                  />
                  Check-out
                </label>
                <input
                  id="review-checkout"
                  type="date"
                  value={checkOut}
                  min={checkIn ? addDaysIso(checkIn, 1) : undefined}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label
                  htmlFor="review-guests"
                  className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted"
                >
                  <Users
                    className="h-3.5 w-3.5 text-terracotta-dark"
                    aria-hidden="true"
                  />
                  Guests
                </label>
                <select
                  id="review-guests"
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="input-field"
                >
                  {guestOptions.map((count) => (
                    <option key={count} value={count}>
                      {count} {count === 1 ? 'guest' : 'guests'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {validationError && (
              <p
                role="alert"
                className="rounded-xl border border-terracotta/30 bg-terracotta-light px-3.5 py-2.5 text-xs text-terracotta-dark"
              >
                {validationError}
              </p>
            )}
          </div>
        </div>

        {/* Right column: Authoritative INR breakdown & confirm CTA */}
        <aside className="lg:col-span-5">
          <div className="space-y-4 rounded-3xl border border-sand bg-ivory-soft p-6 shadow-card">
            <div className="border-b border-sand/70 pb-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-terracotta-dark">
                INR Tariff Estimate
              </p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-charcoal">
                Price Summary
              </h2>
            </div>

            {estimate ? (
              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between text-charcoal-soft">
                  <span>
                    {formatInr(estimate.nightlyRateInr)} × {estimate.nights}{' '}
                    {estimate.nights === 1 ? 'night' : 'nights'}
                  </span>
                  <span className="font-medium text-charcoal">
                    {formatInr(estimate.nightlySubtotalInr)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-charcoal-soft">
                  <span>Stay preparation fee (demo)</span>
                  <span className="font-medium text-charcoal">
                    {formatInr(estimate.demoPreparationFeeInr)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-charcoal-soft">
                  <span>Estimated service fee (8%)</span>
                  <span className="font-medium text-charcoal">
                    {formatInr(estimate.demoServiceFeeInr)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-charcoal-soft">
                  <span>Estimated GST (12%)</span>
                  <span className="font-medium text-charcoal">
                    {formatInr(estimate.demoGstInr)}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-sand pt-3 text-base font-semibold text-charcoal">
                  <span>Estimated Demo Total (INR)</span>
                  <span>{formatInr(estimate.totalEstimateInr)}</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-charcoal-muted">
                Enter valid future check-in and check-out dates to view your INR
                estimate.
              </p>
            )}

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-terracotta/40 bg-terracotta-light p-3 text-xs text-terracotta-dark"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <button
              type="button"
              disabled={!estimate || submitting}
              onClick={handleConfirmBooking}
              className="btn-primary w-full"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Confirming Simulated Booking...</span>
                </>
              ) : (
                <span>Confirm Simulated Booking</span>
              )}
            </button>

            <p className="flex items-start gap-2 text-[11px] leading-relaxed text-charcoal-muted">
              <ShieldCheck
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage-dark"
                aria-hidden="true"
              />
              <span>
                Your server-verified INR breakdown is locked at confirmation time
                under your authenticated StayFinder AI account.
              </span>
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
