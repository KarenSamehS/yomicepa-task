import InsightsRounded from '@mui/icons-material/InsightsRounded';
import LockOutlined from '@mui/icons-material/LockOutlined';
import PlaylistAddCheckRounded from '@mui/icons-material/PlaylistAddCheckRounded';
import VisibilityOffOutlined from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import {
  Box,
  IconButton,
  InputAdornment,
  Link,
  Stack,
  TextField,
  Typography,
  type TextFieldProps,
} from '@mui/material';
import { useState, type ReactNode, type Ref } from 'react';
import { Link as RouterLink, useLocation } from 'react-router';
import { brandPanel, layout } from '../../app/theme';
import { BrandLogo } from '../../components/BrandMark';

/** What the app does, in three lines. Each describes a real feature. */
const highlights = [
  {
    icon: <PlaylistAddCheckRounded />,
    text: 'Capture tasks in seconds and tick them off as you go.',
  },
  { icon: <InsightsRounded />, text: 'See at a glance how much is done and what is left.' },
  { icon: <LockOutlined />, text: 'Your tasks are private to your account.' },
];

/** The left half of the auth screens on wide screens: who we are, on deep indigo. */
function BrandPanel() {
  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        display: { xs: 'none', md: 'flex' },
        flexDirection: 'column',
        justifyContent: 'space-between',
        p: 6,
        bgcolor: brandPanel.background,
        color: brandPanel.text,
        // One soft glow for depth; no busy gradient.
        '&::before': {
          content: '""',
          position: 'absolute',
          width: 520,
          height: 520,
          right: -200,
          top: -160,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(129, 140, 248, 0.32) 0%, rgba(129, 140, 248, 0) 70%)',
          pointerEvents: 'none',
        },
      }}
    >
      <BrandLogo tone="inverse" />
      <Box sx={{ position: 'relative', maxWidth: 420 }}>
        <Typography
          component="p"
          sx={{ fontSize: '2rem', fontWeight: 650, lineHeight: 1.2, letterSpacing: '-0.025em' }}
        >
          Plan your day.
          <br />
          Finish what matters.
        </Typography>
        <Stack component="ul" spacing={2} sx={{ listStyle: 'none', p: 0, m: 0, mt: 4 }}>
          {highlights.map(({ icon, text }) => (
            <Stack
              component="li"
              key={text}
              direction="row"
              spacing={1.5}
              sx={{ alignItems: 'flex-start' }}
            >
              <Box
                aria-hidden
                sx={{
                  display: 'grid',
                  placeItems: 'center',
                  width: 32,
                  height: 32,
                  flexShrink: 0,
                  borderRadius: '8px',
                  bgcolor: 'rgba(255, 255, 255, 0.08)',
                  color: brandPanel.accent,
                  '& svg': { fontSize: 18 },
                }}
              >
                {icon}
              </Box>
              <Typography sx={{ color: brandPanel.textMuted, pt: 0.5 }}>{text}</Typography>
            </Stack>
          ))}
        </Stack>
      </Box>
      <Typography variant="caption" sx={{ position: 'relative', color: brandPanel.textMuted }}>
        Task Manager
      </Typography>
    </Box>
  );
}

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  footer: { text: string; linkText: string; to: string };
  children: ReactNode;
}

/** Split screen: brand panel on the left (wide screens), the form on the right. */
export function AuthLayout({ title, subtitle, footer, children }: AuthLayoutProps) {
  // Keep "where the user was going" when switching between sign-in and sign-up.
  const location = useLocation();
  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '5fr 7fr' },
      }}
    >
      <BrandPanel />
      <Box
        component="main"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: { xs: 2.5, sm: 4 },
          py: 6,
        }}
      >
        <Box sx={{ width: '100%', maxWidth: layout.authFormMaxWidth }}>
          <Box sx={{ display: { xs: 'block', md: 'none' }, mb: 5 }}>
            <BrandLogo />
          </Box>
          <Typography variant="h4" component="h1">
            {title}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1, mb: 4 }}>
            {subtitle}
          </Typography>
          {children}
          <Typography variant="body2" color="text.secondary" sx={{ mt: 3, textAlign: 'center' }}>
            {footer.text}{' '}
            <Link component={RouterLink} to={footer.to} state={location.state as unknown}>
              {footer.linkText}
            </Link>
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}

/**
 * A password input with a Show/Hide button. `ref` (from react-hook-form's register) goes to
 * the <input> itself so the form can focus it.
 */
export function PasswordField({ ref, ...props }: TextFieldProps & { ref?: Ref<HTMLInputElement> }) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      {...props}
      inputRef={ref}
      type={visible ? 'text' : 'password'}
      slotProps={{
        inputLabel: { shrink: true },
        // Lets the helper text list several broken rules, one per line.
        formHelperText: { sx: { whiteSpace: 'pre-line' } },
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                size="small"
                edge="end"
                onClick={() => setVisible((v) => !v)}
                aria-label={visible ? 'Hide password' : 'Show password'}
              >
                {visible ? (
                  <VisibilityOffOutlined fontSize="small" />
                ) : (
                  <VisibilityOutlined fontSize="small" />
                )}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
