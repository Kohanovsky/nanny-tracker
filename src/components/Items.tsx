import { useApp } from '../AppContext';
import { dayLabel, durStr, expenseAmount, minutesOf, money, shiftAmount, timeStr } from '../lib/calc';
import type { Expense, Shift } from '../lib/types';

const PaidBadge = () => <span className="badge ok">оплачено</span>;

export function ShiftItem({ shift: s, now }: { shift: Shift; now?: number }) {
  const { rate, openModal } = useApp();
  const meta = [durStr(minutesOf(s, now)), s.createdBy, s.note].filter(Boolean).join(' · ');
  return (
    <div className="item" onClick={() => openModal({ kind: 'shift', id: s.id })}>
      <div>
        <b>{dayLabel(s.start)}</b> {timeStr(s.start)}–{s.end != null ? timeStr(s.end) : '…'}
        <div className="muted small">{meta}</div>
      </div>
      <div className="amt">
        {money(shiftAmount(s, rate, now))}
        {s.paymentId && <PaidBadge />}
      </div>
    </div>
  );
}

export function ExpenseItem({ expense: e }: { expense: Expense }) {
  const { openModal } = useApp();
  return (
    <div className="item" onClick={() => openModal({ kind: 'expense', id: e.id })}>
      <div>
        <b>{dayLabel(e.date)}</b> 🍪 {e.description}
        <div className="muted small">витрата{e.createdBy ? ` · ${e.createdBy}` : ''}</div>
      </div>
      <div className="amt">
        {money(expenseAmount(e))}
        {e.paymentId && <PaidBadge />}
      </div>
    </div>
  );
}
