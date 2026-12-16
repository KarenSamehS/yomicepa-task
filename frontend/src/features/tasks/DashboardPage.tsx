import { Alert, Button, Stack, Typography } from '@mui/material';
import { useCurrentUser, useSignOut } from '../auth/hooks';
import { errorMessage } from '../../lib/error-message';
import { NewTaskForm } from './NewTaskForm';
import { TaskList } from './TaskList';

export function DashboardPage() {
  // Always set here: RequireAuth only renders this page for a signed-in user.
  const { data: user } = useCurrentUser();
  const signOut = useSignOut();

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}
      >
        <Typography variant="h5" component="h1" sx={{ wordBreak: 'break-word' }}>
          Welcome, {user?.fullName}
        </Typography>
        <Button variant="outlined" onClick={() => signOut.mutate()} disabled={signOut.isPending}>
          {signOut.isPending ? 'Signing out…' : 'Sign out'}
        </Button>
      </Stack>
      {signOut.isError && (
        <Alert severity="error">Could not sign out. {errorMessage(signOut.error)}</Alert>
      )}
      <NewTaskForm />
      <TaskList />
    </Stack>
  );
}
