import type { NextFunction, Request, Response } from 'express';
import { createSupabaseUserClient } from '../config/database';
import { AppError } from '../middleware/errorHandler';
import {
  addToOwnWishlist,
  checkOwnWishlistItem,
  listOwnWishlist,
  removeFromOwnWishlist,
  syncGuestWishlist,
  type WishlistItemDto,
  type WishlistSyncResult,
} from '../services/wishlistService';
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
      'Wishlist service is currently unavailable.'
    );
  }
  return { client, userId: req.auth.user.id };
}

export async function getWishlist(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { client, userId } = requireUserClient(req);
    const items = await listOwnWishlist(client, userId);

    const payload: ApiSuccessResponse<WishlistItemDto[]> = {
      success: true,
      data: items,
      meta: {
        timestamp: new Date().toISOString(),
        isDemoData: true,
        total: items.length,
      },
    };

    res.status(200).json(payload);
  } catch (err) {
    next(err);
  }
}

export async function getWishlistItemStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { client, userId } = requireUserClient(req);
    const { propertyId } = (req.validatedParams ?? {}) as {
      propertyId: string;
    };
    const status = await checkOwnWishlistItem(client, userId, propertyId);

    res.status(200).json({
      success: true,
      data: status,
      meta: {
        timestamp: new Date().toISOString(),
        isDemoData: true,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function postWishlistItem(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { client, userId } = requireUserClient(req);
    const body = (req.validatedBody ?? {}) as {
      propertyId?: string;
      slug?: string;
    };
    const created = await addToOwnWishlist(client, userId, body);

    const payload: ApiSuccessResponse<WishlistItemDto> = {
      success: true,
      data: created,
      meta: {
        timestamp: new Date().toISOString(),
        isDemoData: true,
      },
    };

    res.status(201).json(payload);
  } catch (err) {
    next(err);
  }
}

export async function deleteWishlistItem(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { client, userId } = requireUserClient(req);
    const { propertyId } = (req.validatedParams ?? {}) as {
      propertyId: string;
    };
    const result = await removeFromOwnWishlist(client, userId, propertyId);

    res.status(200).json({
      success: true,
      data: result,
      meta: {
        timestamp: new Date().toISOString(),
        isDemoData: true,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function postWishlistSync(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { client, userId } = requireUserClient(req);
    const { identifiers } = (req.validatedBody ?? {}) as {
      identifiers: string[];
    };
    const result = await syncGuestWishlist(client, userId, identifiers);

    const payload: ApiSuccessResponse<WishlistSyncResult> = {
      success: true,
      data: result,
      meta: {
        timestamp: new Date().toISOString(),
        isDemoData: true,
        total: result.items.length,
      },
    };

    res.status(200).json(payload);
  } catch (err) {
    next(err);
  }
}
