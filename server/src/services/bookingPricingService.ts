import { AppError } from '../middleware/errorHandler';

export const DEMO_PREPARATION_FEE_INR = 650;
export const DEMO_SERVICE_FEE_RATE = 0.08;
export const DEMO_GST_RATE = 0.12;
export const MAX_BOOKING_NIGHTS = 60;

const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

export interface BookingPriceBreakdown {
  nights: number;
  nightlyRateInr: number;
  subtotalInr: number;
  preparationFeeInr: number;
  serviceFeeInr: number;
  estimatedGstInr: number;
  totalEstimateInr: number;
}

export function getTodayUtcIso(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function parseIsoDateUtc(value: string): Date | null {
  const match = ISO_DATE_REGEX.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(date.getTime()) ||
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

export function calculateNightsBetween(
  checkIn: string,
  checkOut: string
): number | null {
  const start = parseIsoDateUtc(checkIn);
  const end = parseIsoDateUtc(checkOut);
  if (!start || !end) return null;

  const diffDays = Math.round((end.getTime() - start.getTime()) / MS_PER_DAY);
  return diffDays > 0 ? diffDays : null;
}

export function validateBookingDates(
  checkInRaw: string,
  checkOutRaw: string,
  options?: { allowPastCheckIn?: boolean; todayIso?: string }
): { checkIn: string; checkOut: string; nights: number } {
  const checkIn = checkInRaw.trim();
  const checkOut = checkOutRaw.trim();

  const start = parseIsoDateUtc(checkIn);
  const end = parseIsoDateUtc(checkOut);

  if (!start || !end) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Check-in and check-out dates must be valid YYYY-MM-DD calendar dates.'
    );
  }

  const todayIso = options?.todayIso ?? getTodayUtcIso();
  if (!options?.allowPastCheckIn && checkIn < todayIso) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Check-in date cannot be in the past.'
    );
  }

  const nights = Math.round((end.getTime() - start.getTime()) / MS_PER_DAY);
  if (nights <= 0) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Check-out date must be after the check-in date.'
    );
  }

  if (nights > MAX_BOOKING_NIGHTS) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      `Simulated bookings support up to ${MAX_BOOKING_NIGHTS} nights per stay.`
    );
  }

  return { checkIn, checkOut, nights };
}

export function calculateServerBookingBreakdown(
  nightlyRateInr: number,
  checkIn: string,
  checkOut: string
): BookingPriceBreakdown {
  if (!Number.isFinite(nightlyRateInr) || nightlyRateInr <= 0) {
    throw new AppError(
      500,
      'INTERNAL_SERVER_ERROR',
      'Invalid nightly tariff configured for stay.'
    );
  }

  const nights = calculateNightsBetween(checkIn, checkOut);
  if (!nights) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Check-out date must be after the check-in date.'
    );
  }

  const safeNightlyRate = Math.round(nightlyRateInr);
  const subtotalInr = safeNightlyRate * nights;
  const preparationFeeInr = DEMO_PREPARATION_FEE_INR;
  const serviceFeeInr = Math.round(subtotalInr * DEMO_SERVICE_FEE_RATE);
  const estimatedGstInr = Math.round(subtotalInr * DEMO_GST_RATE);
  const totalEstimateInr =
    subtotalInr + preparationFeeInr + serviceFeeInr + estimatedGstInr;

  return {
    nights,
    nightlyRateInr: safeNightlyRate,
    subtotalInr,
    preparationFeeInr,
    serviceFeeInr,
    estimatedGstInr,
    totalEstimateInr,
  };
}

export function reconstructBookingBreakdown(
  nightlyRateInr: number,
  checkIn: string,
  checkOut: string,
  stored?: {
    nights?: number | null;
    subtotalInr?: number | null;
    preparationFeeInr?: number | null;
    serviceFeeInr?: number | null;
    estimatedGstInr?: number | null;
    totalEstimateInr?: number | null;
  }
): BookingPriceBreakdown {
  const calculated = calculateServerBookingBreakdown(
    nightlyRateInr,
    checkIn,
    checkOut
  );

  return {
    nights: stored?.nights ?? calculated.nights,
    nightlyRateInr: calculated.nightlyRateInr,
    subtotalInr: stored?.subtotalInr ?? calculated.subtotalInr,
    preparationFeeInr:
      stored?.preparationFeeInr ?? calculated.preparationFeeInr,
    serviceFeeInr: stored?.serviceFeeInr ?? calculated.serviceFeeInr,
    estimatedGstInr: stored?.estimatedGstInr ?? calculated.estimatedGstInr,
    totalEstimateInr: stored?.totalEstimateInr ?? calculated.totalEstimateInr,
  };
}

export function formatSimulatedBookingReference(
  bookingId: string,
  createdAtIso?: string | null
): string {
  const year =
    createdAtIso && /^\d{4}/.test(createdAtIso)
      ? createdAtIso.slice(0, 4)
      : String(new Date().getUTCFullYear());
  const compact = bookingId.replace(/[^a-fA-F0-9]/g, '').toUpperCase();
  const suffix = (compact.slice(-6) || 'DEMO00').padStart(6, '0');
  return `SF-DEMO-${year}-${suffix}`;
}
