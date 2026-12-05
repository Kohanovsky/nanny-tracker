import type { FirebaseOptions } from 'firebase/app';
import { createLocalStore } from './local';
import type { Store } from './types';

export type { Store } from './types';

// Сховище створюється один раз на весь додаток: Firebase не можна ініціалізувати повторно
// (а React у dev-режимі навмисно запускає ефекти двічі)
let instance: Promise<Store> | null = null;

export function createStore(config: FirebaseOptions | null): Promise<Store> {
  instance ??= config
    // Firebase вантажимо окремим шматком, щоб демо-режим його не тягнув
    ? import('./firebase').then(({ createFirebaseStore }) => createFirebaseStore(config))
    : Promise.resolve(createLocalStore());
  return instance;
}
