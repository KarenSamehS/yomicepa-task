import CheckBoxOutlinedIcon from '@mui/icons-material/CheckBoxOutlined';
import LogoutRounded from '@mui/icons-material/LogoutRounded';
import {
  Alert,
  Box,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { NavLink, Outlet, useMatch } from 'react-router';
import { BrandLogo } from '../components/BrandMark';
import { UserAvatar } from '../components/UserAvatar';
import { useCurrentUser, useSignOut } from '../features/auth/hooks';
import type { User } from '../features/auth/api';
import { errorMessage } from '../lib/error-message';
import { layout } from './theme';

interface SignOutButtonProps {
  onSignOut: () => void;
  pending: boolean;
}

function SignOutButton({ onSignOut, pending }: SignOutButtonProps) {
  return (
    // No tooltip while signing out: the button is briefly disabled then, and a disabled
    // button can't show one. The button's own aria-label names it for screen readers.
    <Tooltip title={pending ? '' : 'Sign out'}>
      <IconButton aria-label="Sign out" onClick={onSignOut} disabled={pending}>
        <LogoutRounded fontSize="small" />
      </IconButton>
    </Tooltip>
  );
}

function Sidebar({
  user,
  signOut,
}: {
  user: User | null | undefined;
  signOut: SignOutButtonProps;
}) {
  // There is one page for now; the item still shows where you are.
  const onTasks = useMatch('/') !== null;
  return (
    <Box
      component="aside"
      sx={{
        width: layout.sidebarWidth,
        flexShrink: 0,
        position: 'sticky',
        top: 0,
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        px: 2,
        py: 2.5,
        bgcolor: 'background.paper',
        borderRight: 1,
        borderColor: 'divider',
      }}
    >
      <Box sx={{ px: 1, mb: 3 }}>
        <BrandLogo />
      </Box>
      <Box component="nav" aria-label="Main">
        <List disablePadding>
          <ListItemButton component={NavLink} to="/" end selected={onTasks} sx={{ py: 0.75 }}>
            <ListItemIcon>
              <CheckBoxOutlinedIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText
              primary="Tasks"
              slotProps={{ primary: { sx: { fontWeight: 600, fontSize: '0.875rem' } } }}
            />
          </ListItemButton>
        </List>
      </Box>
      {user && (
        <Stack
          direction="row"
          spacing={1.25}
          sx={{ mt: 'auto', pt: 2, borderTop: 1, borderColor: 'divider', alignItems: 'center' }}
        >
          <UserAvatar fullName={user.fullName} />
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="subtitle2" noWrap title={user.fullName}>
              {user.fullName}
            </Typography>
            <Typography
              variant="caption"
              color="text.secondary"
              noWrap
              title={user.email}
              component="p"
            >
              {user.email}
            </Typography>
          </Box>
          <SignOutButton {...signOut} />
        </Stack>
      )}
    </Box>
  );
}

function TopBar({ user, signOut }: { user: User | null | undefined; signOut: SignOutButtonProps }) {
  return (
    <Box
      component="header"
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 'appBar',
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        px: 2,
        py: 1.25,
        bgcolor: 'background.paper',
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <BrandLogo />
      <Box sx={{ flex: 1 }} />
      {user && <UserAvatar fullName={user.fullName} size={30} />}
      <SignOutButton {...signOut} />
    </Box>
  );
}

/**
 * The signed-in app's frame: a sidebar on wide screens, a top bar on narrow ones, and the
 * page in a readable-width main column. Only one of the two is rendered (not both hidden by
 * CSS), so there is a single "Sign out" button for keyboard and screen-reader users.
 */
export function AppLayout() {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('md'), { noSsr: true });
  // Always set here: RequireAuth only renders this layout for a signed-in user.
  const { data: user } = useCurrentUser();
  const signOut = useSignOut();
  const signOutProps = { onSignOut: () => signOut.mutate(), pending: signOut.isPending };

  return (
    <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
      {wide && <Sidebar user={user} signOut={signOutProps} />}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        {!wide && <TopBar user={user} signOut={signOutProps} />}
        <Box component="main" sx={{ px: { xs: 2, sm: 3, md: 5 }, py: { xs: 3, md: 5 } }}>
          <Box sx={{ maxWidth: layout.contentMaxWidth, mx: 'auto' }}>
            {signOut.isError && (
              <Alert severity="error" sx={{ mb: 3 }}>
                Could not sign out. {errorMessage(signOut.error)}
              </Alert>
            )}
            <Outlet />
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
