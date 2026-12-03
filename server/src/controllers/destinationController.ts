import type { NextFunction, Request, Response } from 'express';
import {
  listDestinations,
  type DestinationWithCount,
} from '../services/destinationService';
import type { ApiSuccessResponse } from '../types/api';

export async function getDestinations(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { destinations, source } = await listDestinations();

    const payload: ApiSuccessResponse<DestinationWithCount[]> = {
      success: true,
      data: destinations,
      meta: {
        timestamp: new Date().toISOString(),
        isDemoData: true,
        dataSource: source,
        total: destinations.length,
      },
    };

    res.status(200).json(payload);
  } catch (err) {
    next(err);
  }
}
