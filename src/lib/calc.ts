// Чисті функції: формати й розрахунки. Тут уся «бухгалтерія» додатку — її покривають тести calc.test.ts.
import type { Expense, Shift } from './types';

const DAY_NAMES = ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

export const round2 = (x: number) => Math.round(x * 100) / 100;
export const sum = <T>(arr: readonly T[], f: (x: T) => number) => arr.reduce((a, x) => a + f(x), 0);
export const pad = (n: number) => String(n).padStart(2, '0');

// ---------- Формати ----------
export const money = (n: number) =>
  round2(n).toLocaleString('uk-UA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₴';
export const timeStr = (ms: number) => {
  const d = new Date(ms);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const dateStr = (ms: number) => {
  const d = new Date(ms);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
};
export const fullDateStr = (ms: number) => `${dateStr(ms)}.${new Date(ms).getFullYear()}`;
export const dayLabel = (ms: number) => `${DAY_NAMES[new Date(ms).getDay()]}, ${dateStr(ms)}`;
export const durStr = (m: number) => (m < 60 ? `${m} хв` : `${Math.floor(m / 60)} год ${pad(m % 60)} хв`);
export const timerStr = (start: number, now: number) => {
  const sec = Math.max(0, Math.floor((now - start) / 1000));
  return `${Math.floor(sec / 3600)}:${pad(Math.floor(sec / 60) % 60)}:${pad(sec % 60)}`;
};

// ---------- Поля вводу ----------
export const toInputDT = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const toInputDate = (ms: number) => toInputDT(ms).slice(0, 10);
export const fromInputDT = (v: string) => (v ? new Date(v).getTime() : null);
// Дата без часу — ставимо полудень, щоб не з'їхати на сусідній день через часовий пояс
export const fromInputDate = (v: string) => (v ? new Date(v + 'T12:00').getTime() : null);

// ---------- Дати ----------
export const addDays = (ms: number, n: number) => {
  const d = new Date(ms);
  d.setDate(d.getDate() + n);
  return d.getTime();
};
export const isSameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

/** Початок тижня: субота 00:00 (тиждень сб–пт, розрахунок у п'ятницю) */
export function weekStart(ms: number) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 1) % 7));
  return d.getTime();
}
/** Понеділок календарного тижня (для графіка на головній) */
export function mondayStart(ms: number) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}
export const weekLabel = (ws: number) => `${dateStr(ws)} – ${dateStr(addDays(ws, 6))}`;

// ---------- Гроші ----------
/** Ставка зміни; якщо в зміні її немає — поточна з налаштувань */
export const shiftRate = (s: Pick<Shift, 'rate'>, fallbackRate: number) => Number(s.rate) || fallbackRate;
/** Тривалість у хвилинах, до хвилини. Незавершену зміну рахуємо до `now`. */
export const minutesOf = (s: Pick<Shift, 'start' | 'end'>, now = Date.now()) =>
  Math.max(0, Math.round(((s.end ?? now) - s.start) / 60000));
export const shiftAmount = (s: Pick<Shift, 'start' | 'end' | 'rate'>, fallbackRate: number, now = Date.now()) =>
  round2((minutesOf(s, now) / 60) * shiftRate(s, fallbackRate));
export const expenseAmount = (e: Pick<Expense, 'amount'>) => Number(e.amount) || 0;

export interface Totals {
  minutes: number;
  workAmount: number;
  expensesAmount: number;
  total: number;
}

export function totals(shifts: readonly Shift[], expenses: readonly Expense[], fallbackRate: number, now = Date.now()): Totals {
  const minutes = sum(shifts, (s) => minutesOf(s, now));
  const workAmount = round2(sum(shifts, (s) => shiftAmount(s, fallbackRate, now)));
  const expensesAmount = round2(sum(expenses, expenseAmount));
  return { minutes, workAmount, expensesAmount, total: round2(workAmount + expensesAmount) };
}

/** Що входить у наступний розрахунок: завершені неоплачені зміни + неоплачені витрати */
export function unpaid(shifts: readonly Shift[], expenses: readonly Expense[]) {
  return {
    shifts: shifts.filter((s) => s.end != null && !s.paymentId).sort((a, b) => a.start - b.start),
    expenses: expenses.filter((e) => !e.paymentId).sort((a, b) => a.date - b.date),
  };
}

// ---------- Місяці ----------
/** Перше число місяця, 00:00 */
export function monthStart(ms: number) {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
}
/** Зсув на n місяців (від першого числа) */
export function addMonths(ms: number, n: number) {
  const d = new Date(monthStart(ms));
  d.setMonth(d.getMonth() + n);
  return d.getTime();
}
const MONTH = new Intl.DateTimeFormat('uk-UA', { month: 'long' });
/** «Грудень» */
export const monthName = (ms: number) => {
  const s = MONTH.format(ms);
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/** Підсумки за місяць, у якому лежить ms */
export function monthTotals(shifts: readonly Shift[], expenses: readonly Expense[], ms: number, fallbackRate: number, now = Date.now()) {
  const from = monthStart(ms);
  const to = addMonths(ms, 1);
  return totals(
    shifts.filter((s) => s.start >= from && s.start < to),
    expenses.filter((e) => e.date >= from && e.date < to),
    fallbackRate,
    now,
  );
}

// ---------- Текст розрахунку (щоб скопіювати й надіслати) ----------
export function payText(shifts: readonly Shift[], expenses: readonly Expense[], fallbackRate: number, t: Totals) {
  const dates = [...shifts.map((s) => s.start), ...expenses.map((e) => e.date)];
  const lines: string[] = [];
  if (dates.length) {
    const from = Math.min(...dates);
    const to = Math.max(...dates);
    lines.push(isSameDay(from, to) ? `Розрахунок за ${dateStr(from)}` : `Розрахунок за ${dateStr(from)} – ${dateStr(to)}`);
  } else {
    lines.push('Розрахунок');
  }
  if (shifts.length) {
    lines.push('', 'Зміни:');
    for (const s of shifts) {
      const end = s.end != null ? timeStr(s.end) : '…';
      lines.push(`• ${dayLabel(s.start)}, ${timeStr(s.start)}–${end} — ${durStr(minutesOf(s))} — ${money(shiftAmount(s, fallbackRate))}`);
    }
    lines.push(`За роботу: ${durStr(t.minutes)} — ${money(t.workAmount)}`);
  }
  if (expenses.length) {
    lines.push('', 'Витрати:');
    for (const e of expenses) lines.push(`• ${dayLabel(e.date)}, ${e.description || 'витрата'} — ${money(expenseAmount(e))}`);
    lines.push(`Разом витрати: ${money(t.expensesAmount)}`);
  }
  lines.push('', `До сплати: ${money(t.total)}`);
  return lines.join('\n');
}
