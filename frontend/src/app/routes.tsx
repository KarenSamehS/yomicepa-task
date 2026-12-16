import type { RouteObject } from 'react-router';
import { GuestOnly, RequireAuth } from '../features/auth/guards';
import { SignInPage } from '../features/auth/SignInPage';
import { SignUpPage } from '../features/auth/SignUpPage';
import { DashboardPage } from '../features/tasks/DashboardPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { AppLayout } from './AppLayout';
import { RootLayout } from './RootLayout';

/** Shared by the app's browser router and the tests' memory router. */
export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    children: [
      {
        element: <RequireAuth />,
        children: [
          { element: <AppLayout />, children: [{ path: '/', element: <DashboardPage /> }] },
        ],
      },
      {
        element: <GuestOnly />,
        children: [
          { path: '/signin', element: <SignInPage /> },
          { path: '/signup', element: <SignUpPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
