import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Stack, TextField } from '@mui/material';
import { useForm } from 'react-hook-form';
import { FormError } from '../../components/FormError';
import { errorMessage } from '../../lib/error-message';
import { AuthLayout, PasswordField } from './components';
import { useSignIn } from './hooks';
import { signInSchema, type SignInValues } from './schemas';

export function SignInPage() {
  const signIn = useSignIn();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    // Default modes: validate on first submit, then live while fixing. Validating on blur
    // flagged the auto-focused email as soon as the user clicked anything else.
    defaultValues: { email: '', password: '' },
  });

  // On success the user is stored and GuestOnly redirects to where they were going.
  const onSubmit = handleSubmit(async (values) => {
    try {
      await signIn.mutateAsync(values);
    } catch (error) {
      // "Invalid email or password" (401), "Too many attempts" (429), server unreachable...
      // The API deliberately doesn't say which field was wrong, so neither do we.
      setError('root.server', { message: errorMessage(error) });
    }
  });

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Welcome back. Sign in to get to your tasks."
      footer={{ text: "Don't have an account?", linkText: 'Create one', to: '/signup' }}
    >
      <form onSubmit={(e) => void onSubmit(e)} noValidate>
        <FormError message={errors.root?.server?.message} />
        <Stack spacing={2}>
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            autoFocus
            {...register('email')}
            error={!!errors.email}
            helperText={errors.email?.message}
          />
          <PasswordField
            label="Password"
            autoComplete="current-password"
            {...register('password')}
            error={!!errors.password}
            helperText={errors.password?.message}
          />
          <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </Button>
        </Stack>
      </form>
    </AuthLayout>
  );
}
