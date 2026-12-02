import type { Request, Response } from 'express';
import { listProperties } from '../services/propertyService';
import type {
  ApiSuccessResponse,
  Property,
  PropertyQueryFilters,
} from '../types/api';

export function getProperties(req: Request, res: Response): void {
  const filters = (req.validatedQuery ?? {}) as PropertyQueryFilters;
  const properties = listProperties(filters);

  const payload: ApiSuccessResponse<Property[]> = {
    success: true,
    data: properties,
    meta: {
      timestamp: new Date().toISOString(),
      isDemoData: true,
      total: properties.length,
      filters: {
        destination: filters.destination,
        guests: filters.guests,
        category: filters.category,
        maxPrice: filters.maxPrice,
        featured: filters.featured,
        q: filters.q,
        sort: filters.sort ?? 'featured',
      },
    },
  };

  res.status(200).json(payload);
}
