import { useApp } from '../AppContext';
import { durStr, expenseAmount, minutesOf, money, shiftAmount, sum, weekLabel, weekStart } from '../lib/calc';
import type { Expense, Shift } from '../lib/types';
import { useNow } from '../lib/useNow';
import { ExpenseItem, ShiftItem } from './Items';

type Entry = { t: number; shift: Shift; expense?: never } | { t: number; expense: Expense; shift?: never };

export function HistoryView() {
  const { data, rate } = useApp();
  const now = useNow(60_000);

  const entries: Entry[] = [
    ...data.shifts.map((shift) => ({ t: shift.start, shift })),
    ...data.expenses.map((expense) => ({ t: expense.date, expense })),
  ].sort((a, b) => b.t - a.t);

  if (!entries.length) return <div className="card center muted">Записів ще немає</div>;

  // Групуємо за тижнями сб–пт
  const weeks = new Map<number, Entry[]>();
  for (const e of entries) {
    const ws = weekStart(e.t);
    weeks.set(ws, [...(weeks.get(ws) ?? []), e]);
  }

  return (
    <>
      {[...weeks].map(([ws, list]) => {
        const shifts = list.flatMap((x) => (x.shift ? [x.shift] : []));
        const expenses = list.flatMap((x) => (x.expense ? [x.expense] : []));
        const mins = sum(shifts, (s) => minutesOf(s, now));
        const total = sum(shifts, (s) => shiftAmount(s, rate, now)) + sum(expenses, expenseAmount);
        return (
          <section className="card" key={ws}>
            <h2>{weekLabel(ws)} <span className="muted small">{durStr(mins)} · {money(total)}</span></h2>
            {list.map((x) => x.shift
              ? <ShiftItem key={x.shift.id} shift={x.shift} now={now} />
              : <ExpenseItem key={x.expense.id} expense={x.expense} />)}
          </section>
        );
      })}
    </>
  );
}
