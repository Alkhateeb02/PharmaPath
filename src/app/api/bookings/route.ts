import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { applicationService } from '@/backend/container';

export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Authentication required', 401);
  }

  if (auth.user.role !== 'student') {
    return errorResponse('Forbidden: Only students have personal bookings', 403);
  }

  const bookings = applicationService.listByStudent(auth.user.userId);
  return successResponse({ bookings }, 200, auth.renewedToken);
}

export async function POST(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Authentication required', 401);
  }

  if (auth.user.role !== 'student') {
    return errorResponse('Forbidden: Only students can apply for opportunities', 403);
  }

  try {
    const body = await req.json();
    const application = applicationService.apply(auth.user.userId, body);
    return successResponse({ application }, 201, auth.renewedToken);
  } catch (err: any) {
    return errorResponse(err.message || 'Application failed', 400, err.errors);
  }
}
