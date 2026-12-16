import { Box, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { useCurrentUser } from '../auth/hooks';
import { formatLongDate } from '../../lib/format-date';
import { TaskList } from './TaskList';
import { TaskOverview } from './TaskOverview';

export function DashboardPage() {
  // Always set here: RequireAuth only renders this page for a signed-in user.
  const { data: user } = useCurrentUser();
  // Read once when the page opens: reading the clock during every render isn't pure.
  const [today] = useState(() => formatLongDate(new Date()));

  return (
    <Stack spacing={3}>
      <Box component="header">
        <Typography variant="h4" component="h1" sx={{ wordBreak: 'break-word' }}>
          Welcome, {user?.fullName}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          {today}
        </Typography>
      </Box>
      <TaskOverview />
      <TaskList />
    </Stack>
  );
}
