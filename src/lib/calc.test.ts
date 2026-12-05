import { describe, expect, it } from 'vitest';
import {
  addMonths, durStr, minutesOf, monthName, monthTotals, payText, shiftAmount, totals, unpaid, weekStart, mondayStart,
} from './calc';
import type { Expense, Shift } from './types';

const H = 3600_000;
const M = 60_000;
const shift = (p: Partial<Shift>): Shift => ({
  id: 's', start: 0, end: null, rate: 0, note: '', createdBy: '', paymentId: null, ...p,
});
const expense = (p: Partial<Expense>): Expense => ({
  id: 'e', description: '', amount: 0, date: 0, createdBy: '', paymentId: null, ...p,
});

describe('minutesOf', () => {
  it('рахує до хвилини', () => {
    expect(minutesOf(shift({ start: 0, end: 2 * H + 17 * M }))).toBe(137);
  });
  it('незавершену зміну рахує до now', () => {
    expect(minutesOf(shift({ start: 0, end: null }), 45 * M)).toBe(45);
  });
  it('не буває від’ємним', () => {
    expect(minutesOf(shift({ start: 10 * M, end: 0 }))).toBe(0);
  });
});

describe('shiftAmount', () => {
  it('хвилини / 60 × ставка', () => {
    expect(shiftAmount(shift({ start: 0, end: 90 * M, rate: 150 }), 999)).toBe(225);
  });
  it('без ставки в зміні бере поточну', () => {
    expect(shiftAmount(shift({ start: 0, end: H, rate: 0 }), 120)).toBe(120);
  });
  it('округлює до копійок', () => {
    expect(shiftAmount(shift({ start: 0, end: 7 * M, rate: 100 }), 0)).toBe(11.67);
  });
});

describe('totals / unpaid', () => {
  const shifts = [
    shift({ id: 'a', start: 0, end: 3 * H, rate: 150 }),
    shift({ id: 'b', start: 5 * H, end: 6 * H, rate: 150, paymentId: 'p1' }),
    shift({ id: 'c', start: 8 * H, end: null, rate: 150 }),
  ];
  const expenses = [expense({ id: 'x', amount: 45.5 }), expense({ id: 'y', amount: 20, paymentId: 'p1' })];

  it('до сплати — лише завершені неоплачені зміни й неоплачені витрати', () => {
    const u = unpaid(shifts, expenses);
    expect(u.shifts.map((s) => s.id)).toEqual(['a']);
    expect(u.expenses.map((e) => e.id)).toEqual(['x']);
    expect(totals(u.shifts, u.expenses, 0)).toEqual({ minutes: 180, workAmount: 450, expensesAmount: 45.5, total: 495.5 });
  });
});

describe('mondayStart (графік пн–нд)', () => {
  it('повертає понеділок для будь-якого дня тижня', () => {
    expect(new Date(mondayStart(new Date(2026, 11, 5, 15).getTime()))).toEqual(new Date(2026, 10, 30)); // сб → пн 30.11
    expect(new Date(mondayStart(new Date(2026, 11, 6, 23).getTime()))).toEqual(new Date(2026, 10, 30)); // нд → той самий пн
    expect(new Date(mondayStart(new Date(2026, 11, 7, 0, 5).getTime()))).toEqual(new Date(2026, 11, 7)); // пн → сам
  });
});

describe('weekStart (тиждень сб–пт)', () => {
  it('п’ятниця належить тижню, що почався в суботу', () => {
    const fri = new Date(2026, 11, 4, 18, 0).getTime(); // пт 04.12.2026
    expect(new Date(weekStart(fri))).toEqual(new Date(2026, 10, 28)); // сб 28.11
  });
  it('субота починає новий тиждень', () => {
    const sat = new Date(2026, 11, 5, 9, 0).getTime();
    expect(new Date(weekStart(sat))).toEqual(new Date(2026, 11, 5));
  });
});

describe('durStr', () => {
  it('форматує', () => {
    expect(durStr(45)).toBe('45 хв');
    expect(durStr(185)).toBe('3 год 05 хв');
  });
});

describe('місяці', () => {
  it('monthTotals бере лише записи свого місяця', () => {
    const dec = new Date(2026, 11, 10, 9).getTime();
    const nov = new Date(2026, 10, 28, 9).getTime();
    const shifts = [shift({ start: dec, end: dec + 2 * H, rate: 100 }), shift({ start: nov, end: nov + 5 * H, rate: 100 })];
    const expenses = [expense({ date: dec, amount: 40 }), expense({ date: nov, amount: 999 })];
    expect(monthTotals(shifts, expenses, dec, 0)).toEqual({ minutes: 120, workAmount: 200, expensesAmount: 40, total: 240 });
  });
  it('addMonths переходить через рік', () => {
    expect(new Date(addMonths(new Date(2026, 11, 15).getTime(), 1)).getFullYear()).toBe(2027);
    expect(monthName(new Date(2026, 11, 1).getTime())).toBe('Грудень');
  });
});

describe('payText', () => {
  it('містить зміни, витрати й суму до сплати', () => {
    const d = new Date(2026, 11, 1, 9).getTime(); // вт, 01.12
    const s = [shift({ start: d, end: d + 3 * H, rate: 250 })];
    const e = [expense({ date: d, amount: 85, description: 'Печиво' })];
    const text = payText(s, e, 0, totals(s, e, 0));
    expect(text).toContain('Розрахунок за 01.12');
    expect(text).toContain('вт, 01.12, 09:00–12:00 — 3 год 00 хв — 750,00 ₴');
    expect(text).toContain('Печиво');
    expect(text.split('\n').at(-1)).toMatch(/^До сплати: 835,00/);
  });
});
