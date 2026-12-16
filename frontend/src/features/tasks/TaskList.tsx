import TaskAltRounded from '@mui/icons-material/TaskAltRounded';
import { Alert, Box, Button, Card, List, Skeleton, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import type { Task } from './api';
import { EmptyState } from '../../components/EmptyState';
import { VisuallyHidden } from '../../components/VisuallyHidden';
import { useTasks } from './hooks';
import { NewTaskForm } from './NewTaskForm';
import { TaskItem } from './TaskItem';

/** Placeholder rows in the shape of real ones while the list loads. */
function LoadingRows() {
  return (
    <Box role="status" sx={{ px: { xs: 2, sm: 3 }, py: 1 }}>
      <VisuallyHidden>Loading tasks</VisuallyHidden>
      {[60, 45, 70].map((width) => (
        <Stack
          key={width}
          direction="row"
          spacing={1.5}
          sx={{ py: 1.5, alignItems: 'center' }}
          aria-hidden
        >
          <Skeleton variant="circular" width={20} height={20} />
          <Skeleton width={`${width}%`} />
        </Stack>
      ))}
    </Box>
  );
}

export function TaskList() {
  const { data: tasks, isError, refetch } = useTasks();
  // A task that was deleted elsewhere (e.g. another tab) while the user changed it. Its row and
  // any open dialog disappear when the list reloads, so the explanation is shown here instead.
  const [goneTitle, setGoneTitle] = useState<string | null>(null);
  const onGone = (task: Task) => setGoneTitle(task.title);

  const goneNotice = goneTitle !== null && (
    <Box sx={{ px: { xs: 2, sm: 3 }, pt: 2 }}>
      <Alert severity="info" onClose={() => setGoneTitle(null)} sx={{ wordBreak: 'break-word' }}>
        “{goneTitle}” no longer exists. It was deleted somewhere else, for example in another tab.
      </Alert>
    </Box>
  );

  // Also shown above a list that loaded before but failed to refresh.
  const loadError = isError && (
    <Box sx={{ px: { xs: 2, sm: 3 }, pt: 2 }}>
      <Alert
        severity="error"
        action={
          <Button color="inherit" size="small" onClick={() => void refetch()}>
            Retry
          </Button>
        }
      >
        Could not load your tasks.
      </Alert>
    </Box>
  );

  let content;
  if (!tasks) {
    content = loadError || <LoadingRows />;
  } else if (tasks.length === 0) {
    content = (
      <>
        {loadError}
        <EmptyState
          icon={<TaskAltRounded />}
          title="No tasks yet"
          description="Add your first task above. It will show up here, along with everything you add after it."
        />
      </>
    );
  } else {
    content = (
      <>
        {loadError}
        <List disablePadding aria-label="Tasks">
          {tasks.map((task) => (
            <TaskItem key={task.id} task={task} onGone={onGone} />
          ))}
        </List>
      </>
    );
  }

  return (
    <Card component="section" aria-labelledby="tasks-heading">
      <Box sx={{ px: { xs: 2, sm: 3 }, pt: 2.5, pb: 1 }}>
        <Typography id="tasks-heading" variant="h6" component="h2">
          Tasks
        </Typography>
      </Box>
      <NewTaskForm />
      {goneNotice}
      {content}
    </Card>
  );
}
