import { Typography } from '@mui/material';
import { useCurrentUser } from '../features/auth/hooks';

// Replaced by the real dashboard (task list, sign-out) in Phase 9.
export function DashboardPlaceholder() {
  const { data: user } = useCurrentUser();
  return (
    <Typography variant="h5" component="h1">
      Welcome, {user?.fullName}
    </Typography>
  );
}
