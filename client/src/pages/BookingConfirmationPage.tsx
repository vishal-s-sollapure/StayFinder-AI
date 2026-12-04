import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Info,
  Loader2,
  MapPin,
  Users,
} from 'lucide-react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { StayPhoto } from '../components/StayPhoto';
import { getPropertyPhotoUrl } from '../utils/propertyMedia';
import { BookingStepper } from '../components/BookingStepper';
import { useAuth } from '../hooks/useAuth';
import { ApiHttpError } from '../services/apiClient';
import { fetchBookingById } from '../services/bookingService';
import { formatInr } from '../services/stayService';
import type { SimulatedBooking } from '../types/booking';

export function BookingConfirmationPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated, isLoading: isAuthLoading, session } = useAuth();
  const location = useLocation();

  const initialFromState =
    (location.state as { booking?: SimulatedBooking } | null)?.booking ?? null;

  const [booking, setBooking] = useState<SimulatedBooking | null>(
    initialFromState && initialFromState.id === id ? initialFromState : null
  );
  const [loading, setLoading] = useState(!booking);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!id || !session?.accessToken) return;
    if (booking && booking.id === id) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setErrorMessage('');

    fetchBookingById(session.accessToken, id)
      .then((fetched) => {
        if (!cancelled) {
          setBooking(fetched);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiHttpError) {
          setErrorMessage(err.message);
        } else {
          setErrorMessage('Unable to load your simulated booking confirmation.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, session?.accessToken, booking]);

  if (!isAuthLoading && !isAuthenticated) {
    return (
      <Navigate to="/login" state={{ from: location.pathname }} replace />
    );
  }

  if (isAuthLoading || loading) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="flex items-center gap-3 rounded-3xl border border-sand bg-ivory-soft p-8 text-sm text-charcoal-soft">
          <Loader2 className="h-5 w-5 animate-spin text-terracotta-dark" />
          <span>Loading your simulated confirmation...</span>
        </div>
      </section>
    );
  }

  if (errorMessage || !booking) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-sand bg-ivory-soft p-8 shadow-card">
          <div className="flex items-start gap-3 text-terracotta-dark">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <h1 className="font-display text-2xl font-semibold text-charcoal">
                Confirmation unavailable
              </h1>
              <p className="mt-2 text-sm text-charcoal-soft">
                {errorMessage || 'Simulated booking record could not be found.'}
              </p>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/my-bookings" className="btn-primary text-xs">
              View My Bookings
            </Link>
            <Link to="/search" className="btn-secondary text-xs">
              Explore Stays
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const isCancelled = booking.status === 'cancelled';

  return (
    <section className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <BookingStepper currentStep="confirm" isCancelled={isCancelled} />

      <div className="rounded-3xl border border-sand bg-ivory-soft p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sand/70 pb-6">
          <div className="space-y-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                isCancelled
                  ? 'border border-terracotta/40 bg-terracotta-light text-terracotta-dark'
                  : 'border border-sage/40 bg-sage-light text-sage-dark'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {isCancelled
                ? 'Simulated Booking Cancelled'
                : 'Simulated Booking Confirmed (Demo)'}
            </span>

            <h1 className="font-display text-3xl font-semibold text-charcoal sm:text-4xl">
              {isCancelled
                ? 'This simulated stay has been cancelled'
                : 'Your simulated stay is confirmed'}
            </h1>
            <p className="text-sm text-charcoal-soft">
              Reference ID:{' '}
              <span className="font-mono font-semibold text-charcoal">
                {booking.bookingReference}
              </span>
            </p>
          </div>

          <div className="rounded-2xl border border-sand bg-ivory px-4 py-3 text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted">
              Total Estimated Tariff
            </p>
            <p className="mt-0.5 text-xl font-semibold text-charcoal">
              {formatInr(booking.totalEstimateInr)}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-5">
          <StayPhoto
            src={getPropertyPhotoUrl(booking.property)}
            artworkVariant={booking.property.artworkVariant}
            alt={booking.property.title}
            className="h-48 rounded-[16px] md:col-span-2 md:h-full"
          />

          <div className="space-y-4 md:col-span-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-terracotta-dark">
                {booking.property.category}
              </p>
              <h2 className="font-display text-2xl font-semibold text-charcoal">
                {booking.property.title}
              </h2>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-charcoal-soft">
                <MapPin
                  className="h-3.5 w-3.5 text-terracotta-dark"
                  aria-hidden="true"
                />
                {booking.property.neighborhood}, {booking.property.city},{' '}
                {booking.property.state}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-sand/80 bg-ivory p-4 text-xs">
              <div>
                <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted">
                  <Calendar
                    className="h-3 w-3 text-terracotta-dark"
                    aria-hidden="true"
                  />
                  Stay Dates
                </p>
                <p className="mt-1 font-semibold text-charcoal">
                  {booking.checkIn} → {booking.checkOut}
                </p>
                <p className="text-charcoal-muted">
                  {booking.nights} {booking.nights === 1 ? 'night' : 'nights'}
                </p>
              </div>

              <div>
                <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted">
                  <Users
                    className="h-3 w-3 text-terracotta-dark"
                    aria-hidden="true"
                  />
                  Guests
                </p>
                <p className="mt-1 font-semibold text-charcoal">
                  {booking.guests} {booking.guests === 1 ? 'guest' : 'guests'}
                </p>
                <p className="text-charcoal-muted">Demo reservation</p>
              </div>
            </div>

            <div className="space-y-1.5 rounded-2xl border border-sand/80 bg-ivory p-4 text-xs">
              <div className="flex justify-between text-charcoal-soft">
                <span>
                  {formatInr(booking.nightlyRateInr)} × {booking.nights}{' '}
                  {booking.nights === 1 ? 'night' : 'nights'}
                </span>
                <span>{formatInr(booking.subtotalInr)}</span>
              </div>
              <div className="flex justify-between text-charcoal-soft">
                <span>Stay preparation fee (demo)</span>
                <span>{formatInr(booking.preparationFeeInr)}</span>
              </div>
              <div className="flex justify-between text-charcoal-soft">
                <span>Estimated service fee (8%)</span>
                <span>{formatInr(booking.serviceFeeInr)}</span>
              </div>
              <div className="flex justify-between text-charcoal-soft">
                <span>Estimated GST (12%)</span>
                <span>{formatInr(booking.estimatedGstInr)}</span>
              </div>
              <div className="flex justify-between border-t border-sand/80 pt-2 text-sm font-semibold text-charcoal">
                <span>Total (INR)</span>
                <span>{formatInr(booking.totalEstimateInr)}</span>
              </div>
            </div>
          </div>
        </div>

        <div
          role="note"
          className="mt-6 flex items-start gap-2.5 rounded-2xl border border-sand bg-ivory p-4 text-xs leading-relaxed text-charcoal-soft"
        >
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-terracotta-dark"
            aria-hidden="true"
          />
          <p>{booking.disclaimer}</p>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/my-bookings" className="btn-primary text-xs">
            <span>View My Bookings</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            to={`/my-bookings/${booking.id}`}
            className="btn-secondary text-xs"
          >
            Manage Reservation
          </Link>
          <Link to="/search" className="btn-secondary text-xs">
            Explore More Stays
          </Link>
        </div>
      </div>
    </section>
  );
}
