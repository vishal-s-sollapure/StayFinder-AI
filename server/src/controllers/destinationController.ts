import type { Request, Response } from 'express';
import {
  listDestinations,
  type DestinationWithCount,
} from '../services/destinationService';
import type { ApiSuccessResponse } from '../types/api';

export function getDestinations(_req: Request, res: Response): void {
  const destinations = listDestinations();

  const payload: ApiSuccessResponse<DestinationWithCount[]> = {
    success: true,
    data: destinations,
    meta: {
      timestamp: new Date().toISOString(),
      isDemoData: true,
      total: destinations.length,
    },
  };

  res.status(200).json(payload);
}
