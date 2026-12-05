import { createContext, useContext } from 'react';
import type { Data, User } from './lib/types';
import type { Store } from './store';

/**
 * Ставка за замовчуванням, поки її не задано в налаштуваннях.
 * Задається лише в dev-режимах (.env.demo, .env.emulator); у справжній базі — 0.
 */
export const DEFAULT_RATE = Number(import.meta.env.VITE_DEFAULT_RATE) || 0;

/** Робочі дні за замовчуванням: пн–пт (номери як у Date.getDay()) */
export const DEFAULT_WORK_DAYS = [1, 2, 3, 4, 5];

export type Tab = 'home' | 'history' | 'payments' | 'settings';

export type ModalState =
  | { kind: 'shift'; id?: string }
  | { kind: 'expense'; id?: string; date?: number; back?: ModalState }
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
  /** Робочі дні няні (як у Date.getDay()) */
  workDays: number[];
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
