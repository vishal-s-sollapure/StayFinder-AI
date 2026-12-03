import type { SupabaseClient } from '@supabase/supabase-js';
import { AppError } from '../middleware/errorHandler';
import type { Property } from '../types/api';
import {
  handleSupabaseQueryFailure,
  isSupabaseUnavailableError,
} from '../utils/supabaseErrors';
import {
  calculateServerBookingBreakdown,
  formatSimulatedBookingReference,
  getTodayUtcIso,
  reconstructBookingBreakdown,
  validateBookingDates,
} from './bookingPricingService';
import { mapPropertyRow, type PropertyRow } from './propertyService';

export const SIMULATED_BOOKING_DISCLAIMER =
  'This is a simulated booking for demonstration purposes. No real accommodation reservation is created and no payment is collected.';

export type BookingApiStatus = 'confirmed_demo' | 'cancelled';
export type BookingTimelineStatus = 'upcoming' | 'completed' | 'cancelled';

export interface BookingDto {
  id: string;
  bookingReference: string;
  propertyId: string;
  userId: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  nightlyRateInr: number;
  subtotalInr: number;
  preparationFeeInr: number;
  serviceFeeInr: number;
  estimatedGstInr: number;
  totalEstimateInr: number;
  status: BookingApiStatus;
  timelineStatus: BookingTimelineStatus;
  isDemoBooking: true;
  disclaimer: string;
  schemaMode: '004-full' | '001-compat';
  createdAt: string;
  updatedAt: string;
  cancelledAt: string | null;
  property: Property;
}

export interface CreateSimulatedBookingInput {
  propertyId?: string;
  slug?: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  idempotencyKey?: string;
}

export interface CreateSimulatedBookingResult {
  booking: BookingDto;
  deduplicated: boolean;
}

interface BookingRow001 {
  id: string;
  user_id: string;
  property_id: string;
  check_in: string;
  check_out: string;
  guests: number;
  nightly_rate_inr: number;
  total_estimate_inr: number;
  status: 'confirmed_demo' | 'draft_estimate' | 'pending_demo' | 'cancelled';
  is_demo_booking: boolean;
  created_at: string;
  updated_at: string;
  properties: PropertyRow | PropertyRow[] | null;
}

interface BookingRow004 extends BookingRow001 {
  booking_reference?: string | null;
  nights?: number | null;
  subtotal_inr?: number | null;
  preparation_fee_inr?: number | null;
  service_fee_inr?: number | null;
  estimated_gst_inr?: number | null;
  idempotency_key?: string | null;
  cancelled_at?: string | null;
}

const PROPERTY_BOOKING_SELECT = `
  id, slug, title, subtitle, city, destination_slug, neighborhood, state,
  category, nightly_price_inr, max_guests, bedrooms, bathrooms, rating,
  review_count, featured, vibe_tags, short_description, artwork_variant,
  is_demo_data,
  property_amenities (
    amenities ( slug, name, filter_group )
  )
`;

const BOOKING_SELECT_004 = `
  id, user_id, property_id, booking_reference, check_in, check_out, nights,
  guests, nightly_rate_inr, subtotal_inr, preparation_fee_inr, service_fee_inr,
  estimated_gst_inr, total_estimate_inr, status, is_demo_booking,
  idempotency_key, created_at, updated_at, cancelled_at,
  properties (${PROPERTY_BOOKING_SELECT})
`;

const BOOKING_SELECT_001 = `
  id, user_id, property_id, check_in, check_out, guests, nightly_rate_inr,
  total_estimate_inr, status, is_demo_booking, created_at, updated_at,
  properties (${PROPERTY_BOOKING_SELECT})
`;

// Tracks idempotency keys and in-flight requests across 001-compat mode until migration 004 is applied.
const compatIdempotencyCache = new Map<
  string,
  { bookingId: string; expiresAt: number }
>();
const inFlightIdempotencyRequests = new Map<string, Promise<BookingDto>>();
const IDEMPOTENCY_TTL_MS = 30 * 60 * 1000;
let loggedCompatFallback = false;

function pruneIdempotencyCache(now: number): void {
  for (const [key, entry] of compatIdempotencyCache.entries()) {
    if (entry.expiresAt <= now) {
      compatIdempotencyCache.delete(key);
    }
  }
}

