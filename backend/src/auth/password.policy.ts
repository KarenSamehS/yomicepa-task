/**
 * Password rules from the requirements, plus an upper bound.
 * The frontend mirrors these in frontend/src/features/auth/schemas.ts; keep them in sync.
 *
 * "Letter" and "number" are Unicode-aware (\p{L}, \p{N}) so non-Latin passwords work.
 * A special character is anything that is not a letter, a number or whitespace.
 */
export const PASSWORD_MIN_LENGTH = 8;

/** Max length in characters (what users see) ... */
export const PASSWORD_MAX_LENGTH = 64;

/**
 * ... and in UTF-8 bytes: bcrypt only uses the first 72 bytes of its input, so anything
 * longer would be silently truncated. 64 ASCII characters fit, but 64 emoji (4 bytes each) don't.
 */
export const PASSWORD_MAX_BYTES = 72;

export const PASSWORD_LETTER = /\p{L}/u;
export const PASSWORD_NUMBER = /\p{N}/u;
export const PASSWORD_SPECIAL = /[^\p{L}\p{N}\s]/u;
