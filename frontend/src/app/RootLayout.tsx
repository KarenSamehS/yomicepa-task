import { Outlet } from 'react-router';

/**
 * The outermost route. Each kind of page brings its own frame: the auth pages a split
 * screen, the signed-in pages the app layout (sidebar or top bar).
 */
export function RootLayout() {
  return <Outlet />;
}
