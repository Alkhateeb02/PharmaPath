import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { applicationService } from '@/backend/container';

export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Authentication required', 401);
  }

  if (auth.user.role !== 'coordinator') {
    return errorResponse('Forbidden: Only coordinators can access their applications', 403);
  }

  try {
    const statusFilter = req.nextUrl.searchParams.get('status') || undefined;

    const filter = statusFilter ? { status: statusFilter as 'pending' | 'accepted' | 'rejected' | 'withdrawn' | 'canceled' } : undefined;

    const applications = await applicationService.listByCoordinator(auth.user.userId, filter);
    return successResponse({ applications }, 200, auth.renewedToken);
  } catch (err: any) {
    return errorResponse(err.message || 'Failed to fetch applications', 500);
  }
}