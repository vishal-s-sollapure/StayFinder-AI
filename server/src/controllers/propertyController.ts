import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../middleware/errorHandler';
import {
  getPropertyBySlug,
  listProperties,
} from '../services/propertyService';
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
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
        minRating: filters.minRating,
        amenities: filters.amenities?.join(','),
        featured: filters.featured,
        q: filters.q,
        sort: filters.sort ?? 'featured',
      },
    },
  };

  res.status(200).json(payload);
}

export function getPropertyDetail(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { slug } = (req.validatedParams ?? {}) as { slug: string };
  const property = getPropertyBySlug(slug);

  if (!property) {
    next(
      new AppError(
        404,
        'PROPERTY_NOT_FOUND',
        `No demonstration property found for slug "${slug}".`
      )
    );
    return;
  }

  const payload: ApiSuccessResponse<Property> = {
    success: true,
    data: property,
    meta: {
      timestamp: new Date().toISOString(),
      isDemoData: true,
    },
  };

  res.status(200).json(payload);
}
