import { z } from 'zod';

/**
 * Mirrors backend/src/auth/password.policy.ts and the sign-up/sign-in DTOs; keep them in sync.
 * The server stays the authority: these rules only give feedback before a request is sent.
 */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 64;
/** bcrypt only uses the first 72 bytes of a password, so the API rejects anything longer. */
export const PASSWORD_MAX_BYTES = 72;

const LETTER = /\p{L}/u;
const NUMBER = /\p{N}/u;
/** Anything that is not a letter, a number or whitespace. */
const SPECIAL = /[^\p{L}\p{N}\s]/u;

/**
 * Length in characters as the API counts them: an emoji is one character, not two
 * (JavaScript's `.length` counts UTF-16 code units).
 */
const characterCount = (value: string) => [...value].length;
const byteCount = (value: string) => new TextEncoder().encode(value).length;

export const PASSWORD_HINT =
  'At least 8 characters, with a letter, a number and a special character.';

const email = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .max(255, 'Email must be at most 255 characters')
  .pipe(z.email('Enter a valid email address'));

// Not trimmed: spaces are valid password characters (the API doesn't trim them either).
// Every rule is checked separately so the user sees all that are broken at once.
const newPassword = z
  .string()
  .refine((v) => characterCount(v) >= PASSWORD_MIN_LENGTH, {
    message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters`,
  })
  .refine((v) => characterCount(v) <= PASSWORD_MAX_LENGTH, {
    message: `Password must be at most ${PASSWORD_MAX_LENGTH} characters`,
  })
  .refine((v) => byteCount(v) <= PASSWORD_MAX_BYTES, { message: 'Password is too long' })
  .refine((v) => LETTER.test(v), { message: 'Password must contain a letter' })
  .refine((v) => NUMBER.test(v), { message: 'Password must contain a number' })
  .refine((v) => SPECIAL.test(v), { message: 'Password must contain a special character' });

export const signUpSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, 'Full name is required')
    .max(100, 'Full name must be at most 100 characters'),
  email,
  password: newPassword,
});

/** Sign-in doesn't apply the password rules: it only checks that something was entered. */
export const signInSchema = z.object({
  email,
  password: z
    .string()
    .min(1, 'Password is required')
    .max(PASSWORD_MAX_LENGTH, `Password must be at most ${PASSWORD_MAX_LENGTH} characters`),
});

export type SignUpValues = z.infer<typeof signUpSchema>;
export type SignInValues = z.infer<typeof signInSchema>;
