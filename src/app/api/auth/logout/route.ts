import { NextRequest } from 'next/server';
import { getLogoutCookieOptions, getLogoutRefreshCookieOptions, verifyRefreshToken, revokeRefreshToken } from '@/backend/security/jwt';
import { successResponse } from '@/backend/apiHelpers';

export async function POST(req: NextRequest) {
  const response = successResponse({ message: 'Logged out successfully' });

  // Revoke the refresh token if we have one
  const refreshToken = req.cookies.get('refreshToken')?.value;
  if (refreshToken) {
    try {
      const payload = verifyRefreshToken(refreshToken);
      if (payload.jti) {
        revokeRefreshToken(payload.jti);
      }
    } catch {
      // Token already expired or invalid
    }
  }

  // Delete both 2-hour access token and refresh token cookies
  const access = getLogoutCookieOptions();
  response.cookies.set(access.name, '', access.options);

  const refresh = getLogoutRefreshCookieOptions();
  response.cookies.set(refresh.name, '', refresh.options);

  return response;
}
