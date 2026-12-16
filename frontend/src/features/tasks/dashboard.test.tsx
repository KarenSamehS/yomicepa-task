import { screen, waitFor, within } from '@testing-library/react';
import type { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { apiError, mockApi, type Reply } from '../../test/fake-api';
import { renderApp } from '../../test/render-app';
import type { Task } from './api';
import { tasksKey } from './hooks';

const jane = { id: 'u1', email: 'jane@example.com', fullName: 'Jane Doe' };
const signedIn: Reply = { status: 200, body: jane };

function task(id: string, title: string, changes: Partial<Task> = {}): Task {
  return {
    id,
    title,
    description: null,
    isCompleted: false,
    createdAt: '2026-12-16T09:00:00.000Z',
    updatedAt: '2026-12-16T09:00:00.000Z',
    ...changes,
  };
}

const milk = task('t1', 'Buy milk', { description: 'Semi-skimmed' });
const report = task('t2', 'Write report', { isCompleted: true });

/** Answers each call with the next reply, then keeps repeating the last one. */
function inSequence(...replies: Reply[]) {
  let call = 0;
  return () => replies[Math.min(call++, replies.length - 1)];
}

async function openDashboard(routes: Parameters<typeof mockApi>[0]) {
  const calls = mockApi({ 'GET /auth/me': signedIn, ...routes });
  const app = renderApp('/');
  await screen.findByRole('heading', { name: 'Welcome, Jane Doe' });
  return { calls, ...app };
}

/** Task data still held in the cache (an empty, disabled query may remain; it holds nothing). */
const cachedTasks = (queryClient: QueryClient) =>
  queryClient
    .getQueriesData({ queryKey: tasksKey })
    .map(([, data]) => data)
    .filter((data) => data !== undefined);

const taskList = () => screen.findByRole('list', { name: 'Tasks' });
const titlesInList = async () =>
  within(await taskList())
    .getAllByRole('listitem')
    .map((item) => item.querySelector('p')?.textContent);

describe('dashboard: task list', () => {
  it("lists the user's tasks with their state", async () => {
    // Three tasks, one done: 33% done vs 67% to do, so mixing the two up would show.
    const call = task('t3', 'Call mum');
    await openDashboard({ 'GET /tasks': { status: 200, body: [milk, report, call] } });

    expect(await titlesInList()).toEqual(['Buy milk', 'Write report', 'Call mum']);
    expect(screen.getByText('Semi-skimmed')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Mark “Buy milk” as done' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Mark “Write report” as not done' })).toBeChecked();
    // The overview is worked out from the same list.
    expect(screen.getByText('1 of 3 tasks completed')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Tasks completed' })).toHaveAttribute(
      'aria-valuenow',
      '33',
    );
  });

  it('says so when there are no tasks yet', async () => {
    await openDashboard({ 'GET /tasks': { status: 200, body: [] } });

    expect(await screen.findByText('No tasks yet')).toBeInTheDocument();
    expect(screen.getByText('Add a task to start tracking your progress.')).toBeInTheDocument();
  });

  it('shows an error with a working Retry when the list fails to load', async () => {
    const { user } = await openDashboard({
      'GET /tasks': inSequence(apiError(503, 'Service Unavailable'), { status: 200, body: [milk] }),
    });

    expect(await screen.findByText('Could not load your tasks.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await titlesInList()).toEqual(['Buy milk']);
    expect(screen.queryByText('Could not load your tasks.')).not.toBeInTheDocument();
  });
});

describe('dashboard: adding a task', () => {
  it('sends the trimmed task, puts it on top and clears the form', async () => {
    const created = task('t3', 'Call the bank');
    const { calls, user } = await openDashboard({
      'GET /tasks': { status: 200, body: [milk] },
      'POST /tasks': { status: 201, body: created },
    });
    await taskList();

    await user.type(screen.getByLabelText('Title'), '  Call the bank  ');
    // The description field opens on request.
    await user.click(screen.getByRole('button', { name: 'Add description' }));
    await user.type(screen.getByLabelText('Description (optional)'), '   ');
    await user.click(screen.getByRole('button', { name: 'Add task' }));

    await waitFor(async () => expect(await titlesInList()).toEqual(['Call the bank', 'Buy milk']));
    // A blank description is sent as "no description".
    expect(calls).toContainEqual({
      request: 'POST /tasks',
      body: { title: 'Call the bank', description: null },
    });
    expect(screen.getByLabelText('Title')).toHaveValue('');
    expect(screen.getByLabelText('Title')).toHaveFocus();
    // Closed again, ready for the next quick add.
    expect(screen.queryByLabelText('Description (optional)')).not.toBeInTheDocument();
    // Updated from the reply, not reloaded.
    expect(calls.filter((c) => c.request === 'GET /tasks')).toHaveLength(1);
  });

  it('checks the title before sending anything', async () => {
    const { calls, user } = await openDashboard({ 'GET /tasks': { status: 200, body: [] } });
    await screen.findByText('No tasks yet');

    await user.click(screen.getByRole('button', { name: 'Add task' }));
    expect(await screen.findByText('Title is required')).toBeInTheDocument();

    // 201 characters, counted like the API counts them (each emoji is one).
    await user.type(screen.getByLabelText('Title'), '😀'.repeat(201));
    expect(await screen.findByText('Title must be at most 200 characters')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Title'), '{Backspace}{Backspace}');
    await waitFor(() =>
      expect(screen.queryByText('Title must be at most 200 characters')).not.toBeInTheDocument(),
    );

    expect(calls.map((c) => c.request)).not.toContain('POST /tasks');
  });

  it("shows the server's error and keeps what was typed", async () => {
    const { user } = await openDashboard({
      'GET /tasks': { status: 200, body: [] },
      'POST /tasks': apiError(400, ['title must be shorter than or equal to 200 characters']),
    });
    await screen.findByText('No tasks yet');

    await user.type(screen.getByLabelText('Title'), 'Call the bank');
    await user.click(screen.getByRole('button', { name: 'Add task' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'title must be shorter than or equal to 200 characters',
    );
    expect(screen.getByLabelText('Title')).toHaveValue('Call the bank');
  });
});

describe('dashboard: changing a task', () => {
  it('marks a task done with the state the server returns', async () => {
    const { calls, user } = await openDashboard({
      'GET /tasks': { status: 200, body: [milk] },
      'PATCH /tasks/t1': { status: 200, body: { ...milk, isCompleted: true } },
    });
    await taskList();

    await user.click(screen.getByRole('checkbox', { name: 'Mark “Buy milk” as done' }));

    expect(
      await screen.findByRole('checkbox', { name: 'Mark “Buy milk” as not done' }),
    ).toBeChecked();
    expect(calls).toContainEqual({ request: 'PATCH /tasks/t1', body: { isCompleted: true } });
  });

  it('edits a task in a dialog and can clear its description', async () => {
    const { calls, user } = await openDashboard({
      'GET /tasks': { status: 200, body: [milk] },
      'PATCH /tasks/t1': (body) => ({ status: 200, body: { ...milk, ...(body as Partial<Task>) } }),
    });
    await taskList();

    await user.click(screen.getByRole('button', { name: 'Edit “Buy milk”' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit task' });
    // Starts from the task's current values.
    expect(within(dialog).getByLabelText('Title')).toHaveValue('Buy milk');
    expect(within(dialog).getByLabelText('Description (optional)')).toHaveValue('Semi-skimmed');

    await user.clear(within(dialog).getByLabelText('Title'));
    await user.type(within(dialog).getByLabelText('Title'), 'Buy oat milk');
    await user.clear(within(dialog).getByLabelText('Description (optional)'));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await titlesInList()).toEqual(['Buy oat milk']);
    expect(screen.queryByText('Semi-skimmed')).not.toBeInTheDocument();
    expect(calls).toContainEqual({
      request: 'PATCH /tasks/t1',
      body: { title: 'Buy oat milk', description: null },
    });
  });

  it('keeps Save disabled until something is changed', async () => {
    const { user } = await openDashboard({ 'GET /tasks': { status: 200, body: [milk] } });
    await taskList();

    await user.click(screen.getByRole('button', { name: 'Edit “Buy milk”' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit task' });
    const save = within(dialog).getByRole('button', { name: 'Save' });
    expect(save).toBeDisabled();

    await user.type(within(dialog).getByLabelText('Title'), 's');
    expect(save).toBeEnabled();

    // Undoing the change counts as no change.
    await user.type(within(dialog).getByLabelText('Title'), '{Backspace}');
    expect(save).toBeDisabled();
  });

  it('sends nothing when the edit only adds surrounding spaces', async () => {
    const { calls, user } = await openDashboard({ 'GET /tasks': { status: 200, body: [milk] } });
    await taskList();

    await user.click(screen.getByRole('button', { name: 'Edit “Buy milk”' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit task' });
    await user.type(within(dialog).getByLabelText('Title'), '  ');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(calls.map((c) => c.request)).not.toContain('PATCH /tasks/t1');
    expect(await titlesInList()).toEqual(['Buy milk']);
  });

  it('cancelling the edit dialog sends nothing', async () => {
    const { calls, user } = await openDashboard({ 'GET /tasks': { status: 200, body: [milk] } });
    await taskList();

    await user.click(screen.getByRole('button', { name: 'Edit “Buy milk”' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit task' });
    await user.type(within(dialog).getByLabelText('Title'), ' changed');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await titlesInList()).toEqual(['Buy milk']);
    expect(calls.map((c) => c.request)).not.toContain('PATCH /tasks/t1');
  });
});

describe('dashboard: deleting a task', () => {
  it('asks for confirmation, then deletes', async () => {
    const { calls, user } = await openDashboard({
      'GET /tasks': { status: 200, body: [milk, report] },
      'DELETE /tasks/t1': { status: 204 },
    });
    await taskList();

    await user.click(screen.getByRole('button', { name: 'Delete “Buy milk”' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete task?' });
    expect(dialog).toHaveTextContent('“Buy milk” will be permanently deleted.');
    expect(calls.map((c) => c.request)).not.toContain('DELETE /tasks/t1');

    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(async () => expect(await titlesInList()).toEqual(['Write report']));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(calls.map((c) => c.request)).toContain('DELETE /tasks/t1');
  });

  it('reloads the list when the task was already deleted elsewhere (404)', async () => {
    const { user } = await openDashboard({
      'GET /tasks': inSequence(
        { status: 200, body: [milk, report] },
        { status: 200, body: [report] },
      ),
      'DELETE /tasks/t1': apiError(404, 'Task not found', 'Not Found'),
    });
    await taskList();

    await user.click(screen.getByRole('button', { name: 'Delete “Buy milk”' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete task?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    // The reloaded list no longer has the task, so its row (and the dialog) go away,
    // and the list says why.
    await waitFor(async () => expect(await titlesInList()).toEqual(['Write report']));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(goneNotice('Buy milk'));
  });
});

const goneNotice = (title: string) =>
  `“${title}” no longer exists. It was deleted somewhere else, for example in another tab.`;

describe('dashboard: a task deleted elsewhere (404)', () => {
  // Another tab deleted "Buy milk": changes to it get a 404 and the reloaded list lacks it.
  // A function, so each test gets its own reply sequence.
  const deletedElsewhere = () => ({
    'GET /tasks': inSequence(
      { status: 200, body: [milk, report] },
      { status: 200, body: [report] },
    ),
    'PATCH /tasks/t1': apiError(404, 'Task not found', 'Not Found'),
  });

  it('explains why the task vanished after saving an edit', async () => {
    const { user } = await openDashboard(deletedElsewhere());
    await taskList();

    await user.click(screen.getByRole('button', { name: 'Edit “Buy milk”' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit task' });
    await user.type(within(dialog).getByLabelText('Title'), ' and bread');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(async () => expect(await titlesInList()).toEqual(['Write report']));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(goneNotice('Buy milk'));
  });

  it('explains why the task vanished after ticking it, and the notice can be dismissed', async () => {
    const { user } = await openDashboard(deletedElsewhere());
    await taskList();

    await user.click(screen.getByRole('checkbox', { name: 'Mark “Buy milk” as done' }));

    await waitFor(async () => expect(await titlesInList()).toEqual(['Write report']));
    const notice = screen.getByRole('alert');
    expect(notice).toHaveTextContent(goneNotice('Buy milk'));

    await user.click(within(notice).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows no such notice for other failures', async () => {
    const { user } = await openDashboard({
      'GET /tasks': { status: 200, body: [milk] },
      'PATCH /tasks/t1': apiError(500, 'Internal server error'),
    });
    await taskList();

    await user.click(screen.getByRole('checkbox', { name: 'Mark “Buy milk” as done' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not update the task.');
    expect(screen.queryByText(/no longer exists/)).not.toBeInTheDocument();
  });
});

describe('dashboard: session', () => {
  it('signs out: clears the cookie, forgets the tasks and goes to the sign-in page', async () => {
    const { calls, user, router, queryClient } = await openDashboard({
      'GET /tasks': { status: 200, body: [milk] },
      'POST /auth/signout': { status: 204 },
    });
    await taskList();

    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/signin');
    // Nothing is fetched again once signed out, and the tasks are gone from memory.
    const requests = calls.map((c) => c.request);
    expect(requests.slice(requests.indexOf('POST /auth/signout'))).toEqual(['POST /auth/signout']);
    expect(cachedTasks(queryClient)).toEqual([]);
  });

  it('stays signed in and says so when signing out fails', async () => {
    const { user, router } = await openDashboard({
      'GET /tasks': { status: 200, body: [milk] },
      'POST /auth/signout': apiError(503, 'Service Unavailable'),
    });
    await taskList();

    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not sign out.');
    expect(router.state.location.pathname).toBe('/');
  });

  it('goes to the sign-in page when the session has expired (401 from the API)', async () => {
    const { router, queryClient } = await openDashboard({
      'GET /tasks': apiError(401, 'Unauthorized', 'Unauthorized'),
    });

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/signin');
    expect(cachedTasks(queryClient)).toEqual([]);
  });
});

describe('dashboard: when a change fails', () => {
  it('shows a failed toggle on the task and keeps its state', async () => {
    const { user } = await openDashboard({
      'GET /tasks': { status: 200, body: [milk] },
      'PATCH /tasks/t1': apiError(500, 'Internal server error'),
    });
    await taskList();

    await user.click(screen.getByRole('checkbox', { name: 'Mark “Buy milk” as done' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not update the task. Internal server error',
    );
    expect(screen.getByRole('checkbox', { name: 'Mark “Buy milk” as done' })).not.toBeChecked();
  });

  it('disables a checkbox while its change is being saved', async () => {
    // Browsers don't deliver clicks or key presses to a disabled control, so this is what
    // stops a quick double click from sending a second, conflicting update.
    let release = () => {};
    const { calls, user } = await openDashboard({
      'GET /tasks': { status: 200, body: [milk] },
      'PATCH /tasks/t1': () =>
        new Promise<Reply>((resolve) => {
          release = () => resolve({ status: 200, body: { ...milk, isCompleted: true } });
        }),
    });
    await taskList();

    await user.click(screen.getByRole('checkbox', { name: 'Mark “Buy milk” as done' }));
    await waitFor(() =>
      expect(screen.getByRole('checkbox', { name: 'Mark “Buy milk” as done' })).toBeDisabled(),
    );

    release();
    // The list updates from the reply just before the checkbox is enabled again.
    await waitFor(() =>
      expect(screen.getByRole('checkbox', { name: 'Mark “Buy milk” as not done' })).toBeEnabled(),
    );
    expect(calls.filter((c) => c.request === 'PATCH /tasks/t1')).toHaveLength(1);
  });

  it('keeps the edit dialog open with the error, so nothing typed is lost', async () => {
    const { user } = await openDashboard({
      'GET /tasks': { status: 200, body: [milk] },
      'PATCH /tasks/t1': apiError(500, 'Internal server error'),
    });
    await taskList();

    await user.click(screen.getByRole('button', { name: 'Edit “Buy milk”' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit task' });
    await user.type(within(dialog).getByLabelText('Title'), ' and bread');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Internal server error');
    expect(within(dialog).getByLabelText('Title')).toHaveValue('Buy milk and bread');
  });

  it('checks the edited title before sending anything', async () => {
    const { calls, user } = await openDashboard({ 'GET /tasks': { status: 200, body: [milk] } });
    await taskList();

    await user.click(screen.getByRole('button', { name: 'Edit “Buy milk”' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit task' });
    await user.clear(within(dialog).getByLabelText('Title'));
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(await within(dialog).findByText('Title is required')).toBeInTheDocument();
    expect(calls.map((c) => c.request)).not.toContain('PATCH /tasks/t1');
  });

  it('keeps the task and says why when deleting fails', async () => {
    const { user } = await openDashboard({
      'GET /tasks': { status: 200, body: [milk] },
      'DELETE /tasks/t1': apiError(500, 'Internal server error'),
    });
    await taskList();

    await user.click(screen.getByRole('button', { name: 'Delete “Buy milk”' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete task?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Internal server error');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await titlesInList()).toEqual(['Buy milk']);
  });

  it('goes to the sign-in page when the session expires during a change', async () => {
    // A 401 on a change (not a load) goes through the mutation cache's handler.
    const { user, router, queryClient } = await openDashboard({
      'GET /tasks': { status: 200, body: [milk] },
      'PATCH /tasks/t1': apiError(401, 'Unauthorized', 'Unauthorized'),
    });
    await taskList();

    await user.click(screen.getByRole('checkbox', { name: 'Mark “Buy milk” as done' }));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/signin');
    expect(cachedTasks(queryClient)).toEqual([]);
  });
});

describe('dashboard: layout', () => {
  it('shows the sidebar with the user and a working Sign out on wide screens', async () => {
    // jsdom has no media queries; report every query (e.g. "min-width: 900px") as matching.
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }));
    const { user, router } = await openDashboard({
      'GET /tasks': { status: 200, body: [milk] },
      'POST /auth/signout': { status: 204 },
    });

    const sidebar = screen.getByRole('complementary');
    expect(within(sidebar).getByText('Jane Doe')).toBeInTheDocument();
    expect(within(sidebar).getByText('jane@example.com')).toBeInTheDocument();
    expect(within(sidebar).getByRole('link', { name: 'Tasks' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    // Only one layout is rendered, so there is exactly one Sign out button.
    expect(screen.getAllByRole('button', { name: 'Sign out' })).toHaveLength(1);

    await user.click(within(sidebar).getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/signin');
  });
});
