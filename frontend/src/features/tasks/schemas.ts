import { z } from 'zod';
import { characterCount } from '../../lib/text';

/** Mirrors backend/src/tasks/task.constants.ts; the server stays the authority. */
export const TASK_TITLE_MAX_LENGTH = 200;
export const TASK_DESCRIPTION_MAX_LENGTH = 2000;

/** The add and edit forms. Values are trimmed like the API trims them. */
export const taskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Title is required')
    .refine((v) => characterCount(v) <= TASK_TITLE_MAX_LENGTH, {
      message: `Title must be at most ${TASK_TITLE_MAX_LENGTH} characters`,
    }),
  description: z
    .string()
    .trim()
    .refine((v) => characterCount(v) <= TASK_DESCRIPTION_MAX_LENGTH, {
      message: `Description must be at most ${TASK_DESCRIPTION_MAX_LENGTH} characters`,
    })
    // An empty field means "no description": sent as null, which also clears it on edit.
    .transform((v) => (v === '' ? null : v)),
});

/** What the form fields hold (strings) and what is sent (description may be null). */
export type TaskFormInput = z.input<typeof taskSchema>;
export type TaskFormValues = z.output<typeof taskSchema>;
