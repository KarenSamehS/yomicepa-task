import {
  Alert,
  Box,
  Button,
  InputAdornment,
  Link,
  Paper,
  TextField,
  Typography,
  type TextFieldProps,
} from '@mui/material';
import { useState, type ReactNode, type Ref } from 'react';
import { Link as RouterLink, useLocation } from 'react-router';

interface AuthCardProps {
  title: string;
  footer: { text: string; linkText: string; to: string };
  children: ReactNode;
}

export function AuthCard({ title, footer, children }: AuthCardProps) {
  // Keep "where the user was going" when switching between sign-in and sign-up.
  const location = useLocation();
  return (
    <Box sx={{ maxWidth: 420, mx: 'auto', mt: { xs: 2, sm: 8 } }}>
      <Paper variant="outlined" sx={{ p: { xs: 3, sm: 4 } }}>
        <Typography variant="h5" component="h1" sx={{ mb: 3 }}>
          {title}
        </Typography>
        {children}
      </Paper>
      <Typography variant="body2" sx={{ mt: 2, textAlign: 'center' }}>
        {footer.text}{' '}
        <Link component={RouterLink} to={footer.to} state={location.state as unknown}>
          {footer.linkText}
        </Link>
      </Typography>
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
        // Lets the helper text list several broken rules, one per line.
        formHelperText: { sx: { whiteSpace: 'pre-line' } },
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <Button
                size="small"
                onClick={() => setVisible((v) => !v)}
                aria-label={visible ? 'Hide password' : 'Show password'}
              >
                {visible ? 'Hide' : 'Show'}
              </Button>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}

/** Errors from the server that don't belong to a single field (one per line). */
export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <Alert severity="error" sx={{ mb: 2, whiteSpace: 'pre-line' }}>
      {message}
    </Alert>
  );
}
