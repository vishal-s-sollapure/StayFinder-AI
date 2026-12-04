import type { NextFunction, Request, Response } from 'express';
import {
  runAssistantDiscovery,
  type AssistantQueryResult,
} from '../services/assistantService';
import type {
  ConversationTurn,
  ExtractedStayPreferences,
} from '../services/geminiService';
import type { ApiSuccessResponse } from '../types/api';

const STARTER_SUGGESTIONS = [
  'Find a peaceful villa in Coorg for four people under ₹8,000 per night.',
  'Suggest family-friendly stays near Bengaluru.',
  'Find a workspace-friendly apartment for a weekend.',
  'Compare the best matching properties.',
  'Suggest alternatives within ₹6,500 per night.',
];

export function getAssistantSuggestions(_req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    data: STARTER_SUGGESTIONS,
    meta: {
      timestamp: new Date().toISOString(),
      isDemoData: false,
    },
  });
}

export async function postAssistantQuery(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { message, history, previousPreferences } = (req.validatedBody ?? {}) as {
      message: string;
      history?: ConversationTurn[];
      previousPreferences?: Partial<ExtractedStayPreferences>;
    };

    const result = await runAssistantDiscovery({
      message,
      history,
      previousPreferences,
    });

    const payload: ApiSuccessResponse<AssistantQueryResult> = {
      success: true,
      data: result,
      meta: {
        timestamp: new Date().toISOString(),
        isDemoData: true,
        dataSource: result.dataSource,
        total: result.recommendations.length,
      },
    };

    res.status(200).json(payload);
  } catch (err) {
    next(err);
  }
}
