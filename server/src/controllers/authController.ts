import type { User } from '@supabase/supabase-js';
import type { NextFunction, Request, Response } from 'express';
import {
  createSupabaseAuthClient,
  createSupabaseUserClient,
  getSupabaseAdminClient,
} from '../config/database';
import { env } from '../config/env';
import { extractBearerToken } from '../middleware/authenticate';
import { AppError } from '../middleware/errorHandler';
import {
  getOrEnsureOwnProfile,
  updateOwnProfile,
  type UserProfile,
} from '../services/profileService';
import type { ApiSuccessResponse } from '../types/api';

interface AuthSessionDto {
  accessToken: string;
  refreshToken: string;
  expiresAt: number | null;
  expiresIn: number;
}

interface AuthUserDto {
  id: string;
  email: string | null;
  fullName: string;
  emailConfirmedAt: string | null;
  createdAt: string;
}

interface AuthResponseData {
  user: AuthUserDto;
  profile: UserProfile | null;
  session: AuthSessionDto | null;
  requiresEmailVerification: boolean;
  message?: string;
}

function mapAuthUser(user: User): AuthUserDto {
  const fullName =
    typeof user.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name
      : '';

  return {
    id: user.id,
    email: user.email ?? null,
    fullName,
    emailConfirmedAt: user.email_confirmed_at ?? null,
    createdAt: user.created_at,
  };
}

function mapAuthSession(session: {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  expires_in: number;
}): AuthSessionDto {
  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresAt: session.expires_at ?? null,
    expiresIn: session.expires_in,
  };
}

export async function registerUser(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, password, fullName, preferredCity } = (req.validatedBody ??
      {}) as {
      email: string;
      password: string;
      fullName: string;
      preferredCity?: string;
    };

    const authClient = createSupabaseAuthClient();
    if (!authClient) {
      throw new AppError(
        503,
        'AUTH_SERVICE_UNAVAILABLE',
        'Authentication service is not configured.'
      );
    }

    const { data, error } = await authClient.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          ...(preferredCity ? { preferred_city: preferredCity } : {}),
        },
      },
    });

    let registeredUser = data.user;
    let registeredSession = data.session;

    if (error) {
      const msg = error.message.toLowerCase();
      if (
        error.code === 'user_already_exists' ||
        msg.includes('already registered') ||
        msg.includes('already exists')
      ) {
        throw new AppError(
          409,
          'EMAIL_ALREADY_REGISTERED',
          'An account with this email already exists. Please sign in instead.'
        );
      }

      const isEmailRateLimited =
        error.status === 429 ||
        error.code === 'over_email_send_rate_limit' ||
        msg.includes('rate limit');

      if (isEmailRateLimited) {
        const adminClient = !env.isProduction ? getSupabaseAdminClient() : null;
        if (adminClient) {
          console.warn(
            '[StayFinder Auth] Supabase built-in email rate limit reached in development; provisioning confirmed dev user via admin client.'
          );
          const { data: created, error: adminErr } =
            await adminClient.auth.admin.createUser({
              email,
              password,
              email_confirm: true,
              user_metadata: {
                full_name: fullName,
                ...(preferredCity ? { preferred_city: preferredCity } : {}),
              },
            });

          if (adminErr) {
            const adminMsg = adminErr.message.toLowerCase();
            if (
              adminErr.code === 'email_exists' ||
              adminMsg.includes('already registered') ||
              adminMsg.includes('already exists')
            ) {
              throw new AppError(
                409,
                'EMAIL_ALREADY_REGISTERED',
                'An account with this email already exists. Please sign in instead.'
              );
            }
            throw new AppError(400, 'AUTH_REGISTRATION_FAILED', adminErr.message);
          }

          if (!created.user) {
            throw new AppError(
              500,
              'AUTH_REGISTRATION_FAILED',
              'Unable to create account right now.'
            );
          }

          const { data: signedIn, error: signInErr } =
            await authClient.auth.signInWithPassword({ email, password });

          if (signInErr || !signedIn.user || !signedIn.session) {
            registeredUser = created.user;
            registeredSession = null;
          } else {
            registeredUser = signedIn.user;
            registeredSession = signedIn.session;
          }
        } else {
          throw new AppError(
            429,
            'AUTH_RATE_LIMITED',
            'Too many verification emails were requested recently. Please wait a few minutes and try again.'
          );
        }
      } else {
        if (msg.includes('password')) {
          throw new AppError(400, 'WEAK_PASSWORD', error.message);
        }
        throw new AppError(400, 'AUTH_REGISTRATION_FAILED', error.message);
      }
    }

    if (!registeredUser) {
      throw new AppError(
        500,
        'AUTH_REGISTRATION_FAILED',
        'Unable to create account right now.'
      );
    }

    // Supabase returns empty identities array when email already exists and autoconfirm is off
    if (
      Array.isArray(registeredUser.identities) &&
      registeredUser.identities.length === 0
    ) {
      throw new AppError(
        409,
        'EMAIL_ALREADY_REGISTERED',
        'An account with this email already exists. Please sign in instead.'
      );
    }

    let profile: UserProfile | null = null;
    if (registeredSession) {
      const userClient = createSupabaseUserClient(
        registeredSession.access_token
      );
      if (userClient) {
        profile = await getOrEnsureOwnProfile(userClient, registeredUser, {
          fullName,
          preferredCity,
        });
        if (preferredCity && !profile.preferredCity) {
          profile = await updateOwnProfile(userClient, registeredUser, {
            preferredCity,
          });
        }
      }
    }

    const requiresEmailVerification = !registeredSession;
    const payload: ApiSuccessResponse<AuthResponseData> = {
      success: true,
      data: {
        user: mapAuthUser(registeredUser),
        profile,
        session: registeredSession ? mapAuthSession(registeredSession) : null,
        requiresEmailVerification,
        ...(requiresEmailVerification
          ? {
              message:
                'Account created. Please check your inbox to verify your email address before signing in.',
            }
          : {}),
      },
      meta: {
        timestamp: new Date().toISOString(),
        isDemoData: false,
      },
    };

    res.status(201).json(payload);
  } catch (err) {
    next(err);
  }
}

