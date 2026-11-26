import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { applicationService } from '@/backend/container';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Authentication required', 401);
  }

  if (auth.user.role !== 'coordinator') {
    return errorResponse('Forbidden: Only coordinators can decide on applications', 403);
  }

  const { id } = await params;
  try {
    const body = await req.json();
    const decided = applicationService.decide(id, auth.user.userId, body);
    return successResponse({ application: decided }, 200, auth.renewedToken);
  } catch (err: any) {
    return errorResponse(err.message || 'Decision failed', 400, err.errors);
  }
}
