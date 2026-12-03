import type { User } from '@supabase/supabase-js';
import type { NextFunction, Request, Response } from 'express';
import { getSupabasePublicClient } from '../config/database';
import { AppError } from './errorHandler';

export interface AuthenticatedRequestContext {
  user: User;
  accessToken: string;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthenticatedRequestContext;
    }
  }
}

export function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader) return null;
  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
    return null;
  }
  const token = parts[1].trim();
  if (!token || token.split('.').length !== 3) {
    return null;
  }
  return token;
}

/**
 * Verifies the incoming Bearer JWT against Supabase Auth (getUser) on every
 * protected request. Never trusts client-supplied user IDs.
 */
export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    next(
      new AppError(
        401,
        'UNAUTHORIZED',
        'Authentication required. Provide a valid Bearer access token.'
      )
    );
    return;
  }

  const supabase = getSupabasePublicClient();
  if (!supabase) {
    next(
      new AppError(
        503,
        'AUTH_SERVICE_UNAVAILABLE',
        'Authentication service is currently unavailable.'
      )
    );
    return;
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) {
      next(
        new AppError(
          401,
          'INVALID_TOKEN',
          'Your session is invalid or has expired. Please sign in again.'
        )
      );
      return;
    }

    req.auth = {
      user: data.user,
      accessToken: token,
    };
    next();
  } catch {
    next(
      new AppError(
        503,
        'AUTH_SERVICE_UNAVAILABLE',
        'Unable to verify authentication session right now.'
      )
    );
  }
}
