import { z } from 'zod';

export const AssistantMessageSchema = z.object({
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string().trim().min(1),
  timestamp: z.string().or(z.date()).optional(),
});

export const AssistantQuerySchema = z
  .object({
    prompt: z.string().trim().min(2, 'Prompt must be at least 2 characters').max(1000),
    language: z.enum(['ar', 'en']).default('ar'),
    history: z.array(AssistantMessageSchema).max(20).optional(),
  })
  .strict();

export type AssistantQueryInput = z.infer<typeof AssistantQuerySchema>;
