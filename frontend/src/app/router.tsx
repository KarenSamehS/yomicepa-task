import { createBrowserRouter } from 'react-router';
import { NotFoundPage } from '../pages/NotFoundPage';
import { RootLayout } from './RootLayout';

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      // Placeholders: Phase 8 adds the sign-in/sign-up pages and route protection,
      // Phase 9 the dashboard.
      { path: '/', element: <p>Dashboard (coming in Phase 9)</p> },
      { path: '/signin', element: <p>Sign in (coming in Phase 8)</p> },
      { path: '/signup', element: <p>Sign up (coming in Phase 8)</p> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
