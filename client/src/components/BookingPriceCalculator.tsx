import { useMemo, useState } from 'react';
import { ArrowRight, Calendar, CheckCircle2, Info, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { formatInr } from '../services/stayService';
import type { Property } from '../types/stay';
import {
  addDaysIso,
  calculateDemoStayEstimate,
  calculateNightsBetween,
  getDefaultDemoDates,
} from '../utils/pricing';

interface BookingPriceCalculatorProps {
  property: Property;
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialGuests?: number;
}

const NIGHT_PRESETS = [2, 3, 5] as const;

export function BookingPriceCalculator({
  property,
  initialCheckIn,
  initialCheckOut,
  initialGuests,
}: BookingPriceCalculatorProps) {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const defaults = useMemo(() => getDefaultDemoDates(3), []);

  const [checkIn, setCheckIn] = useState<string>(
    initialCheckIn || defaults.checkIn
  );
  const [checkOut, setCheckOut] = useState<string>(
    initialCheckOut ||
      (initialCheckIn ? addDaysIso(initialCheckIn, 3) : defaults.checkOut)
  );
  const [guests, setGuests] = useState<number>(() => {
    const base = initialGuests && initialGuests > 0 ? initialGuests : 2;
    return Math.min(base, property.maxGuests);
  });
  const [previewSubmitted, setPreviewSubmitted] = useState(false);

  const nights = useMemo(
    () => calculateNightsBetween(checkIn, checkOut),
    [checkIn, checkOut]
  );

  const dateValidationError = useMemo(() => {
    if (!checkIn || !checkOut) {
      return 'Select both check-in and check-out dates to calculate a demo estimate.';
    }
    if (checkIn < todayIso) {
      return 'Check-in date cannot be in the past.';
    }
    if (nights === null) {
      return 'Check-out date must be at least 1 night after check-in.';
    }
    if (nights > 60) {
      return 'Simulated bookings support up to 60 nights per stay.';
    }
    return '';
  }, [checkIn, checkOut, nights, todayIso]);

  const estimate = useMemo(() => {
    if (nights === null || dateValidationError) return null;
    return calculateDemoStayEstimate(property.nightlyPriceInr, nights);
  }, [property.nightlyPriceInr, nights, dateValidationError]);

  const guestOptions = Array.from(
    { length: property.maxGuests },
    (_, index) => index + 1
  );

  const applyNightPreset = (presetNights: number) => {
    const baseCheckIn = checkIn || defaults.checkIn;
    setCheckIn(baseCheckIn);
    setCheckOut(addDaysIso(baseCheckIn, presetNights));
    setPreviewSubmitted(false);
  };

  return (
    <aside
      aria-label="Demo stay price calculator"
      className="rounded-3xl border border-sand bg-ivory-soft p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-sand/70 pb-4">
        <div>
          <p className="text-2xl font-semibold text-charcoal">
            {formatInr(property.nightlyPriceInr)}
            <span className="text-sm font-normal text-charcoal-muted">
              {' '}
              / night
            </span>
          </p>
          <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-terracotta-dark">
            Demo Tariff · Price Estimator
          </p>
        </div>

        <span className="rounded-full border border-sand bg-ivory px-2.5 py-1 text-[11px] font-medium text-sage-dark">
          No live booking
        </span>
      </div>

      <div className="mt-4 space-y-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="calc-checkin"
              className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted"
            >
              <Calendar className="h-3.5 w-3.5 text-terracotta-dark" aria-hidden="true" />
              Check-in
            </label>
            <input
              id="calc-checkin"
              type="date"
              value={checkIn}
              min={todayIso}
              onChange={(e) => {
                const nextIn = e.target.value;
                setCheckIn(nextIn);
                if (nextIn && checkOut && checkOut <= nextIn) {
                  setCheckOut(addDaysIso(nextIn, 1));
                }
                setPreviewSubmitted(false);
              }}
              className="input-field"
            />
          </div>

          <div>
            <label
              htmlFor="calc-checkout"
              className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted"
            >
              <Calendar className="h-3.5 w-3.5 text-terracotta-dark" aria-hidden="true" />
              Check-out
            </label>
            <input
              id="calc-checkout"
              type="date"
              value={checkOut}
              min={checkIn ? addDaysIso(checkIn, 1) : undefined}
              onChange={(e) => {
                setCheckOut(e.target.value);
                setPreviewSubmitted(false);
              }}
              className="input-field"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-charcoal-muted">
            Quick nights:
          </span>
          {NIGHT_PRESETS.map((preset) => {
            const active = nights === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => applyNightPreset(preset)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
                  active
                    ? 'bg-charcoal text-ivory'
                    : 'border border-sand bg-ivory text-charcoal-soft hover:border-charcoal'
                }`}
              >
                {preset} nights
              </button>
            );
          })}
        </div>

        <div>
          <label
            htmlFor="calc-guests"
            className="mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted"
          >
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-terracotta-dark" aria-hidden="true" />
              Guests
            </span>
            <span className="normal-case font-medium text-charcoal-muted">
              Max {property.maxGuests}
            </span>
          </label>
          <select
            id="calc-guests"
            value={guests}
            onChange={(e) => {
              setGuests(Number(e.target.value));
              setPreviewSubmitted(false);
            }}
            className="input-field"
          >
            {guestOptions.map((count) => (
              <option key={count} value={count}>
                {count} {count === 1 ? 'Guest' : 'Guests'}
              </option>
            ))}
          </select>
        </div>
      </div>

      {dateValidationError ? (
        <div
          role="alert"
          className="mt-4 rounded-2xl border border-terracotta/40 bg-terracotta-light px-3.5 py-2.5 text-xs font-medium text-terracotta-dark"
        >
          {dateValidationError}
        </div>
      ) : (
        estimate && (
          <div className="mt-5 space-y-2.5 border-t border-sand/70 pt-4 text-sm">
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
              <span>Demo stay preparation fee</span>
              <span className="font-medium tabular-nums text-charcoal">
                {formatInr(estimate.demoPreparationFeeInr)}
              </span>
            </div>

            <div className="flex items-center justify-between text-charcoal-soft">
              <span>Demo platform service fee (8%)</span>
              <span className="font-medium tabular-nums text-charcoal">
                {formatInr(estimate.demoServiceFeeInr)}
              </span>
            </div>

            <div className="flex items-center justify-between text-charcoal-soft">
              <span>Estimated GST (12% demo)</span>
              <span className="font-medium tabular-nums text-charcoal">
                {formatInr(estimate.demoGstInr)}
              </span>
            </div>

            <div className="flex items-center justify-between border-t border-sand pt-3 text-base font-semibold text-charcoal">
              <span>Estimated Demo Total</span>
              <span className="tabular-nums">{formatInr(estimate.totalEstimateInr)}</span>
            </div>
          </div>
        )
      )}

      <button
        type="button"
        disabled={!estimate || isAuthLoading}
        onClick={() => {
          if (!estimate) return;
          const reviewPath = `/booking/review?property=${encodeURIComponent(
            property.slug
          )}&checkIn=${encodeURIComponent(
            checkIn
          )}&checkOut=${encodeURIComponent(checkOut)}&guests=${guests}`;

          if (!isAuthenticated) {
            navigate('/login', { state: { from: reviewPath } });
            return;
          }
          navigate(reviewPath);
        }}
        className="btn-terracotta mt-5 w-full"
      >
        <span>Reserve Demo Stay</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>

      <button
        type="button"
        disabled={!estimate}
        onClick={() => setPreviewSubmitted(true)}
        className="btn-secondary mt-2.5 w-full"
      >
        Preview Demo Estimate
      </button>

      {!isAuthLoading && !isAuthenticated && (
        <p className="mt-2.5 text-center text-[11px] text-charcoal-muted">
          Sign in is required to confirm a simulated booking.
        </p>
      )}

      {previewSubmitted && estimate && (
        <div
          role="status"
          className="mt-4 rounded-2xl border border-sage/40 bg-sage-light p-3.5 text-xs text-charcoal"
        >
          <p className="flex items-center gap-1.5 font-semibold text-sage-dark">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Simulated Estimate Prepared (Demo Only)
          </p>
          <p className="mt-1.5 leading-relaxed text-charcoal-soft">
            {estimate.nights} {estimate.nights === 1 ? 'night' : 'nights'} for{' '}
            {guests} {guests === 1 ? 'guest' : 'guests'} ({checkIn} → {checkOut})
            at an estimated demo total of{' '}
            <strong className="text-charcoal">
              {formatInr(estimate.totalEstimateInr)}
            </strong>
            . No reservation was confirmed and no payment was processed.
          </p>
        </div>
      )}

      <p className="mt-3.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-charcoal-muted">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          All nightly tariffs, fees, and taxes are illustrative demonstration
          figures. Simulated bookings do not collect payment or reserve live
          inventory.
        </span>
      </p>
    </aside>
  );
}
