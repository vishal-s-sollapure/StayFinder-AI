import type { NextFunction, Request, Response } from 'express';
import { createSupabaseUserClient } from '../config/database';
import { AppError } from '../middleware/errorHandler';
import {
  getOrEnsureOwnProfile,
  updateOwnProfile,
  type ProfileUpdateInput,
  type UserProfile,
} from '../services/profileService';
import type { ApiSuccessResponse } from '../types/api';

export async function getOwnProfile(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required.');
    }

    const userClient = createSupabaseUserClient(req.auth.accessToken);
    if (!userClient) {
      throw new AppError(
        503,
        'DATABASE_UNAVAILABLE',
        'Profile service is currently unavailable.'
      );
    }

    const profile = await getOrEnsureOwnProfile(userClient, req.auth.user);

    const payload: ApiSuccessResponse<UserProfile> = {
      success: true,
      data: profile,
      meta: {
        timestamp: new Date().toISOString(),
        isDemoData: false,
      },
    };

    res.status(200).json(payload);
  } catch (err) {
    next(err);
  }
}

export async function patchOwnProfile(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.auth) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required.');
    }

    const userClient = createSupabaseUserClient(req.auth.accessToken);
    if (!userClient) {
      throw new AppError(
        503,
        'DATABASE_UNAVAILABLE',
        'Profile service is currently unavailable.'
      );
    }

    const updates = (req.validatedBody ?? {}) as ProfileUpdateInput;
    const profile = await updateOwnProfile(userClient, req.auth.user, updates);

    const payload: ApiSuccessResponse<UserProfile> = {
      success: true,
      data: profile,
      meta: {
        timestamp: new Date().toISOString(),
        isDemoData: false,
      },
    };

    res.status(200).json(payload);
  } catch (err) {
    next(err);
  }
}
