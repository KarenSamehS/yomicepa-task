/** Name of the httpOnly cookie that carries the access token. */
export const ACCESS_TOKEN_COOKIE = 'access_token';

/** The only algorithm accepted for signing and verifying tokens (blocks "alg: none" and alg confusion). */
export const JWT_ALGORITHM = 'HS256';

/**
 * Brute-force protection for signup/signin: at most 10 attempts per minute per client IP.
 * Generous for a human, slow for a password-guessing script.
 */
export const AUTH_RATE_LIMIT = { limit: 10, ttlMs: 60_000 };

/** What the access token contains. `sub` (subject) is the user id; nothing else is needed. */
export interface JwtPayload {
  sub: string;
}
