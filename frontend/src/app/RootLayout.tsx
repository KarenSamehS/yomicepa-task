import { Container } from '@mui/material';
import { Outlet } from 'react-router';

export function RootLayout() {
  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Outlet />
    </Container>
  );
}
