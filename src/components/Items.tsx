import CookieOutlined from '@mui/icons-material/CookieOutlined';
import ScheduleRounded from '@mui/icons-material/ScheduleRounded';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import type { ReactNode } from 'react';
import { useApp, type ModalState } from '../AppContext';
import { dayLabel, durStr, expenseAmount, minutesOf, money, shiftAmount, timeStr } from '../lib/calc';
import type { Expense, Shift } from '../lib/types';
import { IconBadge, PaidChip } from './ui';

/** Список записів без зовнішніх відступів */
export function ItemList({ children }: { children: ReactNode }) {
  return <List disablePadding sx={{ mx: -1 }}>{children}</List>;
}

/** Рядок списку: іконка, назва й деталі, справа сума (і позначка «оплачено») */
export function ItemRow({ icon, title, meta, amount, paid, onClick }: {
  icon: ReactNode; title: ReactNode; meta?: ReactNode; amount: ReactNode; paid?: boolean; onClick: () => void;
}) {
  return (
    <ListItemButton onClick={onClick} sx={{ px: 1.25, py: 1, borderRadius: '16px', gap: 1.5, alignItems: 'center' }}>
      {icon}
      <ListItemText
        primary={title}
        secondary={meta}
        sx={{ my: 0, minWidth: 0 }}
        slotProps={{ primary: { noWrap: true }, secondary: { noWrap: true } }}
      />
      <Stack spacing={0.5} sx={{ alignItems: 'flex-end', whiteSpace: 'nowrap', fontWeight: 700 }}>
        <span>{amount}</span>
        {paid && <PaidChip />}
      </Stack>
    </ListItemButton>
  );
}

export function ShiftItem({ shift: s, now }: { shift: Shift; now?: number }) {
  const { rate, openModal } = useApp();
  const meta = [durStr(minutesOf(s, now)), s.createdBy, s.note].filter(Boolean).join(' · ');
  return (
    <ItemRow
      icon={<IconBadge color={s.end == null ? 'success' : 'primary'}><ScheduleRounded /></IconBadge>}
      title={<><b>{dayLabel(s.start)}</b> · {timeStr(s.start)}–{s.end != null ? timeStr(s.end) : 'зараз'}</>}
      meta={meta}
      amount={money(shiftAmount(s, rate, now))}
      paid={!!s.paymentId}
      onClick={() => openModal({ kind: 'shift', id: s.id })}
    />
  );
}

export function ExpenseItem({ expense: e, back }: { expense: Expense; back?: ModalState }) {
  const { openModal } = useApp();
  return (
    <ItemRow
      icon={<IconBadge color="warning"><CookieOutlined /></IconBadge>}
      title={<><b>{dayLabel(e.date)}</b> · {e.description}</>}
      meta={`витрата${e.createdBy ? ` · ${e.createdBy}` : ''}`}
      amount={money(expenseAmount(e))}
      paid={!!e.paymentId}
      onClick={() => openModal({ kind: 'expense', id: e.id, back })}
    />
  );
}