export async function loginUser(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, password } = (req.validatedBody ?? {}) as {
      email: string;
      password: string;
    };

    const authClient = createSupabaseAuthClient();
    if (!authClient) {
      throw new AppError(
        503,
        'AUTH_SERVICE_UNAVAILABLE',
        'Authentication service is not configured.'
      );
    }

    const { data, error } = await authClient.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user || !data.session) {
      const msg = (error?.message ?? '').toLowerCase();
      if (msg.includes('email not confirmed')) {
        throw new AppError(
          403,
          'EMAIL_NOT_CONFIRMED',
          'Please verify your email address before signing in.'
        );
      }
      throw new AppError(
        401,
        'INVALID_CREDENTIALS',
        'Invalid email or password.'
      );
    }

    const userClient = createSupabaseUserClient(data.session.access_token);
    let profile: UserProfile | null = null;
    if (userClient) {
      const metaCity =
        typeof data.user.user_metadata?.preferred_city === 'string'
          ? data.user.user_metadata.preferred_city
          : undefined;
      profile = await getOrEnsureOwnProfile(userClient, data.user, {
        preferredCity: metaCity,
      });
      if (metaCity && !profile.preferredCity) {
        profile = await updateOwnProfile(userClient, data.user, {
          preferredCity: metaCity,
        });
      }
    }

    const payload: ApiSuccessResponse<AuthResponseData> = {
      success: true,
      data: {
        user: mapAuthUser(data.user),
        profile,
        session: mapAuthSession(data.session),
        requiresEmailVerification: false,
      },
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

export async function refreshAuthSession(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { refreshToken } = (req.validatedBody ?? {}) as {
      refreshToken: string;
    };

    const authClient = createSupabaseAuthClient();
    if (!authClient) {
      throw new AppError(
        503,
        'AUTH_SERVICE_UNAVAILABLE',
        'Authentication service is not configured.'
      );
    }

    const { data, error } = await authClient.auth.refreshSession({
      refresh_token: refreshToken,
    });

    if (error || !data.user || !data.session) {
      throw new AppError(
        401,
        'INVALID_REFRESH_TOKEN',
        'Your session has expired. Please sign in again.'
      );
    }

    const userClient = createSupabaseUserClient(data.session.access_token);
    const profile = userClient
      ? await getOrEnsureOwnProfile(userClient, data.user)
      : null;

    const payload: ApiSuccessResponse<AuthResponseData> = {
      success: true,
      data: {
        user: mapAuthUser(data.user),
        profile,
        session: mapAuthSession(data.session),
        requiresEmailVerification: false,
      },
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

export async function logoutUser(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractBearerToken(req.headers.authorization);
    const adminClient = getSupabaseAdminClient();

    if (token && adminClient) {
      try {
        await adminClient.auth.admin.signOut(token, 'local');
      } catch {
        // Non-fatal if session already expired or revoked
      }
    }

    res.status(200).json({
      success: true,
      data: { loggedOut: true },
      meta: {
        timestamp: new Date().toISOString(),
        isDemoData: false,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getCurrentSession(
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
        'AUTH_SERVICE_UNAVAILABLE',
        'Authentication service is unavailable.'
      );
    }

    const profile = await getOrEnsureOwnProfile(userClient, req.auth.user);

    const payload: ApiSuccessResponse<{
      user: AuthUserDto;
      profile: UserProfile;
    }> = {
      success: true,
      data: {
        user: mapAuthUser(req.auth.user),
        profile,
      },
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
