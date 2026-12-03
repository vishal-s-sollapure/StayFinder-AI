import { Router } from 'express';
import { z } from 'zod';
import {
  getProperties,
  getPropertyDetail,
} from '../../controllers/propertyController';
import { validateParams, validateQuery } from '../../middleware/validate';

const propertyCategories = [
  'Heritage Haveli',
  'Estate Cottage',
  'Coastal Villa',
  'Boutique Loft',
  'Garden Retreat',
  'Sea-View Studio',
] as const;

const propertySortOptions = [
  'featured',
  'price_asc',
  'price_desc',
  'rating_desc',
] as const;

const propertyQuerySchema = z
  .object({
    destination: z.string().trim().min(1).max(60).optional(),
    guests: z.coerce.number().int().min(1).max(20).optional(),
    category: z.enum(propertyCategories).optional(),
    minPrice: z.coerce.number().int().min(0).max(200000).optional(),
    maxPrice: z.coerce.number().int().min(500).max(200000).optional(),
    minRating: z.coerce.number().min(1).max(5).optional(),
    amenities: z
      .string()
      .trim()
      .max(250)
      .transform((value) =>
        value
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      )
      .optional(),
    slugs: z
      .string()
      .trim()
      .max(600)
      .transform((value) =>
        value
          .split(',')
          .map((item) => item.trim().toLowerCase())
          .filter((item) => /^[a-z0-9-]+$/.test(item))
      )
      .optional(),
    featured: z
      .enum(['true', 'false'])
      .transform((value) => value === 'true')
      .optional(),
    q: z.string().trim().min(1).max(100).optional(),
    sort: z.enum(propertySortOptions).optional(),
  })
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    {
      message: 'minPrice must be less than or equal to maxPrice.',
      path: ['minPrice'],
    }
  );

const propertySlugParamsSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/, 'Property slug must use lowercase letters, numbers, and hyphens only.'),
});

const propertyRouter = Router();

propertyRouter.get('/', validateQuery(propertyQuerySchema), getProperties);
propertyRouter.get(
  '/:slug',
  validateParams(propertySlugParamsSchema),
  getPropertyDetail
);

export default propertyRouter;
