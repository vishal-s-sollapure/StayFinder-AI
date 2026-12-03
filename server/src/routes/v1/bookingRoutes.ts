import { Router } from 'express';
import { z } from 'zod';
import {
  getBookingById,
  getBookings,
  patchCancelBooking,
  postBooking,
} from '../../controllers/bookingController';
import { requireAuth } from '../../middleware/authenticate';
import { validateBody, validateParams } from '../../middleware/validate';

const bookingIdParamSchema = z.object({
  id: z.string().trim().uuid('Provide a valid booking ID.'),
});

const createBookingBodySchema = z
  .object({
    propertyId: z.string().trim().uuid().optional(),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .regex(/^[a-z0-9-]+$/, 'Invalid property slug format.')
      .optional(),
    checkIn: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'checkIn must use YYYY-MM-DD format.'),
    checkOut: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'checkOut must use YYYY-MM-DD format.'),
    guests: z.coerce
      .number()
      .int('guests must be a whole number.')
      .min(1, 'At least 1 guest is required.')
      .max(20, 'Maximum 20 guests allowed per inquiry.'),
    idempotencyKey: z
      .string()
      .trim()
      .min(8, 'idempotencyKey must be at least 8 characters.')
      .max(120, 'idempotencyKey cannot exceed 120 characters.')
      .regex(
        /^[a-zA-Z0-9._:-]+$/,
        'idempotencyKey contains unsupported characters.'
      )
      .optional(),
  })
  .strict()
  .refine((data) => Boolean(data.propertyId || data.slug), {
    message: 'Either propertyId or slug is required.',
  });

const cancelBookingBodySchema = z.object({}).strict().optional();

const bookingRouter = Router();

bookingRouter.use(requireAuth);
bookingRouter.post('/', validateBody(createBookingBodySchema), postBooking);
bookingRouter.get('/', getBookings);
bookingRouter.get(
  '/:id',
  validateParams(bookingIdParamSchema),
  getBookingById
);
bookingRouter.patch(
  '/:id/cancel',
  validateParams(bookingIdParamSchema),
  validateBody(cancelBookingBodySchema),
  patchCancelBooking
);

export default bookingRouter;
