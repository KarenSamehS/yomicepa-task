import { Alert } from '@mui/material';

/** Errors from the server that don't belong to a single field (one per line). */
export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <Alert severity="error" sx={{ mb: 2, whiteSpace: 'pre-line' }}>
      {message}
    </Alert>
  );
}
