import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { apiError, mockApi } from '../test/fake-api';
import { renderApp } from '../test/render-app';
import { App } from './App';

describe('App', () => {
  // The other tests render the routes with a test setup; this one renders the real app
  // (browser router, theme, its own query client) to check they are wired together.
  it('starts a signed-out visitor on the sign-in page', async () => {
    mockApi({ 'GET /auth/me': apiError(401, 'Unauthorized', 'Unauthorized') });
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/signin');
  });

  it('shows a not-found page with a way back for an unknown address', async () => {
    // Public page: shown without checking the session.
    const calls = mockApi({});
    renderApp('/no/such/page');

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to your tasks' })).toHaveAttribute('href', '/');
    expect(calls).toEqual([]);
  });
});
