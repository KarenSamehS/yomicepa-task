import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { ApiError } from '../../lib/api-client';
import { authApi, type User } from './api';

export const currentUserKey = ['auth', 'me'] as const;

/**
 * The signed-in user, or `null` when signed out. The cookie is httpOnly, so asking the API
 * is the only way to know; a 401 here is an answer ("signed out"), not an error.
 */
export function useCurrentUser() {
  return useQuery<User | null>({
    queryKey: currentUserKey,
    queryFn: async () => {
      try {
        return await authApi.me();
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    // Only changes through sign-in/up/out (which update it directly) or an expired session
    // (caught by the query client's 401 handler), so never refetch it in the background.
    staleTime: Infinity,
  });
}

/** Signing up also signs in: the API sets the cookie and returns the user. */
export function useSignUp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.signUp,
    onSuccess: (user) => queryClient.setQueryData(currentUserKey, user),
  });
}

export function useSignIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.signIn,
    onSuccess: (user) => queryClient.setQueryData(currentUserKey, user),
  });
}

/**
 * Forgets the signed-in user and everything loaded for them (their tasks), so nothing of
 * theirs stays in memory or shows up for whoever signs in next. The route guard then sends
 * the browser to the sign-in page. Used on sign-out and when the session expires (any 401).
 */
export function clearSession(queryClient: QueryClient) {
  queryClient.setQueryData(currentUserKey, null);
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== currentUserKey[0] });
}

/**
 * Only signs out locally once the API has cleared the cookie: if the request fails, the
 * cookie is still there and the user would be signed in again on the next page load.
 */
export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.signOut,
    onSuccess: () => clearSession(queryClient),
  });
}
