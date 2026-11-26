import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, verifyRefreshToken, signToken, getAuthCookieOptions, JWTPayload } from './security/jwt';

export interface AuthenticatedRequest extends NextRequest {
  user?: JWTPayload;
}

/**
 * Extracts and verifies the JWT from the 2-hour 'token' cookie.
 * If expired or missing, attempts to seamlessly renew using the 'refreshToken' cookie.
 */
export function getAuthenticatedUser(req: NextRequest): { user: JWTPayload; renewedToken?: string } | null {
  const tokenCookie = req.cookies.get('token');

  // 1. If valid 2-hour access token exists, return it
  if (tokenCookie && tokenCookie.value) {
    try {
      const user = verifyToken(tokenCookie.value);
      return { user };
    } catch {
      // Access token expired, attempt fallback to refresh token
    }
  }

  // 2. If no valid access token, renew seamlessly via refresh token
  const refreshCookie = req.cookies.get('refreshToken');
  if (refreshCookie && refreshCookie.value) {
    try {
      const refreshPayload = verifyRefreshToken(refreshCookie.value);
      const user: JWTPayload = {
        userId: refreshPayload.userId,
        email: refreshPayload.email,
        role: refreshPayload.role,
      };
      const renewedToken = signToken(user);
      return { user, renewedToken };
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Helper to produce standardized JSON error responses.
 */
export function errorResponse(message: string, status: number = 400, details?: any) {
  return NextResponse.json(
    {
      success: false,
      error: message,
      ...(details ? { details } : {}),
    },
    { status }
  );
}

/**
 * Helper to produce standardized JSON success responses, attaching renewed access token if renewed.
 */
export function successResponse(data: any, status: number = 200, renewedToken?: string) {
  const response = NextResponse.json(
    {
      success: true,
      ...data,
    },
    { status }
  );

  if (renewedToken) {
    const { name, options } = getAuthCookieOptions();
    response.cookies.set(name, renewedToken, options);
  }

  return response;
}
