import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { apiError, mockApi } from '../../test/fake-api';
import { renderApp } from '../../test/render-app';

const jane = { id: 'u1', email: 'jane@example.com', fullName: 'Jane Doe' };
const signedOut = apiError(401, 'Unauthorized', 'Unauthorized');

describe('route guards', () => {
  it('sends a signed-out user from the dashboard to the sign-in page', async () => {
    mockApi({ 'GET /auth/me': signedOut });
    const { router } = renderApp('/');

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/signin');
  });

  it('sends a signed-in user away from the sign-in page to the dashboard', async () => {
    mockApi({ 'GET /auth/me': { status: 200, body: jane } });
    const { router } = renderApp('/signin');

    expect(await screen.findByRole('heading', { name: 'Welcome, Jane Doe' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('shows a retryable error, not the sign-in page, when the API is down', async () => {
    mockApi({ 'GET /auth/me': apiError(503, 'Service Unavailable') });
    renderApp('/');

    expect(await screen.findByText('Could not reach the server. Please try again.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
});

describe('sign-in page', () => {
  it('signs in and returns the user to the page they were going to', async () => {
    const calls = mockApi({
      'GET /auth/me': signedOut,
      'POST /auth/signin': { status: 200, body: jane },
    });
    // A query string the default destination ("/") wouldn't have, to prove it's restored.
    const { router, user } = renderApp('/?filter=done');
    await screen.findByRole('heading', { name: 'Sign in' });

    await user.type(screen.getByLabelText('Email'), ' jane@example.com ');
    await user.type(screen.getByLabelText('Password'), 'Secret#123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { name: 'Welcome, Jane Doe' })).toBeInTheDocument();
    expect(router.state.location.pathname + router.state.location.search).toBe('/?filter=done');
    expect(calls).toContainEqual({
      request: 'POST /auth/signin',
      body: { email: 'jane@example.com', password: 'Secret#123' },
    });
  });

  it("shows the server's message for wrong credentials and stays on the page", async () => {
    mockApi({
      'GET /auth/me': signedOut,
      'POST /auth/signin': apiError(401, 'Invalid email or password', 'Unauthorized'),
    });
    const { router, user } = renderApp('/signin');
    await screen.findByRole('heading', { name: 'Sign in' });

    await user.type(screen.getByLabelText('Email'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), 'Wrong#123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(router.state.location.pathname).toBe('/signin');
  });

  it('does not flag the auto-focused field when the user just clicks elsewhere', async () => {
    // In a real browser the error appeared on mousedown, pushed the "Create one" link down,
    // and the click missed it.
    mockApi({ 'GET /auth/me': signedOut });
    const { user } = renderApp('/signin');
    const heading = await screen.findByRole('heading', { name: 'Sign in' });
    expect(screen.getByLabelText('Email')).toHaveFocus();

    await user.click(heading); // moves focus away from the email field

    expect(screen.getByLabelText('Email')).not.toHaveFocus();
    expect(screen.queryByText('Email is required')).not.toBeInTheDocument();
  });

  it('validates before sending anything', async () => {
    const calls = mockApi({ 'GET /auth/me': signedOut });
    const { user } = renderApp('/signin');
    await screen.findByRole('heading', { name: 'Sign in' });

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(calls.map((c) => c.request)).toEqual(['GET /auth/me']);
  });
});

describe('sign-up page', () => {
  async function fillIn(user: ReturnType<typeof renderApp>['user'], password: string) {
    await user.type(screen.getByLabelText('Full name'), '  Jane Doe ');
    await user.type(screen.getByLabelText('Email'), 'jane@example.com');
    await user.type(screen.getByLabelText('Password'), password);
    await user.click(screen.getByRole('button', { name: 'Create account' }));
  }

  it('creates the account, signs in and shows the dashboard', async () => {
    const calls = mockApi({
      'GET /auth/me': signedOut,
      'POST /auth/signup': { status: 201, body: jane },
    });
    const { router, user } = renderApp('/signup');
    await screen.findByRole('heading', { name: 'Create your account' });

    await fillIn(user, 'Secret#123');

    expect(await screen.findByRole('heading', { name: 'Welcome, Jane Doe' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
    expect(calls).toContainEqual({
      request: 'POST /auth/signup',
      body: { fullName: 'Jane Doe', email: 'jane@example.com', password: 'Secret#123' },
    });
  });

  it('lists every broken password rule and sends nothing', async () => {
    const calls = mockApi({ 'GET /auth/me': signedOut });
    const { user } = renderApp('/signup');
    await screen.findByRole('heading', { name: 'Create your account' });

    await fillIn(user, 'onlyletters');

    const hint = await screen.findByText(/Password must contain a number/);
    expect(hint).toHaveTextContent('Password must contain a special character');
    expect(calls.map((c) => c.request)).toEqual(['GET /auth/me']);
  });

  it('still returns to the original page after switching from sign-in to sign-up', async () => {
    mockApi({
      'GET /auth/me': signedOut,
      'POST /auth/signup': { status: 201, body: jane },
    });
    const { router, user } = renderApp('/?filter=done');
    await screen.findByRole('heading', { name: 'Sign in' });

    await user.click(screen.getByRole('link', { name: 'Create one' }));
    await screen.findByRole('heading', { name: 'Create your account' });
    await fillIn(user, 'Secret#123');

    expect(await screen.findByRole('heading', { name: 'Welcome, Jane Doe' })).toBeInTheDocument();
    expect(router.state.location.pathname + router.state.location.search).toBe('/?filter=done');
  });

  it('marks the email field when the email is already registered', async () => {
    mockApi({
      'GET /auth/me': signedOut,
      'POST /auth/signup': apiError(409, 'Email is already registered', 'Conflict'),
    });
    const { router, user } = renderApp('/signup');
    await screen.findByRole('heading', { name: 'Create your account' });

    await fillIn(user, 'Secret#123');

    expect(await screen.findByText('This email is already registered')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('Email')).toHaveFocus());
    expect(router.state.location.pathname).toBe('/signup');
  });

  it('shows rate limiting and other server errors above the form', async () => {
    mockApi({
      'GET /auth/me': signedOut,
      'POST /auth/signup': apiError(429, 'Too many attempts, please try again later'),
    });
    const { user } = renderApp('/signup');
    await screen.findByRole('heading', { name: 'Create your account' });

    await fillIn(user, 'Secret#123');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many attempts, please try again later',
    );
  });
});
