import type { CookieOptions } from 'express';

interface AuthCookieSettings {
  secure: boolean;
  maxAgeSeconds: number;
}

/**
 * Options for the access-token cookie.
 * - httpOnly: page JavaScript can't read it, so an XSS bug can't steal the token.
 * - secure: only sent over HTTPS (configurable for local HTTP development).
 * - sameSite 'strict': the browser never attaches it to requests started by another site,
 *   which is the main CSRF defence for cookie-based auth.
 * - path '/api': only sent to the API, not to any other path on the host.
 * - maxAge: matches the token lifetime, so the browser drops it when the token expires.
 */
export function accessTokenCookieOptions({ secure, maxAgeSeconds }: AuthCookieSettings): CookieOptions {
  return {
    httpOnly: true,
    secure,
    sameSite: 'strict',
    path: '/api',
    maxAge: maxAgeSeconds * 1000,
  };
}

/**
 * Options for clearing the cookie. Browsers only delete a cookie when name, path and
 * attributes match the ones it was set with, so these must mirror accessTokenCookieOptions.
 */
export function clearAccessTokenCookieOptions({ secure }: Pick<AuthCookieSettings, 'secure'>): CookieOptions {
  return { httpOnly: true, secure, sameSite: 'strict', path: '/api' };
}
