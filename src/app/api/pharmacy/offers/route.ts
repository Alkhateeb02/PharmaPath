import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { opportunityService } from '@/backend/container';

export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Authentication required', 401);
  }

  if (auth.user.role !== 'coordinator') {
    return errorResponse('Forbidden: Only coordinators can access their offers', 403);
  }

  try {
    const offers = await opportunityService.listByCoordinator(auth.user.userId);
    return successResponse({ offers }, 200, auth.renewedToken);
  } catch (err: any) {
    return errorResponse(err.message || 'Failed to fetch offers', 500);
  }
}