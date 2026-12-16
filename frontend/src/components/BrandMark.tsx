import CheckRounded from '@mui/icons-material/CheckRounded';
import { Box, Stack, Typography } from '@mui/material';
import { brandPanel } from '../app/theme';

interface BrandMarkProps {
  size?: number;
  /** 'inverse' for use on the dark brand panel. */
  tone?: 'primary' | 'inverse';
}

/** The logo mark: a tick in a rounded square. Decorative: the product name sits beside it. */
export function BrandMark({ size = 32, tone = 'primary' }: BrandMarkProps) {
  return (
    <Box
      aria-hidden
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        display: 'grid',
        placeItems: 'center',
        borderRadius: `${Math.round(size * 0.3)}px`,
        bgcolor: tone === 'primary' ? 'primary.main' : brandPanel.text,
        color: tone === 'primary' ? 'primary.contrastText' : brandPanel.background,
      }}
    >
      <CheckRounded sx={{ fontSize: size * 0.66 }} />
    </Box>
  );
}

/** The mark with the product name. */
export function BrandLogo({ tone = 'primary' }: Pick<BrandMarkProps, 'tone'>) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
      <BrandMark tone={tone} />
      <Typography
        component="span"
        sx={{
          fontWeight: 650,
          fontSize: '1rem',
          letterSpacing: '-0.01em',
          color: tone === 'primary' ? 'text.primary' : brandPanel.text,
        }}
      >
        Task Manager
      </Typography>
    </Stack>
  );
}
