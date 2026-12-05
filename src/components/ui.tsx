import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import type { SxProps, Theme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { tint } from '../theme';

/** Картка з необов'язковим заголовком і підписом праворуч */
export function Section({ title, aside, sx, children }: {
  title?: ReactNode; aside?: ReactNode; sx?: SxProps<Theme>; children: ReactNode;
}) {
  return (
    <Card sx={sx}>
      <CardContent sx={{ p: 2.25, '&:last-child': { pb: 2.25 } }}>
        {title && (
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 1.25 }}>
            <Typography component="h2" variant="subtitle1">{title}</Typography>
            {aside && <Typography variant="body2" color="text.secondary">{aside}</Typography>}
          </Stack>
        )}
        {children}
      </CardContent>
    </Card>
  );
}

/** Рядок «назва — значення»; total — підсумковий рядок */
export function Row({ label, value, total }: { label: ReactNode; value: ReactNode; total?: boolean }) {
  return (
    <Box sx={{
      display: 'flex', justifyContent: 'space-between', gap: 1, py: 0.75,
      borderBottom: 1, borderColor: 'divider',
      ...(total && { borderBottom: 0, mt: 0.5, pt: 1.25, fontWeight: 800, fontSize: 18 }),
    }}>
      <span>{label}</span>
      <span>{value}</span>
    </Box>
  );
}

/** Маленька плитка з підписом і значенням (для підсумків) */
export function Stat({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <Box sx={{ flex: 1, minWidth: 0, px: 1.5, py: 1.25, borderRadius: '14px', bgcolor: tint('primary', 0.07) }}>
      <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>{label}</Typography>
      <Typography sx={{ fontWeight: 700, fontSize: 15, lineHeight: 1.3 }}>{value}</Typography>
    </Box>
  );
}

/** Кольорова кругла «плашка» з іконкою зліва від запису */
export function IconBadge({ color, children }: { color: 'primary' | 'success' | 'warning'; children: ReactNode }) {
  return (
    <Box sx={{
      width: 40, height: 40, flexShrink: 0, borderRadius: '12px', display: 'grid', placeItems: 'center',
      bgcolor: tint(color, 0.14), color: `${color}.main`, '& svg': { fontSize: 22 },
    }}>
      {children}
    </Box>
  );
}

export const PaidChip = () => <Chip label="оплачено" size="small" color="success" variant="outlined" sx={{ height: 22 }} />;

/** Повідомлення по центру (порожній список) */
export function Placeholder({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <Section>
      <Stack spacing={1} sx={{ alignItems: 'center', py: 3, color: 'text.secondary', '& svg': { fontSize: 40, opacity: 0.6 } }}>
        {icon}
        <Typography align="center">{children}</Typography>
      </Stack>
    </Section>
  );
}
