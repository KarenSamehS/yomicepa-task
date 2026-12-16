import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../../lib/api-client';
import { useCurrentUser } from '../auth/hooks';
import { tasksApi, type NewTask, type Task, type TaskChanges } from './api';

/** Prefix of every task list in the cache; each list is keyed by its owner, see useTasks. */
export const tasksKey = ['tasks'] as const;

/**
 * The signed-in user's tasks. Keyed by user id and only enabled while someone is signed in,
 * so one user's tasks can never be shown to another, and a dashboard that renders once more
 * while signing out can't fetch the list again.
 */
export function useTasks() {
  const { data: user } = useCurrentUser();
  return useQuery({
    queryKey: [...tasksKey, user?.id],
    queryFn: tasksApi.list,
    enabled: !!user,
  });
}

/**
 * A change to one task. On success the cached list is updated from the server's reply, so no
 * refetch is needed. Not optimistic: the screen changes only once the server has accepted it.
 */
function useTaskMutation<TVariables, TData>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  applyToList: (tasks: Task[], data: TData, variables: TVariables) => Task[],
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (data, variables) => {
      queryClient.setQueriesData<Task[]>({ queryKey: tasksKey }, (tasks) =>
        tasks && applyToList(tasks, data, variables),
      );
    },
    onError: () => {
      // After a failure the list may be out of date: a 404 means the task was deleted elsewhere
      // (another tab), and a lost response may hide a change the server did make. Reload it
      // (not awaited, so the error is shown right away).
      void queryClient.invalidateQueries({ queryKey: tasksKey });
    },
  });
}

/**
 * True when a change failed because the task no longer exists, for example because it was
 * deleted in another tab. The API answers 404 for that (and for another user's task, which
 * this app never asks about).
 */
export const isTaskGone = (error: unknown) => error instanceof ApiError && error.status === 404;

/** The list is newest first, so a new task goes on top. */
export const useCreateTask = () =>
  useTaskMutation((task: NewTask) => tasksApi.create(task), (tasks, created) => [created, ...tasks]);

export const useUpdateTask = () =>
  useTaskMutation(
    ({ id, changes }: { id: string; changes: TaskChanges }) => tasksApi.update(id, changes),
    (tasks, updated) => tasks.map((task) => (task.id === updated.id ? updated : task)),
  );

export const useDeleteTask = () =>
  useTaskMutation(
    (id: string) => tasksApi.remove(id),
    (tasks, _data, id) => tasks.filter((task) => task.id !== id),
  );
