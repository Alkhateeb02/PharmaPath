import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { applicationService } from '@/backend/container';
import { checkRateLimit } from '@/backend/security/rateLimiter';

export async function GET(req: NextRequest) {
  // Rate limiting: 30 requests/min per user
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Authentication required', 401);
  }

  const rateLimit = checkRateLimit(`bookings:get:${auth.user.userId}`, 30);
  if (!rateLimit.allowed) {
    return errorResponse('Rate limit exceeded. Please try again later.', 429);
  }

  if (auth.user.role !== 'student') {
    return errorResponse('Forbidden: Only students have personal bookings', 403);
  }

  const bookings = await applicationService.listByStudent(auth.user.userId);
  return successResponse({ bookings }, 200, auth.renewedToken);
}

export async function POST(req: NextRequest) {
  // Rate limiting: 10 applications/hour per user to prevent spam
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Authentication required', 401);
  }

  const rateLimit = checkRateLimit(`bookings:apply:${auth.user.userId}`, 10, 60 * 60 * 1000); // 1 hour
  if (!rateLimit.allowed) {
    return errorResponse('Rate limit exceeded. You can only apply to 10 opportunities per hour.', 429);
  }

  if (auth.user.role !== 'student') {
    return errorResponse('Forbidden: Only students can apply for opportunities', 403);
  }

  try {
    const body = await req.json();
    const application = await applicationService.apply(auth.user.userId, body);
    return successResponse({ application }, 201, auth.renewedToken);
  } catch (err: any) {
    return errorResponse(err.message || 'Application failed', 400, err.errors);
  }
}
