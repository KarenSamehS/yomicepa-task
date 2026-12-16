import { ApiError } from '../../lib/api-client';

/** The text to show for a failed sign-in/sign-up request (one message per line). */
export function serverErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.messages.join('\n');
  return 'Something went wrong. Please try again.';
}
