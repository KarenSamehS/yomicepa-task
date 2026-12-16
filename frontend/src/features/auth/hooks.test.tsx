import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { apiError, mockApi } from '../../test/fake-api';
import { useCurrentUser } from './hooks';

// A plain client, without the app's global 401 handler, so this tests the hook on its own.
function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('useCurrentUser', () => {
  it('returns the user when signed in', async () => {
    const jane = { id: 'u1', email: 'jane@example.com', fullName: 'Jane Doe' };
    mockApi({ 'GET /auth/me': { status: 200, body: jane } });

    const { result } = renderHook(() => useCurrentUser(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(jane);
  });

  it('treats a 401 as "signed out" (null), not as an error', async () => {
    mockApi({ 'GET /auth/me': apiError(401, 'Unauthorized') });

    const { result } = renderHook(() => useCurrentUser(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
  });

  it('reports other failures as errors', async () => {
    mockApi({ 'GET /auth/me': apiError(500, 'Internal server error') });

    const { result } = renderHook(() => useCurrentUser(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