function getCompatIdempotencyBookingId(
  userId: string,
  idempotencyKey?: string
): string | null {
  if (!idempotencyKey) return null;
  const now = Date.now();
  pruneIdempotencyCache(now);
  const hit = compatIdempotencyCache.get(`${userId}:${idempotencyKey}`);
  return hit && hit.expiresAt > now ? hit.bookingId : null;
}

function rememberCompatIdempotency(
  userId: string,
  idempotencyKey: string | undefined,
  bookingId: string
): void {
  if (!idempotencyKey) return;
  const now = Date.now();
  pruneIdempotencyCache(now);
  compatIdempotencyCache.set(`${userId}:${idempotencyKey}`, {
    bookingId,
    expiresAt: now + IDEMPOTENCY_TTL_MS,
  });
}

function isMissing004SchemaError(error: {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
}): boolean {
  const code = error.code ?? '';
  const combined = `${error.message ?? ''} ${error.details ?? ''} ${error.hint ?? ''}`;

  if (code === 'PGRST204' || code === '42703') {
    return true;
  }

  if (
    code === '23514' &&
    /chk_bookings_status|confirmed_demo|bookings_status_check/i.test(combined)
  ) {
    return true;
  }

  return /could not find the '.*' column|column .* does not exist/i.test(
    combined
  );
}

function logSchemaCompatNotice(): void {
  if (!loggedCompatFallback) {
    loggedCompatFallback = true;
    console.warn(
      '[bookings] Using 001-compatible bookings schema fallback until migration 004 is applied.'
    );
  }
}

function throwMappedBookingDbError(
  context: string,
  error: {
    code?: string;
    message?: string;
    details?: string;
    hint?: string;
  }
): never {
  if (isSupabaseUnavailableError(error)) {
    throw new AppError(
      503,
      'DATABASE_UNAVAILABLE',
      'Booking service is temporarily unavailable.'
    );
  }

  handleSupabaseQueryFailure(context, error);
}

function mapBookingRow(
  row: BookingRow004,
  schemaMode: '004-full' | '001-compat'
): BookingDto {
  const rawProperty = Array.isArray(row.properties)
    ? row.properties[0]
    : row.properties;

  if (!rawProperty) {
    throw new AppError(
      502,
      'DATABASE_QUERY_ERROR',
      'Booking property metadata could not be loaded.'
    );
  }

  const { property } = mapPropertyRow(rawProperty);
  const breakdown = reconstructBookingBreakdown(
    row.nightly_rate_inr,
    row.check_in,
    row.check_out,
    {
      nights: row.nights,
      subtotalInr: row.subtotal_inr,
      preparationFeeInr: row.preparation_fee_inr,
      serviceFeeInr: row.service_fee_inr,
      estimatedGstInr: row.estimated_gst_inr,
      totalEstimateInr: row.total_estimate_inr,
    }
  );

  const normalizedStatus: BookingApiStatus =
    row.status === 'cancelled' ? 'cancelled' : 'confirmed_demo';
  const todayIso = getTodayUtcIso();
  const timelineStatus: BookingTimelineStatus =
    normalizedStatus === 'cancelled'
      ? 'cancelled'
      : row.check_out < todayIso
        ? 'completed'
        : 'upcoming';

  const cancelledAt =
    normalizedStatus === 'cancelled'
      ? (row.cancelled_at ?? row.updated_at)
      : null;

  return {
    id: row.id,
    bookingReference:
      row.booking_reference ??
      formatSimulatedBookingReference(row.id, row.created_at),
    propertyId: row.property_id,
    userId: row.user_id,
    checkIn: row.check_in,
    checkOut: row.check_out,
    nights: breakdown.nights,
    guests: row.guests,
    nightlyRateInr: breakdown.nightlyRateInr,
    subtotalInr: breakdown.subtotalInr,
    preparationFeeInr: breakdown.preparationFeeInr,
    serviceFeeInr: breakdown.serviceFeeInr,
    estimatedGstInr: breakdown.estimatedGstInr,
    totalEstimateInr: breakdown.totalEstimateInr,
    status: normalizedStatus,
    timelineStatus,
    isDemoBooking: true,
    disclaimer: SIMULATED_BOOKING_DISCLAIMER,
    schemaMode,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    cancelledAt,
    property,
  };
}

