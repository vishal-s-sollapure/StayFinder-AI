import type {
  AssistantConversationTurn,
  AssistantQueryResult,
  ExtractedStayPreferences,
} from '../types/assistant';
import type { ApiSuccessResponse } from '../types/stay';
import { apiGet, apiRequest } from './apiClient';

export const DEFAULT_ASSISTANT_PROMPTS = [
  'A peaceful villa in Coorg for four guests under ₹8,000 per night.',
  'A heritage homestay in Jaipur with a courtyard.',
  'A work-friendly apartment in Bengaluru with reliable Wi-Fi.',
  'Compare the best matching properties.',
  'Suggest alternatives within ₹6,500 per night.',
];

export async function fetchAssistantSuggestions(): Promise<string[]> {
  try {
    const res = await apiGet<ApiSuccessResponse<string[]>>(
      '/assistant/suggestions'
    );
    return res.data.length > 0 ? res.data : DEFAULT_ASSISTANT_PROMPTS;
  } catch {
    return DEFAULT_ASSISTANT_PROMPTS;
  }
}

export async function queryStayAssistant(params: {
  message: string;
  history: AssistantConversationTurn[];
  previousPreferences?: Partial<ExtractedStayPreferences>;
}): Promise<AssistantQueryResult> {
  const response = await apiRequest<ApiSuccessResponse<AssistantQueryResult>>(
    '/assistant/query',
    {
      method: 'POST',
      body: {
        message: params.message,
        history: params.history.slice(-8),
        ...(params.previousPreferences
          ? { previousPreferences: params.previousPreferences }
          : {}),
      },
      timeoutMs: 35000,
    }
  );
  return response.data;
}
