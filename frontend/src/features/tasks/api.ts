import { api } from '../../lib/api-client';

/** A task as the API returns it (dates are ISO strings in JSON). */
export interface Task {
  id: string;
  title: string;
  description: string | null;
  isCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NewTask {
  title: string;
  description: string | null;
}

/** A partial update: only the fields given are changed. `description: null` clears it. */
export type TaskChanges = Partial<NewTask & { isCompleted: boolean }>;

export const tasksApi = {
  /** The signed-in user's tasks, newest first. */
  list: () => api.get<Task[]>('/tasks'),
  create: (task: NewTask) => api.post<Task>('/tasks', task),
  update: (id: string, changes: TaskChanges) => api.patch<Task>(`/tasks/${id}`, changes),
  remove: (id: string) => api.delete(`/tasks/${id}`),
};
