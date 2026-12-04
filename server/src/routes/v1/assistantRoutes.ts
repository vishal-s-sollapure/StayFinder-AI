import express, { Router } from 'express';
import { z } from 'zod';
import {
  getAssistantSuggestions,
  postAssistantQuery,
} from '../../controllers/assistantController';
import {
  extractedPreferencesSchema,
} from '../../services/geminiService';
import { createRateLimiter } from '../../middleware/rateLimit';
import { validateBody } from '../../middleware/validate';

const assistantQuerySchema = z
  .object({
    message: z
      .string()
      .trim()
      .min(2, 'Please enter at least 2 characters describing what you are looking for.')
      .max(500, 'Message must be 500 characters or fewer.'),
    history: z
      .array(
        z.object({
          role: z.enum(['user', 'assistant']),
          content: z.string().trim().min(1).max(600),
        })
      )
      .max(8, 'Conversation history is limited to the last 8 turns.')
      .optional(),
    previousPreferences: extractedPreferencesSchema.partial().optional(),
  })
  .strict();

const assistantRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 20,
});

const assistantRouter = Router();

assistantRouter.use(express.json({ limit: '64kb' }));
assistantRouter.get('/suggestions', getAssistantSuggestions);
assistantRouter.post(
  '/query',
  assistantRateLimiter,
  validateBody(assistantQuerySchema),
  postAssistantQuery
);

export default assistantRouter;
