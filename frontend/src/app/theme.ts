import { createTheme } from '@mui/material/styles';

/**
 * Light and dark palettes. With CSS variables and the default `prefers-color-scheme` media
 * selector, the browser picks the scheme from the OS setting in pure CSS: no toggle, no flash.
 */
export const theme = createTheme({
  cssVariables: true,
  colorSchemes: { light: true, dark: true },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  },
});
