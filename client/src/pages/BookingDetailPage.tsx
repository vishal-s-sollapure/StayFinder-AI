import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Info,
  Loader2,
  MapPin,
  Users,
  XCircle,
} from 'lucide-react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { StayPhoto } from '../components/StayPhoto';
import { getPropertyPhotoUrl } from '../utils/propertyMedia';
import { BookingStepper } from '../components/BookingStepper';
import { useAuth } from '../hooks/useAuth';
import { ApiHttpError } from '../services/apiClient';
import {
  cancelSimulatedBooking,
  fetchBookingById,
} from '../services/bookingService';
import { formatInr } from '../services/stayService';
import type { SimulatedBooking } from '../types/booking';

export function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated, isLoading: isAuthLoading, session } = useAuth();
  const location = useLocation();

  const [booking, setBooking] = useState<SimulatedBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [cancelSuccessNotice, setCancelSuccessNotice] = useState('');

  useEffect(() => {
    if (!id || !session?.accessToken) return;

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
          setErrorMessage('Unable to load simulated booking details.');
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
  }, [id, session?.accessToken]);

  useEffect(() => {
    if (!cancelDialogOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !cancelling) {
        setCancelDialogOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cancelDialogOpen, cancelling]);

  if (!isAuthLoading && !isAuthenticated) {
    return (
      <Navigate to="/login" state={{ from: location.pathname }} replace />
    );
  }

  const handleConfirmCancel = async () => {
    if (!booking || !session?.accessToken || cancelling) return;
    setCancelling(true);
    setCancelError('');

    try {
      const updated = await cancelSimulatedBooking(
        session.accessToken,
        booking.id
      );
      setBooking(updated);
      setCancelDialogOpen(false);
      setCancelSuccessNotice(
        'Your simulated booking has been marked as cancelled.'
      );
    } catch (err) {
      if (err instanceof ApiHttpError) {
        setCancelError(err.message);
      } else {
        setCancelError('Unable to cancel this simulated booking right now.');
      }
    } finally {
      setCancelling(false);
    }
  };

  if (isAuthLoading || loading) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="flex items-center gap-3 rounded-3xl border border-sand bg-ivory-soft p-8 text-sm text-charcoal-soft">
          <Loader2 className="h-5 w-5 animate-spin text-terracotta-dark" />
          <span>Loading simulated booking details...</span>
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
                Booking not found
              </h1>
              <p className="mt-2 text-sm text-charcoal-soft">
                {errorMessage ||
                  'This simulated reservation could not be found under your account.'}
              </p>
            </div>
          </div>
          <div className="mt-6">
            <Link to="/my-bookings" className="btn-primary text-xs">
              Back to My Bookings
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const isCancelled = booking.status === 'cancelled';

  return (
    <section className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/my-bookings"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta-dark hover:text-charcoal"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to My Bookings
        </Link>
        <span className="font-mono text-xs text-charcoal-muted">
          {booking.bookingReference}
        </span>
      </div>

      <BookingStepper currentStep="confirm" isCancelled={isCancelled} />

      {cancelSuccessNotice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-sage/40 bg-sage-light px-4 py-3 text-xs font-medium text-sage-dark"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{cancelSuccessNotice}</span>
        </div>
      )}

      <div className="rounded-3xl border border-sand bg-ivory-soft p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sand/70 pb-6">
          <div className="space-y-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                isCancelled
                  ? 'border-terracotta/40 bg-terracotta-light text-terracotta-dark'
                  : booking.timelineStatus === 'completed'
                    ? 'border-sand bg-ivory text-charcoal-soft'
                    : 'border-sage/40 bg-sage-light text-sage-dark'
              }`}
            >
              {isCancelled ? (
                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isCancelled
                ? 'Cancelled'
                : booking.timelineStatus === 'completed'
                  ? 'Completed (Demo)'
                  : 'Confirmed (Demo)'}
            </span>

            <h1 className="font-display text-3xl font-semibold text-charcoal">
              {booking.property.title}
            </h1>
            <p className="flex items-center gap-1.5 text-xs text-charcoal-soft">
              <MapPin
                className="h-3.5 w-3.5 text-terracotta-dark"
                aria-hidden="true"
              />
              {booking.property.neighborhood}, {booking.property.city},{' '}
              {booking.property.state}
            </p>
          </div>

          {!isCancelled && (
            <button
              type="button"
              onClick={() => {
                setCancelError('');
                setCancelDialogOpen(true);
              }}
              className="rounded-full border border-terracotta/40 bg-terracotta-light px-4 py-2 text-xs font-semibold text-terracotta-dark transition-colors hover:bg-terracotta hover:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            >
              Cancel Simulated Booking
            </button>
          )}
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <StayPhoto
              src={getPropertyPhotoUrl(booking.property)}
              artworkVariant={booking.property.artworkVariant}
              alt={booking.property.title}
              className="h-52 rounded-[16px]"
            />
            <Link
              to={`/stays/${booking.property.slug}`}
              className="btn-secondary w-full text-xs"
            >
              View Property Page
            </Link>
          </div>

          <div className="space-y-4 md:col-span-7">
            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-sand/80 bg-ivory p-4 text-xs sm:grid-cols-2">
              <div>
                <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted">
                  <Calendar
                    className="h-3.5 w-3.5 text-terracotta-dark"
                    aria-hidden="true"
                  />
                  Check-in / Check-out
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
                    className="h-3.5 w-3.5 text-terracotta-dark"
                    aria-hidden="true"
                  />
                  Guests
                </p>
                <p className="mt-1 font-semibold text-charcoal">
                  {booking.guests} {booking.guests === 1 ? 'guest' : 'guests'}
                </p>
                <p className="text-charcoal-muted">
                  Created{' '}
                  {new Date(booking.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </p>
              </div>
            </div>

            {isCancelled && booking.cancelledAt && (
              <p className="text-xs text-terracotta-dark">
                Cancelled on{' '}
                {new Date(booking.cancelledAt).toLocaleString('en-IN', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
                .
              </p>
            )}

            <div className="space-y-2 rounded-2xl border border-sand/80 bg-ivory p-4 text-sm">
              <h2 className="font-display text-lg font-semibold text-charcoal">
                Itemized INR Breakdown
              </h2>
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
              <div className="flex justify-between border-t border-sand pt-2.5 text-base font-semibold text-charcoal">
                <span>Total Estimated Tariff</span>
                <span>{formatInr(booking.totalEstimateInr)}</span>
              </div>
            </div>

            <div
              role="note"
              className="flex items-start gap-2.5 rounded-2xl border border-sand bg-ivory p-4 text-xs leading-relaxed text-charcoal-soft"
            >
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-terracotta-dark"
                aria-hidden="true"
              />
              <p>{booking.disclaimer}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Accessible Cancellation Confirmation Dialog */}
      {cancelDialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/50 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget && !cancelling) {
              setCancelDialogOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-dialog-title"
            className="w-full max-w-md rounded-3xl border border-sand bg-ivory p-6 shadow-card"
          >
            <h2
              id="cancel-dialog-title"
              className="font-display text-2xl font-semibold text-charcoal"
            >
              Cancel this simulated booking?
            </h2>
            <p className="mt-2 text-sm text-charcoal-soft">
              Reservation{' '}
              <span className="font-mono font-semibold text-charcoal">
                {booking.bookingReference}
              </span>{' '}
              for <strong>{booking.property.title}</strong> ({booking.checkIn}{' '}
              → {booking.checkOut}) will be marked as cancelled. Because this is
              a demonstration reservation, no refund transaction is needed.
            </p>

            {cancelError && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-terracotta/40 bg-terracotta-light px-3 py-2 text-xs text-terracotta-dark"
              >
                {cancelError}
              </p>
            )}

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setCancelDialogOpen(false)}
                className="btn-secondary text-xs"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleConfirmCancel}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-terracotta px-5 py-2.5 text-xs font-semibold text-ivory transition-colors hover:bg-terracotta-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta disabled:opacity-60"
              >
                {cancelling ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Cancelling...</span>
                  </>
                ) : (
                  <span>Confirm Cancellation</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
