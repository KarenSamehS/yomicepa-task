import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Paper, Stack, Typography } from '@mui/material';
import { useForm } from 'react-hook-form';
import { FormError } from '../../components/FormError';
import { errorMessage } from '../../lib/error-message';
import { useCreateTask } from './hooks';
import { taskSchema, type TaskFormInput, type TaskFormValues } from './schemas';
import { TaskFields } from './TaskFields';

export function NewTaskForm() {
  const createTask = useCreateTask();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormInput, unknown, TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: { title: '', description: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await createTask.mutateAsync(values);
      // Ready for the next task. Focus first: reset() forgets the inputs until the next
      // render, so setFocus after it would find nothing to focus.
      setFocus('title');
      reset();
    } catch (error) {
      setError('root.server', { message: errorMessage(error) });
    }
  });

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
      <Typography variant="h6" component="h2" sx={{ mb: 2 }}>
        Add a task
      </Typography>
      <form onSubmit={(e) => void onSubmit(e)} noValidate>
        <FormError message={errors.root?.server?.message} />
        <Stack spacing={2}>
          <TaskFields register={register} errors={errors} />
          <Button type="submit" variant="contained" disabled={isSubmitting} sx={{ alignSelf: 'flex-start' }}>
            {isSubmitting ? 'Adding…' : 'Add task'}
          </Button>
        </Stack>
      </form>
    </Paper>
  );
}
