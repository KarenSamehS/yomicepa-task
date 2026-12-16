import { Alert, Box, Button, CircularProgress, List, Paper, Typography } from '@mui/material';
import { useTasks } from './hooks';
import { TaskItem } from './TaskItem';

export function TaskList() {
  const { data: tasks, isError, refetch } = useTasks();

  // Also shown above a list that loaded before but failed to refresh.
  const loadError = isError && (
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
  );

  if (!tasks) {
    return (
      loadError || (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress aria-label="Loading tasks" />
        </Box>
      )
    );
  }

  const doneCount = tasks.filter((task) => task.isCompleted).length;

  return (
    <Box>
      {loadError}
      <Typography variant="h6" component="h2" sx={{ mb: 1 }}>
        Your tasks
        {tasks.length > 0 && (
          <Typography component="span" color="text.secondary" sx={{ ml: 1 }}>
            {doneCount} of {tasks.length} done
          </Typography>
        )}
      </Typography>
      {tasks.length === 0 ? (
        <Typography color="text.secondary">No tasks yet. Add your first one above.</Typography>
      ) : (
        <Paper variant="outlined">
          <List disablePadding aria-label="Tasks">
            {tasks.map((task) => (
              <TaskItem key={task.id} task={task} />
            ))}
          </List>
        </Paper>
      )}
    </Box>
  );
}
