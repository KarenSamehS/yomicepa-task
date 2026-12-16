import { Box, Card, LinearProgress, Skeleton, Stack, Typography } from '@mui/material';
import { useTasks } from './hooks';

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Box sx={{ minWidth: 72 }}>
      <Typography component="dt" variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography component="dd" variant="h5" sx={{ m: 0, fontVariantNumeric: 'tabular-nums' }}>
        {value}
      </Typography>
    </Box>
  );
}

/** Progress and counts, worked out from the same task list the list below shows. */
export function TaskOverview() {
  const { data: tasks, isError } = useTasks();

  // A failed load is reported once, by the task list.
  if (isError && !tasks) return null;

  if (!tasks) {
    return (
      <Card sx={{ p: { xs: 2.5, sm: 3 } }} aria-hidden>
        <Skeleton width={90} />
        <Skeleton width="40%" height={40} />
        <Skeleton variant="rounded" height={8} sx={{ mt: 1 }} />
      </Card>
    );
  }

  const total = tasks.length;
  const completed = tasks.filter((task) => task.isCompleted).length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  return (
    <Card component="section" aria-labelledby="overview-heading" sx={{ p: { xs: 2.5, sm: 3 } }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={{ xs: 3, sm: 5 }}
        sx={{ alignItems: { sm: 'center' } }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            id="overview-heading"
            component="h2"
            variant="overline"
            color="text.secondary"
          >
            Progress
          </Typography>
          <Typography variant="h4" component="p" sx={{ fontVariantNumeric: 'tabular-nums' }}>
            {percent}%
          </Typography>
          <LinearProgress
            variant="determinate"
            value={percent}
            aria-label="Tasks completed"
            sx={{ mt: 1.5, mb: 1 }}
          />
          <Typography variant="body2" color="text.secondary">
            {total === 0
              ? 'Add a task to start tracking your progress.'
              : `${completed} of ${total} ${total === 1 ? 'task' : 'tasks'} completed`}
          </Typography>
        </Box>
        <Stack
          component="dl"
          direction="row"
          spacing={3}
          sx={{
            m: 0,
            pl: { sm: 5 },
            borderLeft: { sm: 1 },
            borderColor: { sm: 'divider' },
          }}
        >
          <Stat label="Total" value={total} />
          <Stat label="To do" value={total - completed} />
          <Stat label="Completed" value={completed} />
        </Stack>
      </Stack>
    </Card>
  );
}
