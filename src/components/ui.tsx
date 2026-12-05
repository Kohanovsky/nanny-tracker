import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import type { SxProps, Theme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

/** Картка з необов'язковим заголовком і підписом праворуч */
export function Section({ title, aside, sx, children }: {
  title?: ReactNode; aside?: ReactNode; sx?: SxProps<Theme>; children: ReactNode;
}) {
  return (
    <Card sx={sx}>
      <CardContent sx={{ '&:last-child': { pb: 2 } }}>
        {title && (
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 1 }}>
            <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 700 }}>{title}</Typography>
            {aside && <Typography variant="body2" color="text.secondary">{aside}</Typography>}
          </Stack>
        )}
        {children}
      </CardContent>
    </Card>
  );
}

/** Рядок «назва — значення»; total — підсумковий рядок */
export function Row({ label, value, total, muted, highlight }: {
  label: ReactNode; value: ReactNode; total?: boolean; muted?: boolean; highlight?: boolean;
}) {
  return (
    <Box sx={{
      display: 'flex', justifyContent: 'space-between', gap: 1, py: 0.75,
      borderBottom: 1, borderColor: 'divider',
      color: muted ? 'text.secondary' : undefined,
      ...(total && { borderBottom: 0, borderTop: 2, borderTopColor: 'divider', mt: 0.5, pt: 1.25, fontWeight: 700, fontSize: 18 }),
    }}>
      <Box component="span" sx={highlight ? { fontWeight: 700, color: 'primary.main' } : undefined}>{label}</Box>
      <span>{value}</span>
    </Box>
  );
}

export const PaidChip = () => <Chip label="оплачено" size="small" color="success" variant="outlined" />;

/** Повідомлення по центру (завантаження, порожній список) */
export function Placeholder({ children }: { children: ReactNode }) {
  return (
    <Section>
      <Typography align="center" color="text.secondary">{children}</Typography>
    </Section>
  );
}
