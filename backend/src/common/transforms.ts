import type { TransformFnParams } from 'class-transformer';

/** Trim surrounding whitespace; leave non-strings for the validators to reject. */
export const trimString = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Trim, and treat an empty or whitespace-only string as "no value" (null). */
export const trimToNull = ({ value }: TransformFnParams): unknown => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
};

/**
 * Emails are compared case-insensitively: "Jane@Example.com " and "jane@example.com"
 * are the same account. Stored and looked up in this normalised form.
 */
export const normalizeEmail = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;
