import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env';
import type { ApiErrorDetail, ApiErrorResponse } from '../types/api';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: ApiErrorDetail[];

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: ApiErrorDetail[]
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export function notFoundHandler(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  next(
    new AppError(
      404,
      'ROUTE_NOT_FOUND',
      `No endpoint matches ${req.method} ${req.originalUrl}`
    )
  );
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const timestamp = new Date().toISOString();

  if (err instanceof AppError) {
    const body: ApiErrorResponse = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
      meta: { timestamp },
    };
    res.status(err.statusCode).json(body);
    return;
  }

  if (err instanceof ZodError) {
    const details: ApiErrorDetail[] = err.issues.map((issue) => ({
      field: issue.path.join('.') || undefined,
      message: issue.message,
    }));
    const body: ApiErrorResponse = {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'One or more request parameters are invalid.',
        details,
      },
      meta: { timestamp },
    };
    res.status(400).json(body);
    return;
  }

  if (
    err instanceof Error &&
    err.message.startsWith('CORS policy blocked origin:')
  ) {
    const body: ApiErrorResponse = {
      success: false,
      error: {
        code: 'CORS_FORBIDDEN',
        message: 'Origin is not permitted by CORS configuration.',
      },
      meta: { timestamp },
    };
    res.status(403).json(body);
    return;
  }

  if (!env.isProduction) {
    console.error('[StayFinder API Error]', err);
  } else {
    console.error(
      '[StayFinder API Error]',
      err instanceof Error ? err.message : 'Unknown error'
    );
  }

  const body: ApiErrorResponse = {
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected server error occurred.',
    },
    meta: { timestamp },
  };
  res.status(500).json(body);
}
