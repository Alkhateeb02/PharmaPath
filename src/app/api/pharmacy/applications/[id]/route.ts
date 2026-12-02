import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { applicationService } from '@/backend/container';
import { checkRateLimit } from '@/backend/security/rateLimiter';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  // Rate limiting: 50 decisions/hour per coordinator to prevent abuse
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Authentication required', 401);
  }

  const rateLimit = checkRateLimit(`pharmacy:decide:${auth.user.userId}`, 50, 60 * 60 * 1000); // 1 hour
  if (!rateLimit.allowed) {
    return errorResponse('Rate limit exceeded. You can only make 50 decisions per hour.', 429);
  }

  if (auth.user.role !== 'coordinator') {
    return errorResponse('Forbidden: Only coordinators can decide on applications', 403);
  }

  const { id } = await params;
  try {
    const body = await req.json();
    const decided = await applicationService.decide(id, auth.user.userId, body);
    return successResponse({ application: decided }, 200, auth.renewedToken);
  } catch (err: any) {
    return errorResponse(err.message || 'Decision failed', 400, err.errors);
  }
}
