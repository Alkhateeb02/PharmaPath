import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'pharmapath-dev-jwt-secret-replace-in-production-123456';
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || `${JWT_SECRET}_refresh_salt`;

// 20 minutes session lifetime (1200 seconds)
export const ACCESS_TOKEN_MAX_AGE = 20 * 60;

// 30 days refresh token lifetime
export const REFRESH_TOKEN_MAX_AGE = 30 * 24 * 60 * 60;

export interface JWTPayload {
  userId: string;
  email: string;
  role: 'student' | 'coordinator' | 'admin';
  jti?: string; // JWT ID for token tracking
}

// Refresh token blacklist for immediate revocation
// In production, this should use Redis or database
const refreshTokenBlacklist = new Set<string>();

/**
 * Revokes a refresh token for immediate invalidation
 */
export function revokeRefreshToken(tokenId: string): void {
  refreshTokenBlacklist.add(tokenId);

  // Auto-expire entries after refresh token lifetime
  setTimeout(() => {
    refreshTokenBlacklist.delete(tokenId);
  }, REFRESH_TOKEN_MAX_AGE * 1000);
}

/**
 * Checks if a refresh token has been revoked
 */
export function isRefreshTokenRevoked(tokenId: string): boolean {
  return refreshTokenBlacklist.has(tokenId);
}

/**
 * Clears all revoked refresh tokens (for testing/maintenance)
 */
export function clearRevokedTokens(): void {
  refreshTokenBlacklist.clear();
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
 * Includes a unique JWT ID (jti) for token tracking and revocation.
 */
export function signRefreshToken(payload: JWTPayload): string {
  const jti = crypto.randomUUID();
  return jwt.sign({ ...payload, jti }, REFRESH_SECRET, {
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

function isSecureRequest(req?: { headers?: { get(name: string): string | null }; nextUrl?: { protocol?: string } }): boolean {
  if (!req) return false;
  const proto = req.headers?.get('x-forwarded-proto') || req.nextUrl?.protocol || '';
  return proto.startsWith('https');
}

/**
 * Returns cookie options for setting the 20-minute Access Token in an HttpOnly cookie.
 */
export function getAuthCookieOptions(req?: { headers?: { get(name: string): string | null }; nextUrl?: { protocol?: string } }) {
  return {
    name: 'token',
    options: {
      httpOnly: true,
      secure: isSecureRequest(req),
      sameSite: 'lax' as const,
      path: '/',
      maxAge: ACCESS_TOKEN_MAX_AGE,
    },
  };
}

/**
 * Returns cookie options for setting the Refresh Token in an HttpOnly cookie.
 */
export function getRefreshTokenCookieOptions(req?: { headers?: { get(name: string): string | null }; nextUrl?: { protocol?: string } }) {
  return {
    name: 'refreshToken',
    options: {
      httpOnly: true,
      secure: isSecureRequest(req),
      sameSite: 'lax' as const,
      path: '/',
      maxAge: REFRESH_TOKEN_MAX_AGE,
    },
  };
}

/**
 * Returns cookie options to immediately delete and expire the access token.
 */
export function getLogoutCookieOptions(req?: { headers?: { get(name: string): string | null }; nextUrl?: { protocol?: string } }) {
  return {
    name: 'token',
    options: {
      httpOnly: true,
      secure: isSecureRequest(req),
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
export function getLogoutRefreshCookieOptions(req?: { headers?: { get(name: string): string | null }; nextUrl?: { protocol?: string } }) {
  return {
    name: 'refreshToken',
    options: {
      httpOnly: true,
      secure: isSecureRequest(req),
      sameSite: 'lax' as const,
      path: '/',
      maxAge: 0,
      expires: new Date(0),
    },
  };
}
