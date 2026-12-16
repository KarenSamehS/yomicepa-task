import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import { FormError } from '../../components/FormError';
import { errorMessage } from '../../lib/error-message';
import type { Task } from './api';
import { isTaskGone, useDeleteTask } from './hooks';

interface DeleteTaskDialogProps {
  task: Task;
  onClose: () => void;
  onGone: (task: Task) => void;
}

/** Deleting can't be undone, so it is confirmed first. */
export function DeleteTaskDialog({ task, onClose, onGone }: DeleteTaskDialogProps) {
  const deleteTask = useDeleteTask();

  // On success the task leaves the list, which unmounts this dialog with it. So does a 404
  // (already deleted elsewhere), and then the list says what happened.
  const confirm = () =>
    deleteTask.mutate(task.id, { onError: (error) => isTaskGone(error) && onGone(task) });

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="delete-task-title">
      <DialogTitle id="delete-task-title" sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box
          aria-hidden
          sx={(theme) => ({
            display: 'grid',
            placeItems: 'center',
            width: 36,
            height: 36,
            flexShrink: 0,
            borderRadius: '50%',
            color: theme.vars.palette.error.main,
            backgroundColor: `rgba(${theme.vars.palette.error.mainChannel} / 0.1)`,
          })}
        >
          <DeleteOutlineRounded fontSize="small" />
        </Box>
        Delete task?
      </DialogTitle>
      <DialogContent>
        <FormError message={deleteTask.isError ? errorMessage(deleteTask.error) : undefined} />
        <DialogContentText sx={{ wordBreak: 'break-word', fontSize: '0.9375rem' }}>
          “{task.title}” will be permanently deleted. This can’t be undone.
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={onClose}>
          Cancel
        </Button>
        <Button color="error" variant="contained" onClick={confirm} disabled={deleteTask.isPending}>
          {deleteTask.isPending ? 'Deleting…' : 'Delete'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
