import { ApiError } from './api-client';

/** The text to show for a failed request (one message per line). */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.messages.join('\n');
  return 'Something went wrong. Please try again.';
}
