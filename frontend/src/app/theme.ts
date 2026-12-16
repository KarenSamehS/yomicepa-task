import { createTheme, type Shadows } from '@mui/material/styles';
import type {} from '@mui/material/themeCssVarsAugmentation';

/**
 * The design system: every colour, size and component style lives here, so components only
 * use palette names and these tokens, never raw values.
 *
 * Light and dark palettes share the same structure. With CSS variables and the default
 * `prefers-color-scheme` selector, the browser picks one from the OS setting in pure CSS.
 */

/** Layout sizes shared by the app shell and pages. */
export const layout = {
  sidebarWidth: 248,
  /** Readable width for the main column on large screens. */
  contentMaxWidth: 880,
  authFormMaxWidth: 400,
} as const;

/** Corner radii, in px. */
export const radius = {
  sm: 8,
  md: 10,
  lg: 14,
  xl: 16,
} as const;

/** The auth screens' brand panel: deep indigo in both colour schemes. */
export const brandPanel = {
  background: '#1E1B4B',
  text: '#FFFFFF',
  textMuted: 'rgba(255, 255, 255, 0.72)',
  accent: '#A5B4FC',
} as const;

const fontFamily =
  '"Inter Variable", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

/**
 * Soft, low-contrast shadows. MUI uses elevation 1 for cards, 8 for menus and tooltips and
 * 24 for dialogs; everything between is interpolated from these three.
 */
const shadow = {
  xs: '0 1px 2px rgba(28, 27, 34, 0.05)',
  md: '0 4px 12px -2px rgba(28, 27, 34, 0.08), 0 2px 4px -2px rgba(28, 27, 34, 0.05)',
  lg: '0 20px 40px -12px rgba(28, 27, 34, 0.22), 0 4px 12px -4px rgba(28, 27, 34, 0.08)',
};
const shadows = [
  'none',
  ...Array.from({ length: 24 }, (_, i) => (i < 4 ? shadow.xs : i < 16 ? shadow.md : shadow.lg)),
] as Shadows;

/** A 2px indigo ring for keyboard focus, used on every interactive element. */
const focusRing = (channel: string) => ({
  outline: `2px solid rgba(${channel} / 0.7)`,
  outlineOffset: 2,
});

