import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '../lib/api-client';

const MAX_RETRIES = 2;

/**
 * Retry only failures that might pass on a second try (server unreachable, 5xx).
 * A 4xx means the request itself is wrong or the user isn't signed in; retrying just
 * delays the error the user needs to see.
 */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    return false;
  }
  return failureCount < MAX_RETRIES;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: shouldRetry },
      // Mutations (create, edit, delete) are not retried: repeating a POST could duplicate it.
      mutations: { retry: false },
    },
  });
}
