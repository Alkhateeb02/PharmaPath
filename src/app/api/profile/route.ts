import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { authService } from '@/backend/container';
import { ProfileUpdateSchema } from '@/backend/validators/profile.validators';

/**
 * GET /api/profile
 * Get the current user's profile information
 */
export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Unauthorized', 401);
  }

  const user = await authService.getUserById(auth.user.userId);
  if (!user) {
    return errorResponse('User not found', 404);
  }

  // Get pharmacy info if coordinator
  const pharmacy =
    user.accountType === 'coordinator'
      ? await authService.getPharmacyByCoordinatorId(user.id)
      : null;

  return successResponse({ user, pharmacy }, 200, auth.renewedToken);
}

/**
 * PATCH /api/profile
 * Update the current user's profile information
 * Note: Email is immutable
 */
export async function PATCH(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Unauthorized', 401);
  }

  try {
    const body = await req.json();
    const updates = ProfileUpdateSchema.parse(body);

    const updatedUser = await authService.updateProfile(auth.user.userId, updates);

    // Get pharmacy info if coordinator
    const pharmacy =
      auth.user.role === 'coordinator'
        ? await authService.getPharmacyByCoordinatorId(auth.user.userId)
        : null;

    const { passwordHash: _, ...safeUser } = updatedUser;

    return successResponse({ user: safeUser, pharmacy }, 200, auth.renewedToken);
  } catch (err: any) {
    return errorResponse(err.message || 'Failed to update profile', 400);
  }
}