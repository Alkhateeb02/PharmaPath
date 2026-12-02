import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { authService } from '@/backend/container';

export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    return errorResponse('Unauthorized', 401);
  }

  const user = await authService.getUserById(auth.user.userId);
  if (!user) {
    return errorResponse('User not found', 404);
  }

  const { passwordHash: _, ...safeUser } = user;
  const pharmacy =
    user.accountType === 'coordinator'
      ? await authService.getPharmacyByCoordinatorId(user.id)
      : null;

  return successResponse({ user: safeUser, pharmacy }, 200, auth.renewedToken);
}
