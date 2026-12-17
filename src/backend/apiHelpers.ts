import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, getAuthCookieOptions, JWTPayload } from './security/jwt';

export interface AuthenticatedRequest extends NextRequest {
  user?: JWTPayload;
}

/**
 * Extracts and verifies the JWT from the 20-minute 'token' HttpOnly cookie.
 */
export function getAuthenticatedUser(req: NextRequest): { user: JWTPayload; renewedToken?: string } | null {
  const tokenCookie = req.cookies.get('token');

  if (tokenCookie && tokenCookie.value) {
    try {
      const user = verifyToken(tokenCookie.value);
      return { user };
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
