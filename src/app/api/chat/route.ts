import { NextRequest } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';

const ChatGatewaySchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, 'Message cannot be empty')
    .max(500, 'Message cannot exceed 500 characters'),
  reference_context: z.string().trim().max(500).optional(),
});

const AI_SERVICE_BASE = (process.env.AI_SERVICE_URL || 'http://pharmapath-ai:8000').replace(/\/+$/, '');
const GATEWAY_TIMEOUT_MS = 30_000;

export async function POST(req: NextRequest) {
  let parsed: z.infer<typeof ChatGatewaySchema>;
  try {
    const body = await req.json();
    parsed = ChatGatewaySchema.parse(body);
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      const msg = err.issues.map((i) => i.message).join(', ');
      return errorResponse(msg || 'Invalid chat request', 400);
    }
    return errorResponse('Invalid JSON payload', 400);
  }

  const auth = getAuthenticatedUser(req);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (auth?.user?.userId) {
    headers['x-user-id'] = auth.user.userId;
  }

  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) {
    headers['x-forwarded-for'] = forwardedFor;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GATEWAY_TIMEOUT_MS);

  try {
    const aiRes = await fetch(`${AI_SERVICE_BASE}/api/chat`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        message: parsed.message,
        reference_context: parsed.reference_context,
      }),
      signal: controller.signal,
    });

    const data = await aiRes.json().catch(() => ({}));

    if (aiRes.status === 429) {
      return errorResponse(
        data.detail ||
          "You've reached the message limit. Please wait a moment before trying again. | وصلت للحد المسموح من الرسائل، يرجى الانتظار قليلاً قبل المحاولة مرة أخرى.",
        429
      );
    }

    if (!aiRes.ok) {
      return errorResponse(
        data.detail || 'AI service returned an error',
        aiRes.status >= 400 && aiRes.status < 600 ? aiRes.status : 502
      );
    }

    return successResponse(
      {
        reply: data.reply || '',
        model: data.model || '',
      },
      200,
      auth?.renewedToken
    );
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      return errorResponse('AI service timed out. Please try again.', 504);
    }
    return errorResponse('Unable to reach the AI service right now.', 502);
  } finally {
    clearTimeout(timeout);
  }
}
