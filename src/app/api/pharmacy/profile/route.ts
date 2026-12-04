import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { pharmacyService } from '@/backend/container';

export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Authentication required', 401);
  }

  if (auth.user.role !== 'coordinator') {
    return errorResponse('Forbidden: Coordinator access required', 403);
  }

  const profile = await pharmacyService.getByCoordinatorId(auth.user.userId);
  return successResponse({ pharmacy: profile }, 200, auth.renewedToken);
}

export async function PATCH(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Authentication required', 401);
  }

  if (auth.user.role !== 'coordinator') {
    return errorResponse('Forbidden: Coordinator access required', 403);
  }

  try {
    const body = await req.json();
    const updated = await pharmacyService.updateProfile(auth.user.userId, body);
    return successResponse({ pharmacy: updated }, 200, auth.renewedToken);
  } catch (err: any) {
    return errorResponse(err.message || 'Profile update failed', 400, err.errors);
  }
}
