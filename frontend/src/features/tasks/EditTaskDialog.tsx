import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack } from '@mui/material';
import { useForm } from 'react-hook-form';
import { FormError } from '../../components/FormError';
import { errorMessage } from '../../lib/error-message';
import type { Task } from './api';
import { isTaskGone, useUpdateTask } from './hooks';
import { taskSchema, type TaskFormInput, type TaskFormValues } from './schemas';
import { TaskFields } from './TaskFields';

interface EditTaskDialogProps {
  task: Task;
  onClose: () => void;
  onGone: (task: Task) => void;
}

/** Mounted only while open, so the form always starts from the task's current values. */
export function EditTaskDialog({ task, onClose, onGone }: EditTaskDialogProps) {
  const updateTask = useUpdateTask();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<TaskFormInput, unknown, TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: { title: task.title, description: task.description ?? '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    // Edits that only add or remove surrounding spaces leave the task as it is once trimmed,
    // so there is nothing to save.
    if (values.title === task.title && values.description === task.description) {
      onClose();
      return;
    }
    try {
      await updateTask.mutateAsync({ id: task.id, changes: values });
      onClose();
    } catch (error) {
      // The reloaded list drops the task and this dialog with it, so the list explains why.
      if (isTaskGone(error)) onGone(task);
      setError('root.server', { message: errorMessage(error) });
    }
  });

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="edit-task-title">
      <form onSubmit={(e) => void onSubmit(e)} noValidate>
        <DialogTitle id="edit-task-title">Edit task</DialogTitle>
        <DialogContent>
          <FormError message={errors.root?.server?.message} />
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            <TaskFields register={register} errors={errors} autoFocus />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" onClick={onClose}>
            Cancel
          </Button>
          {/* Disabled until a field differs from the task (typing a change and undoing it
              counts as no change). A disabled submit button also stops Enter from submitting. */}
          <Button type="submit" variant="contained" disabled={!isDirty || isSubmitting}>
            {isSubmitting ? 'Saving…' : 'Save'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
