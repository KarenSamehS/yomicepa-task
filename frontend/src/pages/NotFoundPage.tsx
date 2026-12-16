import SearchOffRounded from '@mui/icons-material/SearchOffRounded';
import { Box, Button, Card } from '@mui/material';
import { Link } from 'react-router';
import { BrandLogo } from '../components/BrandMark';
import { CenteredPage } from '../components/CenteredPage';
import { EmptyState } from '../components/EmptyState';

export function NotFoundPage() {
  return (
    <CenteredPage>
      <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}>
        <BrandLogo />
      </Box>
      <Card>
        <EmptyState
          titleComponent="h1"
          icon={<SearchOffRounded />}
          title="Page not found"
          description="The page you are looking for doesn't exist. The link may be broken, or the page may have moved."
          action={
            <Button component={Link} to="/" variant="contained">
              Go to your tasks
            </Button>
          }
        />
      </Card>
    </CenteredPage>
  );
}
