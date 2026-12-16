import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Stack, TextField } from '@mui/material';
import { useForm, type FieldError } from 'react-hook-form';
import { ApiError } from '../../lib/api-client';
import { FormError } from '../../components/FormError';
import { errorMessage } from '../../lib/error-message';
import { AuthLayout, PasswordField } from './components';
import { useSignUp } from './hooks';
import { PASSWORD_HINT, signUpSchema, type SignUpValues } from './schemas';

/** Every broken password rule, one per line, rather than only the first. */
function passwordHelperText(error: FieldError | undefined): string | undefined {
  if (!error) return undefined;
  const all = Object.values(error.types ?? {})
    .flat()
    .filter((message): message is string => typeof message === 'string');
  return all.length > 0 ? all.join('\n') : error.message;
}

export function SignUpPage() {
  const signUp = useSignUp();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    // Default modes: validate on first submit, then live while fixing. Validating on blur
    // flagged the auto-focused name as soon as the user clicked anything else.
    // Collect every failed rule per field (errors.password.types), not only the first.
    criteriaMode: 'all',
    defaultValues: { fullName: '', email: '', password: '' },
  });

  // On success the user is stored and GuestOnly redirects to the dashboard.
  const onSubmit = handleSubmit(async (values) => {
    try {
      await signUp.mutateAsync(values);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setError('email', { message: 'This email is already registered' }, { shouldFocus: true });
      } else {
        setError('root.server', { message: errorMessage(error) });
      }
    }
  });

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start organizing your work in under a minute."
      footer={{ text: 'Already have an account?', linkText: 'Sign in', to: '/signin' }}
    >
      <form onSubmit={(e) => void onSubmit(e)} noValidate>
        <FormError message={errors.root?.server?.message} />
        <Stack spacing={2}>
          <TextField
            label="Full name"
            autoComplete="name"
            autoFocus
            {...register('fullName')}
            error={!!errors.fullName}
            helperText={errors.fullName?.message}
          />
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            {...register('email')}
            error={!!errors.email}
            helperText={errors.email?.message}
          />
          <PasswordField
            label="Password"
            autoComplete="new-password"
            {...register('password')}
            error={!!errors.password}
            helperText={passwordHelperText(errors.password) ?? PASSWORD_HINT}
          />
          <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </Button>
        </Stack>
      </form>
    </AuthLayout>
  );
}
