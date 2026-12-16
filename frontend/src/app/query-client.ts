import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { currentUserKey } from '../features/auth/hooks';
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
  // Any 401 means the session is gone (expired, or signed out in another tab). Marking the
  // user as signed out makes the route guard send them to the sign-in page.
  const onError = (error: unknown) => {
    if (error instanceof ApiError && error.status === 401) {
      queryClient.setQueryData(currentUserKey, null);
    }
  };

  const queryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: { retry: shouldRetry },
      // Mutations (create, edit, delete) are not retried: repeating a POST could duplicate it.
      mutations: { retry: false },
    },
  });
  return queryClient;
}