export const theme = createTheme({
  cssVariables: true,
  colorSchemes: {
    light: {
      palette: {
        // Contrast against white: primary 6.3:1, secondary text 6.0:1 (WCAG AA needs 4.5:1).
        primary: { main: '#4F46E5', dark: '#4338CA', light: '#6366F1', contrastText: '#FFFFFF' },
        error: { main: '#C62828', dark: '#A31F1F', light: '#E05252', contrastText: '#FFFFFF' },
        success: { main: '#2E7D4F', contrastText: '#FFFFFF' },
        background: { default: '#F7F6F3', paper: '#FFFFFF' },
        text: { primary: '#1C1B22', secondary: '#5F5C6B' },
        divider: '#E7E5E0',
      },
    },
    dark: {
      palette: {
        // Lighter indigo so it stays readable on dark surfaces (5.3:1 on the paper colour).
        primary: { main: '#8B85F7', dark: '#A5A0FA', light: '#7069F2', contrastText: '#14122B' },
        error: { main: '#F07178', dark: '#F49398', light: '#E05252', contrastText: '#1A0B0C' },
        success: { main: '#5FBF86', contrastText: '#0B1A11' },
        background: { default: '#121117', paper: '#1A1920' },
        text: { primary: '#EDEBF2', secondary: '#A6A3B3' },
        divider: '#2B2A33',
      },
    },
  },
  shape: { borderRadius: radius.md },
  shadows,
  typography: {
    fontFamily,
    h4: { fontSize: '1.5rem', fontWeight: 650, lineHeight: 1.3, letterSpacing: '-0.02em' },
    h5: { fontSize: '1.25rem', fontWeight: 650, lineHeight: 1.35, letterSpacing: '-0.015em' },
    h6: { fontSize: '1rem', fontWeight: 600, lineHeight: 1.5, letterSpacing: '-0.01em' },
    subtitle1: { fontSize: '0.9375rem', fontWeight: 500, lineHeight: 1.5 },
    subtitle2: { fontSize: '0.8125rem', fontWeight: 600, lineHeight: 1.5 },
    // Body line height = 24px, so a checkbox (24px icon) lines up with the first line.
    body1: { fontSize: '0.9375rem', lineHeight: 1.6 },
    body2: { fontSize: '0.875rem', lineHeight: 1.55 },
    caption: { fontSize: '0.8125rem', lineHeight: 1.5 },
    overline: { fontSize: '0.6875rem', fontWeight: 600, letterSpacing: '0.06em', lineHeight: 1.6 },
    button: { textTransform: 'none', fontWeight: 600, fontSize: '0.875rem', letterSpacing: 0 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: (theme) => ({
        body: {
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
        },
        '::selection': {
          backgroundColor: `rgba(${theme.vars.palette.primary.mainChannel} / 0.18)`,
        },
      }),
    },

    // No ripple: hover and focus states carry the feedback, with a visible focus ring.
    MuiButtonBase: {
      defaultProps: { disableRipple: true },
      styleOverrides: {
        root: ({ theme }) => ({
          '&.Mui-focusVisible': focusRing(theme.vars.palette.primary.mainChannel),
        }),
      },
    },

    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: radius.md,
          padding: '8px 16px',
          transition: theme.transitions.create(['background-color', 'border-color', 'color'], {
            duration: 150,
          }),
        }),
        sizeSmall: { padding: '5px 10px', fontSize: '0.8125rem' },
        sizeLarge: { padding: '11px 20px', fontSize: '0.9375rem' },
        outlined: ({ theme }) => ({
          borderColor: `rgba(${theme.vars.palette.text.primaryChannel} / 0.16)`,
          color: theme.vars.palette.text.primary,
          backgroundColor: theme.vars.palette.background.paper,
          '&:hover': {
            borderColor: `rgba(${theme.vars.palette.text.primaryChannel} / 0.28)`,
            backgroundColor: `rgba(${theme.vars.palette.text.primaryChannel} / 0.04)`,
          },
        }),
        text: ({ theme }) => ({
          '&:hover': { backgroundColor: `rgba(${theme.vars.palette.primary.mainChannel} / 0.08)` },
        }),
      },
    },

    MuiIconButton: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: radius.sm,
          color: theme.vars.palette.text.secondary,
          transition: theme.transitions.create(['background-color', 'color'], { duration: 150 }),
          '&:hover': {
            color: theme.vars.palette.text.primary,
            backgroundColor: `rgba(${theme.vars.palette.text.primaryChannel} / 0.06)`,
          },
        }),
      },
    },

    // Labels sit above the field (not floating inside it), like most product forms.
    MuiTextField: {
      defaultProps: { fullWidth: true, slotProps: { inputLabel: { shrink: true } } },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: ({ theme }) => ({
          position: 'relative',
          transform: 'none',
          maxWidth: '100%',
          marginBottom: 6,
          fontSize: '0.8125rem',
          fontWeight: 600,
          color: theme.vars.palette.text.primary,
          '&.Mui-focused, &.Mui-error': { color: theme.vars.palette.text.primary },
        }),
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        // The label sits above the field, so close the gap MUI cuts in the border for a
        // floating label. Done in CSS because TextField sets `notched` itself.
        notchedOutline: { '& legend': { maxWidth: '0.01px' } },
        root: ({ theme }) => ({
          borderRadius: radius.md,
          backgroundColor: theme.vars.palette.background.paper,
          transition: theme.transitions.create(['box-shadow'], { duration: 150 }),
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: `rgba(${theme.vars.palette.text.primaryChannel} / 0.18)`,
            transition: theme.transitions.create(['border-color'], { duration: 150 }),
          },
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: `rgba(${theme.vars.palette.text.primaryChannel} / 0.34)`,
          },
          '&.Mui-focused': {
            boxShadow: `0 0 0 3px rgba(${theme.vars.palette.primary.mainChannel} / 0.2)`,
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: theme.vars.palette.primary.main,
              borderWidth: 1,
            },
          },
          '&.Mui-error .MuiOutlinedInput-notchedOutline': {
            borderColor: theme.vars.palette.error.main,
          },
          '&.Mui-error.Mui-focused': {
            boxShadow: `0 0 0 3px rgba(${theme.vars.palette.error.mainChannel} / 0.2)`,
          },
        }),
        input: {
          padding: '10px 12px',
          '&::placeholder': { opacity: 1 },
        },
        // The textarea gets the same padding as a single-line input.
        multiline: { padding: 0 },
      },
    },
    MuiInputBase: {
      styleOverrides: {
        input: ({ theme }) => ({
          '&::placeholder': { color: theme.vars.palette.text.secondary, opacity: 1 },
        }),
      },
    },
    MuiFormHelperText: {
      styleOverrides: {
        root: { marginLeft: 0, marginRight: 0, marginTop: 6, fontSize: '0.8125rem' },
      },
    },

    MuiCheckbox: {
      defaultProps: { color: 'primary' },
    },

    MuiPaper: {
      styleOverrides: {
        // Dark mode would otherwise lighten raised surfaces with a white overlay.
        root: { backgroundImage: 'none' },
        outlined: ({ theme }) => ({ borderColor: theme.vars.palette.divider }),
      },
    },
    MuiCard: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: {
        root: { borderRadius: radius.lg, boxShadow: shadow.xs },
      },
    },

    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: radius.xl, boxShadow: shadow.lg },
      },
    },
    MuiBackdrop: {
      styleOverrides: {
        root: {
          '&:not(.MuiBackdrop-invisible)': { backgroundColor: 'rgba(20, 18, 30, 0.45)' },
        },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: { fontSize: '1.0625rem', fontWeight: 650, padding: '20px 24px 8px' },
      },
    },
    MuiDialogContent: {
      styleOverrides: { root: { padding: '8px 24px' } },
    },
    MuiDialogActions: {
      styleOverrides: {
        root: {
          padding: '16px 24px 20px',
          gap: 8,
          '& > :not(style) ~ :not(style)': { marginLeft: 0 },
        },
      },
    },

    MuiAlert: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: radius.md,
          border: '1px solid',
          alignItems: 'flex-start',
          fontSize: '0.875rem',
          color: theme.vars.palette.text.primary,
          variants: (['error', 'warning', 'info', 'success'] as const).map((severity) => ({
            props: { severity, variant: 'standard' },
            style: {
              backgroundColor: `rgba(${theme.vars.palette[severity].mainChannel} / 0.07)`,
              borderColor: `rgba(${theme.vars.palette[severity].mainChannel} / 0.28)`,
              '& .MuiAlert-icon': { color: theme.vars.palette[severity].main },
            },
          })),
        }),
        message: { paddingTop: 9 },
        action: { paddingTop: 2 },
      },
    },

    MuiTooltip: {
      defaultProps: { arrow: true },
      styleOverrides: {
        tooltip: ({ theme }) => ({
          backgroundColor: '#1C1B22',
          fontSize: '0.75rem',
          fontWeight: 500,
          borderRadius: 6,
          padding: '5px 9px',
          ...theme.applyStyles('dark', { backgroundColor: '#34323D' }),
        }),
        arrow: ({ theme }) => ({
          color: '#1C1B22',
          ...theme.applyStyles('dark', { color: '#34323D' }),
        }),
      },
    },

    MuiLinearProgress: {
      styleOverrides: {
        root: ({ theme }) => ({
          height: 8,
          borderRadius: 999,
          backgroundColor: `rgba(${theme.vars.palette.primary.mainChannel} / 0.14)`,
        }),
        bar: { borderRadius: 999 },
      },
    },

    MuiSkeleton: {
      styleOverrides: {
        root: ({ theme }) => ({
          backgroundColor: `rgba(${theme.vars.palette.text.primaryChannel} / 0.08)`,
        }),
      },
    },

    MuiListItemButton: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: radius.sm,
          color: theme.vars.palette.text.secondary,
          '&:hover': {
            backgroundColor: `rgba(${theme.vars.palette.text.primaryChannel} / 0.05)`,
            color: theme.vars.palette.text.primary,
          },
          '&.Mui-selected, &.Mui-selected:hover': {
            backgroundColor: `rgba(${theme.vars.palette.primary.mainChannel} / 0.1)`,
            color: theme.vars.palette.primary.main,
          },
        }),
      },
    },
    MuiListItemIcon: {
      styleOverrides: { root: { minWidth: 32, color: 'inherit' } },
    },

    MuiAvatar: {
      styleOverrides: {
        root: ({ theme }) => ({
          fontSize: '0.8125rem',
          fontWeight: 600,
          color: theme.vars.palette.primary.main,
          backgroundColor: `rgba(${theme.vars.palette.primary.mainChannel} / 0.12)`,
        }),
      },
    },

    MuiLink: {
      defaultProps: { underline: 'hover' },
      styleOverrides: { root: { fontWeight: 600 } },
    },
  },
});
