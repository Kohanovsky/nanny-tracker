import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined';
import { useApp } from '../AppContext';
import { durStr, expenseAmount, minutesOf, money, shiftAmount, sum, weekLabel, weekStart } from '../lib/calc';
import type { Expense, Shift } from '../lib/types';
import { useNow } from '../lib/useNow';
import { ExpenseItem, ItemList, ShiftItem } from './Items';
import { Placeholder, Section } from './ui';

type Entry = { t: number; shift: Shift; expense?: never } | { t: number; expense: Expense; shift?: never };

export function HistoryView() {
  const { data, rate } = useApp();
  const now = useNow(60_000);

  const entries: Entry[] = [
    ...data.shifts.map((shift) => ({ t: shift.start, shift })),
    ...data.expenses.map((expense) => ({ t: expense.date, expense })),
  ].sort((a, b) => b.t - a.t);

  if (!entries.length) return <Placeholder icon={<ReceiptLongOutlined />}>Записів ще немає</Placeholder>;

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
          <Section key={ws} title={weekLabel(ws)} aside={`${durStr(mins)} · ${money(total)}`}>
            <ItemList>
              {list.map((x) => x.shift
                ? <ShiftItem key={x.shift.id} shift={x.shift} now={now} />
                : <ExpenseItem key={x.expense.id} expense={x.expense} />)}
            </ItemList>
          </Section>
        );
      })}
    </>
  );
}
