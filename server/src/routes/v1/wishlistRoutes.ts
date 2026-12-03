import { Router } from 'express';
import { z } from 'zod';
import {
  deleteWishlistItem,
  getWishlist,
  getWishlistItemStatus,
  postWishlistItem,
  postWishlistSync,
} from '../../controllers/wishlistController';
import { requireAuth } from '../../middleware/authenticate';
import { validateBody, validateParams } from '../../middleware/validate';

const propertyIdentifierSchema = z.object({
  propertyId: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(
      /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[a-z0-9-]+)$/i,
      'Provide a valid property UUID or slug.'
    ),
});

const addWishlistBodySchema = z
  .object({
    propertyId: z.string().trim().uuid().optional(),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .regex(/^[a-z0-9-]+$/)
      .optional(),
  })
  .strict()
  .refine((data) => Boolean(data.propertyId || data.slug), {
    message: 'Either propertyId or slug is required.',
  });

const syncWishlistBodySchema = z
  .object({
    identifiers: z.array(z.string().trim().min(1).max(120)).max(100),
  })
  .strict();

const wishlistRouter = Router();

wishlistRouter.use(requireAuth);
wishlistRouter.get('/', getWishlist);
wishlistRouter.get(
  '/:propertyId/status',
  validateParams(propertyIdentifierSchema),
  getWishlistItemStatus
);
wishlistRouter.post('/', validateBody(addWishlistBodySchema), postWishlistItem);
wishlistRouter.post(
  '/sync',
  validateBody(syncWishlistBodySchema),
  postWishlistSync
);
wishlistRouter.delete(
  '/:propertyId',
  validateParams(propertyIdentifierSchema),
  deleteWishlistItem
);

export default wishlistRouter;
