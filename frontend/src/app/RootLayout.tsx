import { Outlet } from 'react-router';
import { useAuthSync } from '../features/auth/hooks';

/**
 * The outermost route. Each kind of page brings its own frame: the auth pages a split
 * screen, the signed-in pages the app layout (sidebar or top bar). It also keeps the
 * signed-in user in step with the app's other tabs.
 */
export function RootLayout() {
  useAuthSync();
  return <Outlet />;
}
