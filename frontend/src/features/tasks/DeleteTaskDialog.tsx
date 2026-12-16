import {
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
import { useDeleteTask } from './hooks';

interface DeleteTaskDialogProps {
  task: Task;
  onClose: () => void;
}

/** Deleting can't be undone, so it is confirmed first. */
export function DeleteTaskDialog({ task, onClose }: DeleteTaskDialogProps) {
  const deleteTask = useDeleteTask();

  // On success the task leaves the list, which unmounts this dialog with it.
  const confirm = () => deleteTask.mutate(task.id);

  return (
    <Dialog open onClose={onClose} aria-labelledby="delete-task-title">
      <DialogTitle id="delete-task-title">Delete task?</DialogTitle>
      <DialogContent>
        <FormError message={deleteTask.isError ? errorMessage(deleteTask.error) : undefined} />
        <DialogContentText sx={{ wordBreak: 'break-word' }}>
          “{task.title}” will be permanently deleted.
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button color="error" variant="contained" onClick={confirm} disabled={deleteTask.isPending}>
          {deleteTask.isPending ? 'Deleting…' : 'Delete'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
