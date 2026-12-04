import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CalendarCheck2,
  Loader2,
  MapPin,
  RefreshCw,
  Users,
} from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { StayPhoto } from '../components/StayPhoto';
import { getPropertyPhotoUrl } from '../utils/propertyMedia';
import { useAuth } from '../hooks/useAuth';
import { ApiHttpError } from '../services/apiClient';
import { fetchMyBookings } from '../services/bookingService';
import { formatInr } from '../services/stayService';
import type {
  BookingTimelineStatus,
  SimulatedBooking,
} from '../types/booking';

type BookingTab = 'all' | BookingTimelineStatus;

const TABS: Array<{ key: BookingTab; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

function getStatusBadge(booking: SimulatedBooking): {
  label: string;
  classes: string;
} {
  if (booking.timelineStatus === 'cancelled') {
    return {
      label: 'Cancelled',
      classes:
        'border-terracotta/40 bg-terracotta-light text-terracotta-dark',
    };
  }
  if (booking.timelineStatus === 'completed') {
    return {
      label: 'Completed (Demo)',
      classes: 'border-sand bg-ivory text-charcoal-soft',
    };
  }
  return {
    label: 'Confirmed (Demo)',
    classes: 'border-sage/40 bg-sage-light text-sage-dark',
  };
}

export function MyBookingsPage() {
  const { isAuthenticated, isLoading: isAuthLoading, session } = useAuth();
  const [bookings, setBookings] = useState<SimulatedBooking[]>([]);
  const [activeTab, setActiveTab] = useState<BookingTab>('all');
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const loadBookings = useCallback(async () => {
    if (!session?.accessToken) return;
    setLoading(true);
    setErrorMessage('');

    try {
      const items = await fetchMyBookings(session.accessToken);
      setBookings(items);
    } catch (err) {
      if (err instanceof ApiHttpError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Unable to load your simulated bookings right now.');
      }
    } finally {
      setLoading(false);
    }
  }, [session?.accessToken]);

  useEffect(() => {
    if (!isAuthLoading && isAuthenticated && session?.accessToken) {
      void loadBookings();
    }
  }, [isAuthLoading, isAuthenticated, session?.accessToken, loadBookings]);

  const counts = useMemo(
    () => ({
      all: bookings.length,
      upcoming: bookings.filter((b) => b.timelineStatus === 'upcoming').length,
      completed: bookings.filter((b) => b.timelineStatus === 'completed')
        .length,
      cancelled: bookings.filter((b) => b.timelineStatus === 'cancelled')
        .length,
    }),
    [bookings]
  );

  const visibleBookings = useMemo(() => {
    if (activeTab === 'all') return bookings;
    return bookings.filter((b) => b.timelineStatus === activeTab);
  }, [bookings, activeTab]);

  if (!isAuthLoading && !isAuthenticated) {
    return <Navigate to="/login" state={{ from: '/my-bookings' }} replace />;
  }

  return (
    <section className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-sand pb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-terracotta-dark">
            Simulated Reservations
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-charcoal sm:text-4xl">
            My Bookings
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-charcoal-soft">
            Track your simulated demonstration reservations, review INR tariff
            snapshots, or cancel upcoming demo stays.
          </p>
        </div>

        <Link to="/search" className="btn-primary text-xs">
          <span>Explore Indian Stays</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter simulated bookings"
        className="flex flex-wrap gap-2"
      >
        {TABS.map((tab) => {
          const isSelected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
                isSelected
                  ? 'border-charcoal bg-charcoal text-ivory'
                  : 'border-sand bg-ivory-soft text-charcoal hover:border-charcoal'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                  isSelected
                    ? 'bg-ivory/20 text-ivory'
                    : 'bg-ivory text-charcoal-muted'
                }`}
              >
                {counts[tab.key]}
              </span>
            </button>
          );
        })}
      </div>

      {isAuthLoading || loading ? (
        <div className="flex items-center gap-3 rounded-3xl border border-sand bg-ivory-soft p-8 text-sm text-charcoal-soft">
          <Loader2 className="h-5 w-5 animate-spin text-terracotta-dark" />
          <span>Loading your simulated bookings...</span>
        </div>
      ) : errorMessage ? (
        <div
          role="alert"
          className="rounded-3xl border border-terracotta/40 bg-terracotta-light p-6 text-sm text-terracotta-dark"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="space-y-3">
              <p className="font-semibold">{errorMessage}</p>
              <button
                type="button"
                onClick={loadBookings}
                className="btn-secondary text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </button>
            </div>
          </div>
        </div>
      ) : visibleBookings.length === 0 ? (
        <div className="rounded-3xl border border-sand bg-ivory-soft p-10 text-center shadow-card">
          <CalendarCheck2
            className="mx-auto h-10 w-10 text-terracotta-dark"
            aria-hidden="true"
          />
          <h2 className="mt-4 font-display text-2xl font-semibold text-charcoal">
            {bookings.length === 0
              ? 'No simulated bookings yet'
              : `No ${activeTab} simulated bookings`}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-charcoal-soft">
            {bookings.length === 0
              ? 'Choose dates on any curated Indian property and click Reserve Demo Stay to create a simulated booking.'
              : 'Try switching tabs to view your other simulated stays.'}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            {bookings.length === 0 ? (
              <Link to="/search" className="btn-primary text-xs">
                Browse Indian Stays
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className="btn-secondary text-xs"
              >
                Show All Bookings
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleBookings.map((booking) => {
            const badge = getStatusBadge(booking);
            return (
              <article
                key={booking.id}
                className="overflow-hidden rounded-3xl border border-sand bg-ivory-soft shadow-card transition-shadow hover:shadow-card-hover"
              >
                <div className="grid md:grid-cols-12">
                  <StayPhoto
                    src={getPropertyPhotoUrl(booking.property)}
                    artworkVariant={booking.property.artworkVariant}
                    alt={booking.property.title}
                    className="h-44 md:col-span-3 md:h-full"
                  />

                  <div className="flex flex-col justify-between gap-4 p-5 sm:p-6 md:col-span-9">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.classes}`}
                          >
                            {badge.label}
                          </span>
                          <span className="font-mono text-xs text-charcoal-muted">
                            {booking.bookingReference}
                          </span>
                        </div>
                        <h2 className="mt-2 font-display text-xl font-semibold text-charcoal">
                          {booking.property.title}
                        </h2>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-charcoal-soft">
                          <MapPin
                            className="h-3.5 w-3.5 text-terracotta-dark"
                            aria-hidden="true"
                          />
                          {booking.property.neighborhood},{' '}
                          {booking.property.city}, {booking.property.state}
                        </p>
                      </div>

                      <div className="text-left sm:text-right">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted">
                          Estimated Total
                        </p>
                        <p className="text-lg font-semibold text-charcoal">
                          {formatInr(booking.totalEstimateInr)}
                        </p>
                        <p className="text-[11px] text-charcoal-muted">
                          Demo reservation only
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-sand/70 pt-4">
                      <div className="flex flex-wrap items-center gap-4 text-xs text-charcoal-soft">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar
                            className="h-3.5 w-3.5 text-terracotta-dark"
                            aria-hidden="true"
                          />
                          {booking.checkIn} → {booking.checkOut} (
                          {booking.nights}{' '}
                          {booking.nights === 1 ? 'night' : 'nights'})
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Users
                            className="h-3.5 w-3.5 text-terracotta-dark"
                            aria-hidden="true"
                          />
                          {booking.guests}{' '}
                          {booking.guests === 1 ? 'guest' : 'guests'}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <Link
                          to={`/stays/${booking.property.slug}`}
                          className="text-xs font-medium text-charcoal-muted hover:text-charcoal"
                        >
                          View Stay
                        </Link>
                        <Link
                          to={`/my-bookings/${booking.id}`}
                          className="btn-secondary text-xs"
                        >
                          <span>View Details</span>
                          <ArrowRight
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
