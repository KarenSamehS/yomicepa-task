import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { ApiError } from '../../lib/api-client';
import { authApi, type User } from './api';

export const currentUserKey = ['auth', 'me'] as const;

/**
 * The app's tabs share one auth cookie, so signing in, up or out in one tab changes the user
 * for all of them. Each tab announces such a change on this channel (see useAuthSync).
 */
export const AUTH_CHANNEL = 'task-manager-auth';

/** Who is signed in after a change: a user id, or null when signed out. */
export interface AuthChange {
  userId: string | null;
}

function isAuthChange(value: unknown): value is AuthChange {
  if (typeof value !== 'object' || value === null || !('userId' in value)) return false;
  return typeof value.userId === 'string' || value.userId === null;
}

/** Tells the other tabs. Called after this tab has updated its own cache. */
function announceAuthChange(userId: string | null) {
  if (typeof BroadcastChannel === 'undefined') return;
  const channel = new BroadcastChannel(AUTH_CHANNEL);
  channel.postMessage({ userId } satisfies AuthChange);
  channel.close();
}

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
    onSuccess: (user) => {
      queryClient.setQueryData(currentUserKey, user);
      announceAuthChange(user.id);
    },
  });
}

export function useSignIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.signIn,
    onSuccess: (user) => {
      queryClient.setQueryData(currentUserKey, user);
      announceAuthChange(user.id);
    },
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
    onSuccess: () => {
      clearSession(queryClient);
      announceAuthChange(null);
    },
  });
}

/**
 * Keeps this tab in step with sign-ins and sign-outs in the app's other tabs. Without it, a tab
 * would keep showing the user it last knew while its requests ran with the new user's cookie:
 * the new user's tasks under the old user's name.
 *
 * - Same user as this tab already has (including this tab's own announcement): nothing to do.
 * - Signed out: sign out here too.
 * - Another user: forget who is signed in and everything loaded for them, then ask the API.
 *   Nothing of the old user's stays in the cache, and once the API answers, every query and
 *   change uses the new user's keys. (If the answer is slow, the route guard shows its spinner
 *   meanwhile.) A 401 is not announced: other tabs get their own 401 on their next request.
 */
export function useAuthSync() {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(AUTH_CHANNEL);

    channel.onmessage = (event: MessageEvent<unknown>) => {
      if (!isAuthChange(event.data)) return;
      const { userId } = event.data;
      const current = queryClient.getQueryData<User | null>(currentUserKey);
      if ((current?.id ?? null) === userId) return;

      if (userId === null) {
        clearSession(queryClient);
        return;
      }
      // Reset first, so the page no longer has a signed-in user when the old user's queries
      // are removed: nothing can re-create them under the old user's keys.
      void queryClient.resetQueries({ queryKey: currentUserKey });
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== currentUserKey[0] });
    };

    return () => channel.close();
  }, [queryClient]);
}
