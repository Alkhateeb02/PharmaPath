/**
 * CSRF Protection Utilities for PharmaPath
 *
 * Uses the Double Submit Cookie pattern:
 * 1. Server sets a CSRF token in a cookie (httpOnly not possible for client JS access)
 * 2. Client reads the cookie and includes it in a custom header
 * 3. Server validates the header matches the cookie
 *
 * Note: SameSite=Lax cookies provide some protection against CSRF by default.
 * This adds an additional layer of security.
 */

import crypto from 'crypto';

export const CSRF_COOKIE_NAME = 'X-CSRF-Token';
export const CSRF_HEADER_NAME = 'X-CSRF-Token';
export const CSRF_TOKEN_LENGTH = 32;

/**
 * Generates a cryptographically secure CSRF token
 */
export function generateCSRFToken(): string {
  return crypto.randomBytes(CSRF_TOKEN_LENGTH).toString('hex');
}

/**
 * Creates a CSRF token response header for setting the token
 * The client should read this cookie and include it in subsequent requests
 */
export function getCSRFTokenHeader(token: string): string {
  return token;
}

/**
 * Creates a cookie string for the CSRF token
 * Not httpOnly so client-side JS can read it
 */
export function getCSRFTokenCookie(token: string): string {
  const isProd = process.env.NODE_ENV === 'production';
  return `${CSRF_COOKIE_NAME}=${token}; Path=/; SameSite=Strict;${isProd ? ' Secure;' : ''} HttpOnly`;
}

/**
 * Validates a CSRF token using constant-time comparison
 */
export function validateCSRFToken(providedToken: string, expectedToken: string): boolean {
  if (!providedToken || !expectedToken) return false;

  try {
    return crypto.timingSafeEqual(
      Buffer.from(providedToken),
      Buffer.from(expectedToken)
    );
  } catch {
    return false;
  }
}

/**
 * Helper to add CSRF token to API responses
 * Call this in your GET handler to set the cookie for subsequent requests
 */
export function addCSRFTokenToResponse(response: Response, token: string): Response {
  const cookieValue = getCSRFTokenCookie(token);
  response.headers.set('Set-Cookie', cookieValue);
  return response;
}

/**
 * Middleware-style CSRF validation for API routes
 * Returns an error response if validation fails, null otherwise
 */
export function checkCSRF(req: Request, csrfTokenFromCookie: string | undefined): Response | null {
  const providedToken = req.headers.get(CSRF_HEADER_NAME) || '';

  if (!csrfTokenFromCookie) {
    return new Response(JSON.stringify({ error: 'CSRF token missing' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  if (!validateCSRFToken(providedToken, csrfTokenFromCookie)) {
    return new Response(JSON.stringify({ error: 'CSRF validation failed' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  return null;
}