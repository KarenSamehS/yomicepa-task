import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack } from '@mui/material';
import { useForm } from 'react-hook-form';
import { FormError } from '../../components/FormError';
import { errorMessage } from '../../lib/error-message';
import type { Task } from './api';
import { useUpdateTask } from './hooks';
import { taskSchema, type TaskFormInput, type TaskFormValues } from './schemas';
import { TaskFields } from './TaskFields';

interface EditTaskDialogProps {
  task: Task;
  onClose: () => void;
}

/** Mounted only while open, so the form always starts from the task's current values. */
export function EditTaskDialog({ task, onClose }: EditTaskDialogProps) {
  const updateTask = useUpdateTask();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormInput, unknown, TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: { title: task.title, description: task.description ?? '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await updateTask.mutateAsync({ id: task.id, changes: values });
      onClose();
    } catch (error) {
      setError('root.server', { message: errorMessage(error) });
    }
  });

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="edit-task-title">
      <form onSubmit={(e) => void onSubmit(e)} noValidate>
        <DialogTitle id="edit-task-title">Edit task</DialogTitle>
        <DialogContent>
          <FormError message={errors.root?.server?.message} />
          {/* Top padding keeps the first field's floating label clear of the title. */}
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TaskFields register={register} errors={errors} autoFocus />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Saving…' : 'Save'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
