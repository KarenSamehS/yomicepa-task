import { Box } from '@mui/material';
import type { ReactNode } from 'react';

/** A full-height page with its content centred: loading, error and not-found screens. */
export function CenteredPage({ children }: { children: ReactNode }) {
  return (
    <Box
      component="main"
      sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', px: 2.5, py: 6 }}
    >
      <Box sx={{ width: '100%', maxWidth: 440 }}>{children}</Box>
    </Box>
  );
}
