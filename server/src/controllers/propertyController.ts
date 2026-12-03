import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../middleware/errorHandler';
import {
  getPropertyBySlug,
  listProperties,
} from '../services/propertyService';
import type {
  ApiSuccessResponse,
  Property,
  PropertyDetail,
  PropertyQueryFilters,
} from '../types/api';

export async function getProperties(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const filters = (req.validatedQuery ?? {}) as PropertyQueryFilters;
    const { properties, source } = await listProperties(filters);

    const payload: ApiSuccessResponse<Property[]> = {
      success: true,
      data: properties,
      meta: {
        timestamp: new Date().toISOString(),
        isDemoData: true,
        dataSource: source,
        total: properties.length,
        filters: {
          destination: filters.destination,
          guests: filters.guests,
          category: filters.category,
          minPrice: filters.minPrice,
          maxPrice: filters.maxPrice,
          minRating: filters.minRating,
          amenities: filters.amenities?.join(','),
          slugs: filters.slugs?.join(','),
          featured: filters.featured,
          q: filters.q,
          sort: filters.sort ?? 'featured',
        },
      },
    };

    res.status(200).json(payload);
  } catch (err) {
    next(err);
  }
}

export async function getPropertyDetail(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { slug } = (req.validatedParams ?? {}) as { slug: string };
    const { property, source } = await getPropertyBySlug(slug);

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

    const payload: ApiSuccessResponse<PropertyDetail> = {
      success: true,
      data: property,
      meta: {
        timestamp: new Date().toISOString(),
        isDemoData: true,
        dataSource: source,
      },
    };

    res.status(200).json(payload);
  } catch (err) {
    next(err);
  }
}