async function resolvePublishedPropertyForBooking(
  userClient: SupabaseClient,
  identifier: { propertyId?: string; slug?: string }
): Promise<Property> {
  let query = userClient
    .from('properties')
    .select(PROPERTY_BOOKING_SELECT)
    .eq('is_published', true);

  if (identifier.propertyId) {
    query = query.eq('id', identifier.propertyId);
  } else if (identifier.slug) {
    query = query.eq('slug', identifier.slug.trim().toLowerCase());
  } else {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Provide either propertyId or slug.'
    );
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    throwMappedBookingDbError('booking property lookup', error);
  }

  if (!data) {
    throw new AppError(
      404,
      'PROPERTY_NOT_FOUND',
      'The requested published stay could not be found.'
    );
  }

  const { property } = mapPropertyRow(data as unknown as PropertyRow);
  return property;
}

async function fetchBookingRowById(
  userClient: SupabaseClient,
  userId: string,
  bookingId: string
): Promise<{ row: BookingRow004; schemaMode: '004-full' | '001-compat' } | null> {
  const { data, error } = await userClient
    .from('bookings')
    .select(BOOKING_SELECT_004)
    .eq('id', bookingId)
    .eq('user_id', userId)
    .maybeSingle();

  if (!error) {
    return data
      ? {
          row: data as unknown as BookingRow004,
          schemaMode: '004-full',
        }
      : null;
  }

  if (!isMissing004SchemaError(error)) {
    throwMappedBookingDbError('booking lookup', error);
  }

  logSchemaCompatNotice();

  const compat = await userClient
    .from('bookings')
    .select(BOOKING_SELECT_001)
    .eq('id', bookingId)
    .eq('user_id', userId)
    .maybeSingle();

  if (compat.error) {
    throwMappedBookingDbError('booking lookup (compat)', compat.error);
  }

  return compat.data
    ? {
        row: compat.data as unknown as BookingRow004,
        schemaMode: '001-compat',
      }
    : null;
}

async function findExistingByIdempotency(
  userClient: SupabaseClient,
  userId: string,
  idempotencyKey?: string
): Promise<BookingDto | null> {
  if (!idempotencyKey) return null;

  const { data, error } = await userClient
    .from('bookings')
    .select(BOOKING_SELECT_004)
    .eq('user_id', userId)
    .eq('idempotency_key', idempotencyKey)
    .maybeSingle();

  if (!error) {
    return data
      ? mapBookingRow(data as unknown as BookingRow004, '004-full')
      : null;
  }

  if (!isMissing004SchemaError(error)) {
    throwMappedBookingDbError('booking idempotency lookup', error);
  }

  logSchemaCompatNotice();

  const cachedBookingId = getCompatIdempotencyBookingId(userId, idempotencyKey);
  if (!cachedBookingId) return null;

  const existing = await fetchBookingRowById(userClient, userId, cachedBookingId);
  return existing ? mapBookingRow(existing.row, existing.schemaMode) : null;
}

