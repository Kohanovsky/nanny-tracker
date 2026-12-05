import { createContext, useContext } from 'react';
import type { Data, User } from './lib/types';
import type { Store } from './store';

export type Tab = 'home' | 'history' | 'payments' | 'settings';

export type ModalState =
  | { kind: 'shift'; id?: string }
  | { kind: 'expense'; id?: string }
  | { kind: 'pay' }
  | { kind: 'payment'; id: string }
  | null;

export interface AppCtx {
  store: Store;
  user: User;
  data: Data;
  /** Поточна ставка з налаштувань */
  rate: number;
  nannyName: string;
  /** Ім'я, яким підписуються записи з цього пристрою */
  myName: string;
  setMyName(name: string): void;
  toast(msg: string): void;
  /** Запускає дію зі сховищем і показує помилку, якщо вона сталася */
  run(p: Promise<unknown>): void;
  openModal(m: ModalState): void;
  closeModal(): void;
  setTab(t: Tab): void;
}

export const AppContext = createContext<AppCtx | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp поза AppContext');
  return ctx;
}
