import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'pharmapath-dev-jwt-secret-replace-in-production-123456';
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || `${JWT_SECRET}_refresh_salt`;

// 2 hours access token lifetime (7200 seconds)
export const ACCESS_TOKEN_MAX_AGE = 2 * 60 * 60; 

// 30 days refresh token lifetime
export const REFRESH_TOKEN_MAX_AGE = 30 * 24 * 60 * 60; 

export interface JWTPayload {
  userId: string;
  email: string;
  role: 'student' | 'coordinator' | 'admin';
}

/**
 * Generates an Access Token with 2 hours expiration.
 */
export function signToken(payload: JWTPayload): string {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: ACCESS_TOKEN_MAX_AGE,
  });
}

/**
 * Generates a Refresh Token with 30 days expiration.
 */
export function signRefreshToken(payload: JWTPayload): string {
  return jwt.sign(payload, REFRESH_SECRET, {
    expiresIn: REFRESH_TOKEN_MAX_AGE,
  });
}

/**
 * Verifies an Access Token. Throws error if expired or invalid.
 */
export function verifyToken(token: string): JWTPayload {
  return jwt.verify(token, JWT_SECRET) as JWTPayload;
}

/**
 * Verifies a Refresh Token to renew an access token.
 */
export function verifyRefreshToken(token: string): JWTPayload {
  return jwt.verify(token, REFRESH_SECRET) as JWTPayload;
}

/**
 * Returns cookie options for setting the 2-hour Access Token in an HttpOnly cookie.
 */
export function getAuthCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    name: 'token',
    options: {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax' as const,
      path: '/',
      maxAge: ACCESS_TOKEN_MAX_AGE,
    },
  };
}

/**
 * Returns cookie options for setting the Refresh Token in an HttpOnly cookie.
 */
export function getRefreshTokenCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    name: 'refreshToken',
    options: {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax' as const,
      path: '/',
      maxAge: REFRESH_TOKEN_MAX_AGE,
    },
  };
}

/**
 * Returns cookie options to immediately delete and expire the access token.
 */
export function getLogoutCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    name: 'token',
    options: {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax' as const,
      path: '/',
      maxAge: 0,
      expires: new Date(0),
    },
  };
}

/**
 * Returns cookie options to immediately delete and expire the refresh token.
 */
export function getLogoutRefreshCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    name: 'refreshToken',
    options: {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax' as const,
      path: '/',
      maxAge: 0,
      expires: new Date(0),
    },
  };
}
