import { Router } from 'express';
import { z } from 'zod';
import { getProperties } from '../../controllers/propertyController';
import { validateQuery } from '../../middleware/validate';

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

const propertyQuerySchema = z.object({
  destination: z.string().trim().min(1).max(60).optional(),
  guests: z.coerce.number().int().min(1).max(20).optional(),
  category: z.enum(propertyCategories).optional(),
  maxPrice: z.coerce.number().int().min(500).max(200000).optional(),
  featured: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
  q: z.string().trim().min(1).max(100).optional(),
  sort: z.enum(propertySortOptions).optional(),
});

const propertyRouter = Router();

propertyRouter.get('/', validateQuery(propertyQuerySchema), getProperties);

export default propertyRouter;