export async function createSimulatedBooking(
  userClient: SupabaseClient,
  userId: string,
  input: CreateSimulatedBookingInput
): Promise<CreateSimulatedBookingResult> {
  const { checkIn, checkOut } = validateBookingDates(
    input.checkIn,
    input.checkOut
  );

  const property = await resolvePublishedPropertyForBooking(userClient, {
    propertyId: input.propertyId,
    slug: input.slug,
  });

  if (input.guests < 1 || input.guests > property.maxGuests) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      `${property.title} accommodates between 1 and ${property.maxGuests} ${
        property.maxGuests === 1 ? 'guest' : 'guests'
      }.`
    );
  }

  const normalizedKey = input.idempotencyKey?.trim() || undefined;

  if (normalizedKey) {
    const cacheKey = `${userId}:${normalizedKey}`;
    const inFlight = inFlightIdempotencyRequests.get(cacheKey);
    if (inFlight) {
      const booking = await inFlight;
      return { booking, deduplicated: true };
    }

    const existing = await findExistingByIdempotency(
      userClient,
      userId,
      normalizedKey
    );
    if (existing) {
      return { booking: existing, deduplicated: true };
    }

    const executeTask = async (): Promise<BookingDto> => {
      const breakdown = calculateServerBookingBreakdown(
        property.nightlyPriceInr,
        checkIn,
        checkOut
      );

      const candidateReference = `SF-DEMO-${new Date().getUTCFullYear()}-${crypto
        .randomUUID()
        .replace(/-/g, '')
        .slice(0, 6)
        .toUpperCase()}`;

      const insert004 = await userClient
        .from('bookings')
        .insert({
          user_id: userId,
          property_id: property.id,
          booking_reference: candidateReference,
          check_in: checkIn,
          check_out: checkOut,
          nights: breakdown.nights,
          guests: input.guests,
          nightly_rate_inr: breakdown.nightlyRateInr,
          subtotal_inr: breakdown.subtotalInr,
          preparation_fee_inr: breakdown.preparationFeeInr,
          service_fee_inr: breakdown.serviceFeeInr,
          estimated_gst_inr: breakdown.estimatedGstInr,
          total_estimate_inr: breakdown.totalEstimateInr,
          status: 'confirmed_demo',
          is_demo_booking: true,
          idempotency_key: normalizedKey,
        })
        .select(BOOKING_SELECT_004)
        .single();

      if (!insert004.error && insert004.data) {
        return mapBookingRow(
          insert004.data as unknown as BookingRow004,
          '004-full'
        );
      }

      if (insert004.error?.code === '23505') {
        const duplicate = await findExistingByIdempotency(
          userClient,
          userId,
          normalizedKey
        );
        if (duplicate) {
          return duplicate;
        }
      }

      if (insert004.error && !isMissing004SchemaError(insert004.error)) {
        throwMappedBookingDbError('simulated booking creation', insert004.error);
      }

      logSchemaCompatNotice();

      const insert001 = await userClient
        .from('bookings')
        .insert({
          user_id: userId,
          property_id: property.id,
          check_in: checkIn,
          check_out: checkOut,
          guests: input.guests,
          nightly_rate_inr: breakdown.nightlyRateInr,
          total_estimate_inr: breakdown.totalEstimateInr,
          status: 'pending_demo',
          is_demo_booking: true,
        })
        .select(BOOKING_SELECT_001)
        .single();

      if (insert001.error || !insert001.data) {
        if (insert001.error) {
          throwMappedBookingDbError(
            'simulated booking creation (compat)',
            insert001.error
          );
        }
        throw new AppError(
          502,
          'DATABASE_QUERY_ERROR',
          'Simulated booking could not be persisted.'
        );
      }

      const booking = mapBookingRow(
        insert001.data as unknown as BookingRow004,
        '001-compat'
      );
      rememberCompatIdempotency(userId, normalizedKey, booking.id);
      return booking;
    };

    const pendingPromise = executeTask();
    inFlightIdempotencyRequests.set(cacheKey, pendingPromise);
    try {
      const booking = await pendingPromise;
      return { booking, deduplicated: false };
    } finally {
      inFlightIdempotencyRequests.delete(cacheKey);
    }
  }

  const breakdown = calculateServerBookingBreakdown(
    property.nightlyPriceInr,
    checkIn,
    checkOut
  );

  const candidateReference = `SF-DEMO-${new Date().getUTCFullYear()}-${crypto
    .randomUUID()
    .replace(/-/g, '')
    .slice(0, 6)
    .toUpperCase()}`;

  const insert004 = await userClient
    .from('bookings')
    .insert({
      user_id: userId,
      property_id: property.id,
      booking_reference: candidateReference,
      check_in: checkIn,
      check_out: checkOut,
      nights: breakdown.nights,
      guests: input.guests,
      nightly_rate_inr: breakdown.nightlyRateInr,
      subtotal_inr: breakdown.subtotalInr,
      preparation_fee_inr: breakdown.preparationFeeInr,
      service_fee_inr: breakdown.serviceFeeInr,
      estimated_gst_inr: breakdown.estimatedGstInr,
      total_estimate_inr: breakdown.totalEstimateInr,
      status: 'confirmed_demo',
      is_demo_booking: true,
    })
    .select(BOOKING_SELECT_004)
    .single();

  if (!insert004.error && insert004.data) {
    const booking = mapBookingRow(
      insert004.data as unknown as BookingRow004,
      '004-full'
    );
    return { booking, deduplicated: false };
  }

  if (insert004.error && !isMissing004SchemaError(insert004.error)) {
    throwMappedBookingDbError('simulated booking creation', insert004.error);
  }

  logSchemaCompatNotice();

  const insert001 = await userClient
    .from('bookings')
    .insert({
      user_id: userId,
      property_id: property.id,
      check_in: checkIn,
      check_out: checkOut,
      guests: input.guests,
      nightly_rate_inr: breakdown.nightlyRateInr,
      total_estimate_inr: breakdown.totalEstimateInr,
      status: 'pending_demo',
      is_demo_booking: true,
    })
    .select(BOOKING_SELECT_001)
    .single();

  if (insert001.error || !insert001.data) {
    if (insert001.error) {
      throwMappedBookingDbError(
        'simulated booking creation (compat)',
        insert001.error
      );
    }
    throw new AppError(
      502,
      'DATABASE_QUERY_ERROR',
      'Simulated booking could not be persisted.'
    );
  }

  const booking = mapBookingRow(
    insert001.data as unknown as BookingRow004,
    '001-compat'
  );
  return { booking, deduplicated: false };
}

