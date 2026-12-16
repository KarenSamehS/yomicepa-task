import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import EditOutlined from '@mui/icons-material/EditOutlined';
import RadioButtonUncheckedRounded from '@mui/icons-material/RadioButtonUncheckedRounded';
import { Alert, Box, Checkbox, IconButton, ListItem, Tooltip, Typography } from '@mui/material';
import { useState } from 'react';
import { errorMessage } from '../../lib/error-message';
import { formatShortDate } from '../../lib/format-date';
import type { Task } from './api';
import { DeleteTaskDialog } from './DeleteTaskDialog';
import { EditTaskDialog } from './EditTaskDialog';
import { isTaskGone, useUpdateTask } from './hooks';

interface TaskItemProps {
  task: Task;
  /** Called when a change fails because the task was deleted elsewhere (see TaskList). */
  onGone: (task: Task) => void;
}

export function TaskItem({ task, onGone }: TaskItemProps) {
  const updateTask = useUpdateTask();
  const [openDialog, setOpenDialog] = useState<'edit' | 'delete' | null>(null);
  const closeDialog = () => setOpenDialog(null);

  const toggle = () =>
    updateTask.mutate(
      { id: task.id, changes: { isCompleted: !task.isCompleted } },
      { onError: (error) => isTaskGone(error) && onGone(task) },
    );

  return (
    <ListItem
      divider
      sx={(theme) => ({
        display: 'block',
        px: { xs: 2, sm: 3 },
        py: 1.75,
        transition: theme.transitions.create('background-color', { duration: 150 }),
        '&:last-of-type': { borderBottom: 0 },
        '&:hover': { backgroundColor: `rgba(${theme.vars.palette.text.primaryChannel} / 0.025)` },
        // With a mouse, the row's actions appear on hover. They stay visible for keyboard
        // focus and on touch screens, where there is no hover.
        '@media (hover: hover) and (pointer: fine)': {
          '& .task-actions': {
            opacity: 0,
            transition: theme.transitions.create('opacity', { duration: 150 }),
          },
          '&:hover .task-actions, &:focus-within .task-actions': { opacity: 1 },
        },
      })}
    >
      <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
        <Checkbox
          checked={task.isCompleted}
          onChange={toggle}
          // Disabled while saving, so quick double clicks don't send conflicting updates.
          disabled={updateTask.isPending}
          icon={<RadioButtonUncheckedRounded />}
          checkedIcon={<CheckCircleRounded />}
          slotProps={{
            input: {
              'aria-label': `Mark “${task.title}” as ${task.isCompleted ? 'not done' : 'done'}`,
            },
          }}
          // 4px padding keeps a 32px target; the negative margin lines the 24px icon up
          // with the title's first line (24px line height).
          sx={{ p: '4px', m: '-4px', color: 'text.secondary' }}
        />
        <Box sx={{ flex: 1, minWidth: 0, wordBreak: 'break-word' }}>
          <Typography
            sx={(theme) => ({
              fontWeight: 500,
              color: task.isCompleted
                ? theme.vars.palette.text.secondary
                : theme.vars.palette.text.primary,
              textDecoration: task.isCompleted ? 'line-through' : 'none',
              transition: theme.transitions.create('color', { duration: 150 }),
            })}
          >
            {task.title}
          </Typography>
          {task.description && (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 0.25, whiteSpace: 'pre-wrap' }}
            >
              {task.description}
            </Typography>
          )}
          <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 0.5 }}>
            Created <time dateTime={task.createdAt}>{formatShortDate(task.createdAt)}</time>
          </Typography>
        </Box>
        <Box
          className="task-actions"
          sx={{ display: 'flex', gap: 0.25, flexShrink: 0, my: '-4px' }}
        >
          <Tooltip title="Edit">
            <IconButton
              size="small"
              onClick={() => setOpenDialog('edit')}
              aria-label={`Edit “${task.title}”`}
            >
              <EditOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton
              size="small"
              onClick={() => setOpenDialog('delete')}
              aria-label={`Delete “${task.title}”`}
              sx={(theme) => ({
                '&:hover': {
                  color: theme.vars.palette.error.main,
                  backgroundColor: `rgba(${theme.vars.palette.error.mainChannel} / 0.08)`,
                },
              })}
            >
              <DeleteOutlineRounded fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>
      {updateTask.isError && (
        <Alert severity="error" sx={{ mt: 1.5, whiteSpace: 'pre-line' }}>
          Could not update the task. {errorMessage(updateTask.error)}
        </Alert>
      )}
      {openDialog === 'edit' && (
        <EditTaskDialog task={task} onClose={closeDialog} onGone={onGone} />
      )}
      {openDialog === 'delete' && (
        <DeleteTaskDialog task={task} onClose={closeDialog} onGone={onGone} />
      )}
    </ListItem>
  );
}
