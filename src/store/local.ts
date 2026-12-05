// Демо-режим: усе зберігається в localStorage цього браузера, без синхронізації.
import type { Collections, Data, Settings } from '../lib/types';
import type { Store } from './types';

const KEY = 'nanny-tracker-demo-v1';

interface DB {
  shifts: Record<string, Collections['shifts']>;
  expenses: Record<string, Collections['expenses']>;
  payments: Record<string, Collections['payments']>;
  settings: Settings;
}

const empty = (): DB => ({ shifts: {}, expenses: {}, payments: {}, settings: {} });

function load(): DB {
  try {
    return { ...empty(), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return empty();
  }
}

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function createLocalStore(): Store {
  let db = load();
  const listeners = new Set<(d: Data) => void>();
  const snapshot = (): Data => ({
    shifts: Object.values(db.shifts).map((x) => ({ ...x })),
    expenses: Object.values(db.expenses).map((x) => ({ ...x })),
    payments: Object.values(db.payments).map((x) => ({ ...x })),
    settings: { ...db.settings },
  });
  const emit = () => listeners.forEach((cb) => cb(snapshot()));
  const save = () => {
    localStorage.setItem(KEY, JSON.stringify(db));
    emit();
  };

  // Синхронізація між вкладками одного браузера
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      db = load();
      emit();
    }
  });

  return {
    mode: 'local',
    onAuth(cb) {
      cb({ email: null });
      return () => {};
    },
    async signIn() {},
    async signOut() {},
    subscribe(cb) {
      listeners.add(cb);
      cb(snapshot());
      return () => listeners.delete(cb);
    },
    async add(col, data) {
      const id = newId();
      (db[col] as Record<string, unknown>)[id] = { ...data, id };
      save();
      return id;
    },
    async update(col, id, patch) {
      if (!db[col][id]) throw new Error('Запис уже видалено');
      Object.assign(db[col][id], patch);
      save();
    },
    async remove(col, id) {
      delete db[col][id];
      save();
    },
    async saveSettings(patch) {
      db.settings = { ...db.settings, ...patch };
      save();
    },
    async pay(payment, shiftIds, expenseIds) {
      // Як і в Firestore, виплата атомарна: якщо якогось запису вже немає — нічого не змінюємо
      if (shiftIds.some((s) => !db.shifts[s]) || expenseIds.some((e) => !db.expenses[e])) {
        throw new Error('Частину записів уже змінили або видалили. Відкрийте розрахунок ще раз');
      }
      const id = newId();
      db.payments[id] = { ...payment, id };
      shiftIds.forEach((s) => { db.shifts[s].paymentId = id; });
      expenseIds.forEach((e) => { db.expenses[e].paymentId = id; });
      save();
    },
    async unpay(paymentId, shiftIds, expenseIds) {
      shiftIds.forEach((s) => { if (db.shifts[s]) db.shifts[s].paymentId = null; });
      expenseIds.forEach((e) => { if (db.expenses[e]) db.expenses[e].paymentId = null; });
      delete db.payments[paymentId];
      save();
    },
  };
}
