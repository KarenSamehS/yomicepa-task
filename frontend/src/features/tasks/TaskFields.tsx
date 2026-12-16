import { TextField } from '@mui/material';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import type { TaskFormInput } from './schemas';

interface TaskFieldsProps {
  register: UseFormRegister<TaskFormInput>;
  errors: FieldErrors<TaskFormInput>;
  autoFocus?: boolean;
}

/** Title and description with visible labels, for the edit dialog. */
export function TaskFields({ register, errors, autoFocus }: TaskFieldsProps) {
  return (
    <>
      <TextField
        label="Title"
        autoFocus={autoFocus}
        {...register('title')}
        error={!!errors.title}
        helperText={errors.title?.message}
      />
      <TextField
        label="Description (optional)"
        placeholder="Add details"
        multiline
        minRows={3}
        {...register('description')}
        error={!!errors.description}
        helperText={errors.description?.message}
      />
    </>
  );
}
