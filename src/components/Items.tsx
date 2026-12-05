import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import type { ReactNode } from 'react';
import { useApp } from '../AppContext';
import { dayLabel, durStr, expenseAmount, minutesOf, money, shiftAmount, timeStr } from '../lib/calc';
import type { Expense, Shift } from '../lib/types';
import { PaidChip } from './ui';

/** Список записів: без відступів, роздільник між рядками, але не після останнього */
export function ItemList({ children }: { children: ReactNode }) {
  return <List disablePadding sx={{ '& > :last-child': { borderBottom: 0 } }}>{children}</List>;
}

/** Рядок списку: зліва назва й деталі, справа сума (і позначка «оплачено») */
export function ItemRow({ title, meta, amount, paid, onClick }: {
  title: ReactNode; meta?: ReactNode; amount: ReactNode; paid?: boolean; onClick: () => void;
}) {
  return (
    <ListItemButton divider onClick={onClick} sx={{ px: 1, mx: -1, gap: 1.25, alignItems: 'flex-start' }}>
      <ListItemText primary={title} secondary={meta} sx={{ my: 0.25 }} />
      <Stack spacing={0.5} sx={{ alignItems: 'flex-end', whiteSpace: 'nowrap', fontWeight: 600, pt: 0.25 }}>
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
      title={<><b>{dayLabel(s.start)}</b> {timeStr(s.start)}–{s.end != null ? timeStr(s.end) : '…'}</>}
      meta={meta}
      amount={money(shiftAmount(s, rate, now))}
      paid={!!s.paymentId}
      onClick={() => openModal({ kind: 'shift', id: s.id })}
    />
  );
}

export function ExpenseItem({ expense: e }: { expense: Expense }) {
  const { openModal } = useApp();
  return (
    <ItemRow
      title={<><b>{dayLabel(e.date)}</b> 🍪 {e.description}</>}
      meta={`витрата${e.createdBy ? ` · ${e.createdBy}` : ''}`}
      amount={money(expenseAmount(e))}
      paid={!!e.paymentId}
      onClick={() => openModal({ kind: 'expense', id: e.id })}
    />
  );
}
