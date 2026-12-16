import { Box, Typography } from '@mui/material';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description?: string;
  /** Rendered below the text, e.g. a button. */
  action?: ReactNode;
  /** The title's element: 'h1' when the empty state is the whole page. */
  titleComponent?: 'h1' | 'h2' | 'p';
}

/** A centred icon, title and short explanation, for empty or not-found screens. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  titleComponent = 'p',
}: EmptyStateProps) {
  return (
    <Box sx={{ textAlign: 'center', px: 3, py: { xs: 5, sm: 7 } }}>
      <Box
        aria-hidden
        sx={(theme) => ({
          width: 48,
          height: 48,
          mx: 'auto',
          mb: 2,
          display: 'grid',
          placeItems: 'center',
          borderRadius: '50%',
          color: theme.vars.palette.primary.main,
          backgroundColor: `rgba(${theme.vars.palette.primary.mainChannel} / 0.1)`,
          '& svg': { fontSize: 24 },
        })}
      >
        {icon}
      </Box>
      <Typography variant="h6" component={titleComponent}>
        {title}
      </Typography>
      {description && (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 0.5, maxWidth: 360, mx: 'auto' }}
        >
          {description}
        </Typography>
      )}
      {action && <Box sx={{ mt: 3 }}>{action}</Box>}
    </Box>
  );
}
