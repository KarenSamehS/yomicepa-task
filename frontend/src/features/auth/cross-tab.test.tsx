import { screen, waitFor } from '@testing-library/react';
import type { QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it } from 'vitest';
import { apiError, mockApi, type Reply } from '../../test/fake-api';
import { renderApp } from '../../test/render-app';
import type { Task } from '../tasks/api';
import { tasksKey } from '../tasks/hooks';
import { AUTH_CHANNEL, type AuthChange } from './hooks';

/*
 * The app's tabs share one auth cookie. These tests play "the other tab" with their own
 * BroadcastChannel, and switch the fake API's answers to stand in for the changed cookie.
 */

const alice = { id: 'u-alice', email: 'alice@example.com', fullName: 'Alice Doe' };
const bob = { id: 'u-bob', email: 'bob@example.com', fullName: 'Bob Smith' };
type Account = typeof alice;

function task(id: string, title: string): Task {
  const at = '2026-12-16T09:00:00.000Z';
  return { id, title, description: null, isCompleted: false, createdAt: at, updatedAt: at };
}
const tasksOf: Record<string, Task[]> = {
  [alice.id]: [task('t-alice', "Alice's task")],
  [bob.id]: [task('t-bob', "Bob's task")],
};

const openChannels: BroadcastChannel[] = [];
afterEach(() => {
  openChannels.splice(0).forEach((channel) => channel.close());
});

/** Another tab announcing a sign-in (user id) or a sign-out (null). */
function otherTabAnnounces(userId: string | null) {
  const channel = new BroadcastChannel(AUTH_CHANNEL);
  channel.postMessage({ userId } satisfies AuthChange);
  channel.close();
}

/** Listens like another tab would; returns the list the announcements are collected in. */
function listenAsOtherTab() {
  const channel = new BroadcastChannel(AUTH_CHANNEL);
  openChannels.push(channel);
  const received: AuthChange[] = [];
  channel.onmessage = (event: MessageEvent<AuthChange>) => received.push(event.data);
  return received;
}

/** Messages are delivered asynchronously; give them time to arrive (and to be ignored). */
const settle = () => new Promise((resolve) => setTimeout(resolve, 100));

const taskData = (queryClient: QueryClient) =>
  queryClient
    .getQueriesData({ queryKey: tasksKey })
    .map(([, data]) => data)
    .filter((data) => data !== undefined);

/**
 * A fake API whose cookie belongs to `cookie.owner` (null = signed out). `/auth/me` can be
 * held after the switch, to look at the screen while this tab is still asking who is signed in.
 */
function sharedCookieApi(initial: Account, { holdMeAfterSwitch = false } = {}) {
  const cookie: { owner: Account | null } = { owner: initial };
  let release = () => {};
  let meCalls = 0;
  const calls = mockApi({
    'GET /auth/me': () => {
      meCalls++;
      const owner = cookie.owner;
      const reply: Reply = owner ? { status: 200, body: owner } : apiError(401, 'Unauthorized');
      if (meCalls === 1 || !holdMeAfterSwitch) return reply;
      return new Promise<Reply>((resolve) => (release = () => resolve(reply)));
    },
    'GET /tasks': () =>
      cookie.owner
        ? { status: 200, body: tasksOf[cookie.owner.id] }
        : apiError(401, 'Unauthorized'),
    'POST /auth/signin': () => ({ status: 200, body: cookie.owner }),
    'POST /auth/signup': () => ({ status: 201, body: cookie.owner }),
    'POST /auth/signout': { status: 204 },
  });
  return { cookie, calls, releaseMe: () => release() };
}

async function openDashboardAs(account: Account, options?: { holdMeAfterSwitch?: boolean }) {
  const api = sharedCookieApi(account, options);
  const app = renderApp('/');
  await screen.findByRole('heading', { name: `Welcome, ${account.fullName}` });
  await screen.findByText(tasksOf[account.id]![0]!.title);
  return { ...api, ...app };
}

