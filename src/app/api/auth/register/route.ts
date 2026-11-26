import { NextRequest } from 'next/server';
import { authService } from '@/backend/container';
import {
  getAuthCookieOptions,
  getRefreshTokenCookieOptions,
  signRefreshToken,
} from '@/backend/security/jwt';
import { checkRateLimit } from '@/backend/security/rateLimiter';
import { errorResponse, successResponse } from '@/backend/apiHelpers';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
  const rate = checkRateLimit(`register:${ip}`, 5);
  if (!rate.allowed) {
    return errorResponse(`Too many registration attempts. Please try again in ${rate.resetSeconds}s.`, 429);
  }

  try {
    const body = await req.json();
    const result = await authService.register(body);

    const response = successResponse({ user: result.user }, 201);

    // 1. Set 2-hour Access Token Cookie
    const accessCookie = getAuthCookieOptions();
    response.cookies.set(accessCookie.name, result.token, accessCookie.options);

    // 2. Set 30-day Refresh Token Cookie for renewals
    const refreshToken = signRefreshToken({
      userId: result.user.id,
      email: result.user.email,
      role: result.user.accountType,
    });
    const refreshCookie = getRefreshTokenCookieOptions();
    response.cookies.set(refreshCookie.name, refreshToken, refreshCookie.options);

    return response;
  } catch (err: any) {
    return errorResponse(err.message || 'Registration failed', 400, err.errors);
  }
}
