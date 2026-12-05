import type { Data, EditableCollection, ItemPatch, NewItem, Payment, Settings, User } from '../lib/types';

/** Спільний інтерфейс сховища: демо (localStorage) або Firebase */
export interface Store {
  mode: 'local' | 'firebase';
  onAuth(cb: (user: User | null) => void): () => void;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  subscribe(cb: (data: Data) => void, onError: (e: Error) => void): () => void;
  add<C extends EditableCollection>(col: C, data: NewItem<C>): Promise<string>;
  update<C extends EditableCollection>(col: C, id: string, patch: ItemPatch<C>): Promise<void>;
  remove(col: EditableCollection, id: string): Promise<void>;
  saveSettings(patch: Partial<Settings>): Promise<void>;
  /** Записує виплату й позначає зміни та витрати оплаченими — одним атомарним кроком */
  pay(payment: Omit<Payment, 'id'>, shiftIds: string[], expenseIds: string[]): Promise<void>;
  /** Скасовує виплату: записи знову стають неоплаченими */
  unpay(paymentId: string, shiftIds: string[], expenseIds: string[]): Promise<void>;
}

/** Помилки фонового запису (коли не чекаємо відповіді сервера) — показуємо тостом */
export const STORE_ERROR_EVENT = 'store-error';
export const reportStoreError = (e: unknown) =>
  window.dispatchEvent(new CustomEvent(STORE_ERROR_EVENT, { detail: e }));
