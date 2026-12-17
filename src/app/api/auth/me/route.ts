import { NextRequest } from 'next/server';
import { getAuthenticatedUser, errorResponse, successResponse } from '@/backend/apiHelpers';
import { authService } from '@/backend/container';
import { getLogoutCookieOptions, getLogoutRefreshCookieOptions } from '@/backend/security/jwt';

export async function GET(req: NextRequest) {
  const auth = getAuthenticatedUser(req);
  if (!auth) {
    const res = errorResponse('Unauthorized', 401);
    const access = getLogoutCookieOptions(req);
    const refresh = getLogoutRefreshCookieOptions(req);
    res.cookies.set(access.name, '', access.options);
    res.cookies.set(refresh.name, '', refresh.options);
    return res;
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
