import { Alert, Box, Button, Checkbox, ListItem, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { errorMessage } from '../../lib/error-message';
import type { Task } from './api';
import { DeleteTaskDialog } from './DeleteTaskDialog';
import { EditTaskDialog } from './EditTaskDialog';
import { useUpdateTask } from './hooks';

export function TaskItem({ task }: { task: Task }) {
  const updateTask = useUpdateTask();
  const [openDialog, setOpenDialog] = useState<'edit' | 'delete' | null>(null);
  const closeDialog = () => setOpenDialog(null);

  const toggle = () =>
    updateTask.mutate({ id: task.id, changes: { isCompleted: !task.isCompleted } });

  return (
    <ListItem divider sx={{ display: 'block', py: 1.5 }}>
      {/* useFlexGap: space items with CSS gap. Stack's default spacing resets its children's
          margins, which would cancel the checkbox's negative top margin below. */}
      <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'flex-start' }}>
        <Checkbox
          checked={task.isCompleted}
          onChange={toggle}
          // Disabled while saving, so quick double clicks don't send conflicting updates.
          disabled={updateTask.isPending}
          slotProps={{
            input: {
              'aria-label': `Mark “${task.title}” as ${task.isCompleted ? 'not done' : 'done'}`,
            },
          }}
          // The checkbox has 9px padding around a 24px icon; pulling it up by that padding
          // centres it on the title's first line (24px line height), not below it.
          sx={{ mt: '-9px' }}
        />
        <Box sx={{ flex: 1, minWidth: 0, wordBreak: 'break-word' }}>
          <Typography
            sx={{
              textDecoration: task.isCompleted ? 'line-through' : 'none',
              color: task.isCompleted ? 'text.secondary' : 'text.primary',
            }}
          >
            {task.title}
          </Typography>
          {task.description && (
            <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>
              {task.description}
            </Typography>
          )}
        </Box>
        <Stack direction="row" sx={{ flexShrink: 0 }}>
          <Button size="small" onClick={() => setOpenDialog('edit')} aria-label={`Edit “${task.title}”`}>
            Edit
          </Button>
          <Button
            size="small"
            color="error"
            onClick={() => setOpenDialog('delete')}
            aria-label={`Delete “${task.title}”`}
          >
            Delete
          </Button>
        </Stack>
      </Stack>
      {updateTask.isError && (
        <Alert severity="error" sx={{ mt: 1, whiteSpace: 'pre-line' }}>
          Could not update the task. {errorMessage(updateTask.error)}
        </Alert>
      )}
      {openDialog === 'edit' && <EditTaskDialog task={task} onClose={closeDialog} />}
      {openDialog === 'delete' && <DeleteTaskDialog task={task} onClose={closeDialog} />}
    </ListItem>
  );
}
