import AddRounded from '@mui/icons-material/AddRounded';
import NotesRounded from '@mui/icons-material/NotesRounded';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, InputAdornment, Stack, TextField } from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormError } from '../../components/FormError';
import { errorMessage } from '../../lib/error-message';
import { useCreateTask } from './hooks';
import { taskSchema, type TaskFormInput, type TaskFormValues } from './schemas';

/**
 * The quick-add row at the top of the list: a title, and a description only when asked for.
 * The fields have no visible label (the placeholder and the "Tasks" heading say what they
 * are), so they carry accessible names instead.
 */
export function NewTaskForm() {
  const createTask = useCreateTask();
  const [showDescription, setShowDescription] = useState(false);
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
      setShowDescription(false);
    } catch (error) {
      setError('root.server', { message: errorMessage(error) });
    }
  });

  return (
    <Box
      component="form"
      onSubmit={(e) => void onSubmit(e)}
      noValidate
      sx={{ px: { xs: 2, sm: 3 }, pt: 1, pb: 2, borderBottom: 1, borderColor: 'divider' }}
    >
      <FormError message={errors.root?.server?.message} />
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{ alignItems: { sm: 'flex-start' } }}
      >
        <TextField
          placeholder="What needs to be done?"
          {...register('title')}
          error={!!errors.title}
          helperText={errors.title?.message}
          slotProps={{
            htmlInput: { 'aria-label': 'Title' },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <AddRounded fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
        <Button
          type="submit"
          variant="contained"
          disabled={isSubmitting}
          sx={{ flexShrink: 0, minHeight: 42 }}
        >
          {isSubmitting ? 'Adding…' : 'Add task'}
        </Button>
      </Stack>
      {showDescription || errors.description ? (
        <TextField
          placeholder="Add details (optional)"
          multiline
          minRows={2}
          autoFocus
          {...register('description')}
          error={!!errors.description}
          helperText={errors.description?.message}
          slotProps={{ htmlInput: { 'aria-label': 'Description (optional)' } }}
          sx={{ mt: 1.5 }}
        />
      ) : (
        <Button
          size="small"
          startIcon={<NotesRounded fontSize="small" />}
          onClick={() => setShowDescription(true)}
          sx={{ mt: 1, ml: -1, color: 'text.secondary' }}
        >
          Add description
        </Button>
      )}
    </Box>
  );
}
