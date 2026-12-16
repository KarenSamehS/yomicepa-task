import { Alert, Box, Button, Card, CircularProgress, Stack } from '@mui/material';
import { Navigate, Outlet, useLocation } from 'react-router';
import { BrandMark } from '../../components/BrandMark';
import { CenteredPage } from '../../components/CenteredPage';
import { useCurrentUser } from './hooks';

/** Where a signed-out user was going, so sign-in can send them back there. */
export interface RedirectState {
  from?: string;
}

function FullPageSpinner() {
  return (
    <CenteredPage>
      <Stack spacing={3} sx={{ alignItems: 'center' }}>
        <BrandMark size={40} />
        <CircularProgress aria-label="Loading" size={24} thickness={5} />
      </Stack>
    </CenteredPage>
  );
}

/** Renders its child routes only for a signed-in user; others go to the sign-in page. */
export function RequireAuth() {
  const { data: user, isPending, isError, refetch } = useCurrentUser();
  const location = useLocation();

  if (isPending) return <FullPageSpinner />;

  if (isError) {
    // Not a 401 (that resolves to null): the API is down or failing. Don't pretend the
    // user is signed out; let them retry.
    return (
      <CenteredPage>
        <Card sx={{ p: 3 }}>
          <Box sx={{ mb: 2 }}>
            <BrandMark />
          </Box>
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={() => void refetch()}>
                Retry
              </Button>
            }
          >
            Could not reach the server. Please try again.
          </Alert>
        </Card>
      </CenteredPage>
    );
  }

  if (!user) {
    const state: RedirectState = { from: location.pathname + location.search };
    return <Navigate to="/signin" replace state={state} />;
  }

  return <Outlet />;
}

/** Sign-in and sign-up pages: a signed-in user is sent on to the app instead. */
export function GuestOnly() {
  const { data: user, isPending } = useCurrentUser();
  const location = useLocation();

  if (isPending) return <FullPageSpinner />;

  if (user) {
    const from = (location.state as RedirectState | null)?.from;
    return <Navigate to={from ?? '/'} replace />;
  }

  // Also shown when /auth/me failed for another reason: the form will report the
  // error itself if the server is still unreachable on submit.
  return <Outlet />;
}
