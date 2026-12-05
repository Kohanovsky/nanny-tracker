// Моделі даних. Поля збігаються з тим, що вже лежить у Firestore, тож старі записи читаються як є.

export interface Shift {
  id: string;
  /** Час приходу, мс від епохи */
  start: number;
  /** Час відходу; null — зміна ще триває */
  end: number | null;
  /** Ставка ₴/год на момент зміни; 0 — береться поточна з налаштувань */
  rate: number;
  note: string;
  createdBy: string;
  paymentId: string | null;
}

export interface Expense {
  id: string;
  description: string;
  amount: number;
  /** Дата витрати (полудень цього дня), мс */
  date: number;
  createdBy: string;
  paymentId: string | null;
}

export interface Payment {
  id: string;
  date: number;
  minutes: number;
  workAmount: number;
  expensesAmount: number;
  total: number;
  shiftCount: number;
  expenseCount: number;
  createdBy: string;
}

export interface Settings {
  rate?: number;
  nannyName?: string;
  /** Робочі дні няні: номери днів тижня як у Date.getDay() (0 — нд, 6 — сб). Немає — пн–пт */
  workDays?: number[];
}

export interface Data {
  shifts: Shift[];
  expenses: Expense[];
  payments: Payment[];
  settings: Settings;
}

export interface Collections {
  shifts: Shift;
  expenses: Expense;
  payments: Payment;
}

/** Колекції, які можна змінювати напряму (виплати — лише через pay/unpay) */
export type EditableCollection = 'shifts' | 'expenses';

export type NewItem<C extends EditableCollection> = Omit<Collections[C], 'id'>;
export type ItemPatch<C extends EditableCollection> = Partial<NewItem<C>>;

export interface User {
  email: string | null;
}
