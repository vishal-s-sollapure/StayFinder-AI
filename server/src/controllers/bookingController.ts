import type { NextFunction, Request, Response } from 'express';
import { createSupabaseUserClient } from '../config/database';
import { AppError } from '../middleware/errorHandler';
import {
  cancelUserBooking,
  createSimulatedBooking,
  getUserBookingById,
  listUserBookings,
  type BookingDto,
} from '../services/bookingService';
import type { ApiSuccessResponse } from '../types/api';

function requireUserClient(req: Request) {
  if (!req.auth) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication required.');
  }

  const client = createSupabaseUserClient(req.auth.accessToken);
  if (!client) {
    throw new AppError(
      503,
      'DATABASE_UNAVAILABLE',
      'Booking service is currently unavailable.'
    );
  }

  return { client, userId: req.auth.user.id };
}

export async function postBooking(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { client, userId } = requireUserClient(req);
    const body = req.validatedBody as {
      propertyId?: string;
      slug?: string;
      checkIn: string;
      checkOut: string;
      guests: number;
      idempotencyKey?: string;
    };

    const result = await createSimulatedBooking(client, userId, body);

    const payload: ApiSuccessResponse<BookingDto> & {
      meta: { deduplicated?: boolean; schemaMode?: string };
    } = {
      success: true,
      data: result.booking,
      meta: {
        timestamp: new Date().toISOString(),
        isDemoData: true,
        deduplicated: result.deduplicated,
        schemaMode: result.booking.schemaMode,
      },
    };

    res.status(result.deduplicated ? 200 : 201).json(payload);
  } catch (err) {
    next(err);
  }
}

export async function getBookings(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { client, userId } = requireUserClient(req);
    const bookings = await listUserBookings(client, userId);

    const payload: ApiSuccessResponse<BookingDto[]> = {
      success: true,
      data: bookings,
      meta: {
        timestamp: new Date().toISOString(),
        isDemoData: true,
        total: bookings.length,
      },
    };

    res.status(200).json(payload);
  } catch (err) {
    next(err);
  }
}

export async function getBookingById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { client, userId } = requireUserClient(req);
    const { id } = req.validatedParams as { id: string };
    const booking = await getUserBookingById(client, userId, id);

    const payload: ApiSuccessResponse<BookingDto> = {
      success: true,
      data: booking,
      meta: {
        timestamp: new Date().toISOString(),
        isDemoData: true,
      },
    };

    res.status(200).json(payload);
  } catch (err) {
    next(err);
  }
}

export async function patchCancelBooking(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { client, userId } = requireUserClient(req);
    const { id } = req.validatedParams as { id: string };
    const booking = await cancelUserBooking(client, userId, id);

    const payload: ApiSuccessResponse<BookingDto> = {
      success: true,
      data: booking,
      meta: {
        timestamp: new Date().toISOString(),
        isDemoData: true,
      },
    };

    res.status(200).json(payload);
  } catch (err) {
    next(err);
  }
}
