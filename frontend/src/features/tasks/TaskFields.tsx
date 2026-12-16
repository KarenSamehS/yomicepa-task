import { TextField } from '@mui/material';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import type { TaskFormInput } from './schemas';

interface TaskFieldsProps {
  register: UseFormRegister<TaskFormInput>;
  errors: FieldErrors<TaskFormInput>;
  autoFocus?: boolean;
}

/** Title and description inputs, shared by the add form and the edit dialog. */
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
        multiline
        minRows={2}
        {...register('description')}
        error={!!errors.description}
        helperText={errors.description?.message}
      />
    </>
  );
}
