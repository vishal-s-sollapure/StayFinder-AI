import type {
  AssistantConversationTurn,
  AssistantQueryResult,
} from '../types/assistant';
import type { ApiSuccessResponse } from '../types/stay';
import { apiGet, apiRequest } from './apiClient';

export const DEFAULT_ASSISTANT_PROMPTS = [
  'Find a peaceful villa in Coorg for four people under ₹8,000 per night.',
  'Suggest family-friendly stays near Bengaluru.',
  'Find a workspace-friendly apartment for a weekend.',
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
}): Promise<AssistantQueryResult> {
  const response = await apiRequest<ApiSuccessResponse<AssistantQueryResult>>(
    '/assistant/query',
    {
      method: 'POST',
      body: {
        message: params.message,
        history: params.history.slice(-8),
      },
      timeoutMs: 20000,
    }
  );
  return response.data;
}
