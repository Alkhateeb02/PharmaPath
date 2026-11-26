import { NextRequest } from 'next/server';
import { getLogoutCookieOptions, getLogoutRefreshCookieOptions } from '@/backend/security/jwt';
import { successResponse } from '@/backend/apiHelpers';

export async function POST(req: NextRequest) {
  const response = successResponse({ message: 'Logged out successfully' });

  // Delete both 2-hour access token and refresh token cookies
  const access = getLogoutCookieOptions();
  response.cookies.set(access.name, '', access.options);

  const refresh = getLogoutRefreshCookieOptions();
  response.cookies.set(refresh.name, '', refresh.options);

  return response;
}
