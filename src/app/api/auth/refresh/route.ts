import { NextRequest } from 'next/server';
import {
  verifyRefreshToken,
  signToken,
  getAuthCookieOptions,
  isRefreshTokenRevoked,
  JWTPayload,
} from '@/backend/security/jwt';
import { errorResponse, successResponse } from '@/backend/apiHelpers';

export async function POST(req: NextRequest) {
  const refreshCookie = req.cookies.get('refreshToken');
  if (!refreshCookie || !refreshCookie.value) {
    return errorResponse('No refresh token provided', 401);
  }

  try {
    const payload = verifyRefreshToken(refreshCookie.value);

    // Check if token has been revoked
    if (payload.jti && isRefreshTokenRevoked(payload.jti)) {
      return errorResponse('Token has been revoked. Please log in again.', 401);
    }

    // Issue a brand-new 2-hour access token
    const newClaims: JWTPayload = {
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
    };
    const newToken = signToken(newClaims);

    const response = successResponse({
      message: 'Token renewed successfully',
      user: newClaims,
    });

    const { name, options } = getAuthCookieOptions();
    response.cookies.set(name, newToken, options);

    return response;
  } catch (err: any) {
    return errorResponse('Invalid or expired refresh token. Please log in again.', 401);
  }
}
