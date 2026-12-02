import type { Request, Response } from 'express';
import { getDatabaseStatus, isGeminiConfigured } from '../config/database';
import { env } from '../config/env';
import type { ApiSuccessResponse, HealthPayload } from '../types/api';

export function getHealth(_req: Request, res: Response): void {
  const payload: ApiSuccessResponse<HealthPayload> = {
    success: true,
    data: {
      status: 'ok',
      service: 'stayfinder-ai-api',
      version: '0.1.0',
      environment: env.nodeEnv,
      uptimeSeconds: Math.round(process.uptime()),
      integrations: {
        database: getDatabaseStatus(),
        ai: {
          provider: 'google-gemini',
          configured: isGeminiConfigured(),
          status: 'planned-future-phase',
        },
      },
    },
    meta: {
      timestamp: new Date().toISOString(),
      isDemoData: false,
    },
  };

  res.status(200).json(payload);
}