export async function listUserBookings(
  userClient: SupabaseClient,
  userId: string
): Promise<BookingDto[]> {
  const res004 = await userClient
    .from('bookings')
    .select(BOOKING_SELECT_004)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (!res004.error) {
    return ((res004.data ?? []) as unknown as BookingRow004[]).map((row) =>
      mapBookingRow(row, '004-full')
    );
  }

  if (!isMissing004SchemaError(res004.error)) {
    throwMappedBookingDbError('booking list retrieval', res004.error);
  }

  logSchemaCompatNotice();

  const res001 = await userClient
    .from('bookings')
    .select(BOOKING_SELECT_001)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (res001.error) {
    throwMappedBookingDbError('booking list retrieval (compat)', res001.error);
  }

  return ((res001.data ?? []) as unknown as BookingRow004[]).map((row) =>
    mapBookingRow(row, '001-compat')
  );
}

export async function getUserBookingById(
  userClient: SupabaseClient,
  userId: string,
  bookingId: string
): Promise<BookingDto> {
  const result = await fetchBookingRowById(userClient, userId, bookingId);
  if (!result) {
    throw new AppError(
      404,
      'BOOKING_NOT_FOUND',
      'The requested simulated booking could not be found.'
    );
  }

  return mapBookingRow(result.row, result.schemaMode);
}

export async function cancelUserBooking(
  userClient: SupabaseClient,
  userId: string,
  bookingId: string
): Promise<BookingDto> {
  const existing = await fetchBookingRowById(userClient, userId, bookingId);
  if (!existing) {
    throw new AppError(
      404,
      'BOOKING_NOT_FOUND',
      'The requested simulated booking could not be found.'
    );
  }

  if (existing.row.status === 'cancelled') {
    throw new AppError(
      409,
      'BOOKING_ALREADY_CANCELLED',
      'This simulated booking has already been cancelled.'
    );
  }

  if (existing.schemaMode === '004-full') {
    const updated004 = await userClient
      .from('bookings')
      .update({
        status: 'cancelled',
        cancelled_at: new Date().toISOString(),
      })
      .eq('id', bookingId)
      .eq('user_id', userId)
      .neq('status', 'cancelled')
      .select(BOOKING_SELECT_004)
      .maybeSingle();

    if (!updated004.error && updated004.data) {
      return mapBookingRow(
        updated004.data as unknown as BookingRow004,
        '004-full'
      );
    }

    if (!updated004.error && !updated004.data) {
      throw new AppError(
        409,
        'BOOKING_ALREADY_CANCELLED',
        'This simulated booking has already been cancelled.'
      );
    }

    if (updated004.error && !isMissing004SchemaError(updated004.error)) {
      throwMappedBookingDbError('booking cancellation', updated004.error);
    }
  }

  logSchemaCompatNotice();

  const updated001 = await userClient
    .from('bookings')
    .update({ status: 'cancelled' })
    .eq('id', bookingId)
    .eq('user_id', userId)
    .neq('status', 'cancelled')
    .select(BOOKING_SELECT_001)
    .maybeSingle();

  if (updated001.error) {
    throwMappedBookingDbError(
      'booking cancellation (compat)',
      updated001.error
    );
  }

  if (!updated001.data) {
    throw new AppError(
      409,
      'BOOKING_ALREADY_CANCELLED',
      'This simulated booking has already been cancelled.'
    );
  }

  return mapBookingRow(
    updated001.data as unknown as BookingRow004,
    '001-compat'
  );
}