describe('cross-tab: another tab changes who is signed in', () => {
  it('another user signed in: never shows their tasks under the old name', async () => {
    const { cookie, calls, releaseMe, queryClient } = await openDashboardAs(alice, {
      holdMeAfterSwitch: true,
    });
    const before = calls.length;

    // Another tab signs out and signs in as Bob: the shared cookie is now Bob's.
    cookie.owner = bob;
    otherTabAnnounces(bob.id);

    // While this tab asks who is signed in, nothing of Alice's is shown or kept, and no
    // task list is fetched (it would be Bob's, filed under Alice).
    expect(await screen.findByRole('progressbar', { name: 'Loading' })).toBeInTheDocument();
    expect(screen.queryByText('Welcome, Alice Doe')).not.toBeInTheDocument();
    expect(screen.queryByText("Alice's task")).not.toBeInTheDocument();
    expect(taskData(queryClient)).toEqual([]);
    expect(calls.slice(before).map((c) => c.request)).toEqual(['GET /auth/me']);

    releaseMe();

    expect(await screen.findByRole('heading', { name: 'Welcome, Bob Smith' })).toBeInTheDocument();
    expect(await screen.findByText("Bob's task")).toBeInTheDocument();
    expect(screen.queryByText("Alice's task")).not.toBeInTheDocument();
    expect(taskData(queryClient)).toEqual([tasksOf[bob.id]]);
  });

  it('signed out in another tab: signs out here too and forgets the tasks', async () => {
    const { cookie, router, queryClient } = await openDashboardAs(alice);

    cookie.owner = null;
    otherTabAnnounces(null);

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/signin');
    expect(taskData(queryClient)).toEqual([]);
  });

  it('the same user signed in again elsewhere: nothing changes here', async () => {
    const { calls } = await openDashboardAs(alice);
    const before = calls.length;

    otherTabAnnounces(alice.id);
    await settle();

    expect(screen.getByRole('heading', { name: 'Welcome, Alice Doe' })).toBeInTheDocument();
    expect(screen.getByText("Alice's task")).toBeInTheDocument();
    expect(calls.slice(before)).toEqual([]);
  });

  it('ignores messages that are not auth changes', async () => {
    const { calls } = await openDashboardAs(alice);
    const before = calls.length;

    const channel = new BroadcastChannel(AUTH_CHANNEL);
    channel.postMessage({ hello: 'world' });
    channel.close();
    await settle();

    expect(screen.getByRole('heading', { name: 'Welcome, Alice Doe' })).toBeInTheDocument();
    expect(calls.slice(before)).toEqual([]);
  });
});

describe('cross-tab: this tab announces its changes', () => {
  it('announces a sign-in, and is not reset by its own announcement', async () => {
    const received = listenAsOtherTab();
    const { cookie, calls } = sharedCookieApi(alice);
    cookie.owner = null; // signed out until the sign-in below
    const { user } = renderApp('/signin');
    await screen.findByRole('heading', { name: 'Sign in' });

    cookie.owner = alice;
    await user.type(screen.getByLabelText('Email'), alice.email);
    await user.type(screen.getByLabelText('Password'), 'Secret#123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => expect(received).toEqual([{ userId: alice.id }]));
    expect(await screen.findByRole('heading', { name: 'Welcome, Alice Doe' })).toBeInTheDocument();
    await settle();
    // Only the first check on page load: the tab didn't ask again after hearing itself.
    expect(calls.filter((c) => c.request === 'GET /auth/me')).toHaveLength(1);
  });

  it('announces a sign-up', async () => {
    const received = listenAsOtherTab();
    const { cookie } = sharedCookieApi(bob);
    cookie.owner = null;
    const { user } = renderApp('/signup');
    await screen.findByRole('heading', { name: 'Create your account' });

    cookie.owner = bob;
    await user.type(screen.getByLabelText('Full name'), bob.fullName);
    await user.type(screen.getByLabelText('Email'), bob.email);
    await user.type(screen.getByLabelText('Password'), 'Secret#123');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => expect(received).toEqual([{ userId: bob.id }]));
  });

  it('announces a sign-out', async () => {
    const received = listenAsOtherTab();
    const { user } = await openDashboardAs(alice);

    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    await waitFor(() => expect(received).toEqual([{ userId: null }]));
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });
});

describe('cross-tab: a change still under way when the user switches', () => {
  it("a task Alice created doesn't end up in Bob's list", async () => {
    const cookie: { owner: Account } = { owner: alice };
    let releaseCreate = () => {};
    const calls = mockApi({
      'GET /auth/me': () => ({ status: 200, body: cookie.owner }),
      'GET /tasks': () => ({ status: 200, body: tasksOf[cookie.owner.id] }),
      // Alice's new task: the reply is held until after the switch to Bob.
      'POST /tasks': () =>
        new Promise<Reply>((resolve) => {
          releaseCreate = () =>
            resolve({ status: 201, body: task('t-alice-new', "Alice's new task") });
        }),
    });
    const { user, queryClient } = renderApp('/');
    await screen.findByText("Alice's task");

    await user.type(screen.getByLabelText('Title'), "Alice's new task");
    await user.click(screen.getByRole('button', { name: 'Add task' }));
    await waitFor(() => expect(calls.map((c) => c.request)).toContain('POST /tasks'));

    cookie.owner = bob;
    otherTabAnnounces(bob.id);
    expect(await screen.findByRole('heading', { name: 'Welcome, Bob Smith' })).toBeInTheDocument();
    await screen.findByText("Bob's task");

    releaseCreate();
    await settle();

    expect(screen.queryByText("Alice's new task")).not.toBeInTheDocument();
    expect(queryClient.getQueryData([...tasksKey, bob.id])).toEqual(tasksOf[bob.id]);
  });
});
