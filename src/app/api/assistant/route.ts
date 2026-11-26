import { NextRequest } from 'next/server';
import { drugAssistantService } from '@/backend/services/drugAssistant.service';
import { checkRateLimit } from '@/backend/security/rateLimiter';
import { errorResponse, successResponse } from '@/backend/apiHelpers';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
  const rate = checkRateLimit(`assistant:${ip}`, 10); // 10 requests per minute
  if (!rate.allowed) {
    return errorResponse(
      `Rate limit exceeded. Please wait ${rate.resetSeconds}s before asking another question.`,
      429
    );
  }

  try {
    const body = await req.json();
    const result = await drugAssistantService.ask(body);
    return successResponse(result);
  } catch (err: any) {
    return errorResponse(err.message || 'Assistant request failed', 400, err.errors);
  }
}
