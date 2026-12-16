import { Box, Button, Typography } from '@mui/material';
import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <Box sx={{ textAlign: 'center', py: 10 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Page not found
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        The page you are looking for doesn&apos;t exist.
      </Typography>
      <Button component={Link} to="/" variant="contained">
        Go to your tasks
      </Button>
    </Box>
  );
}
