// Спільний режим: Firebase Auth + Firestore. Дані сім'ї лежать у families/main/...
import { initializeApp, type FirebaseOptions } from 'firebase/app';
import { connectAuthEmulator, getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import {
  collection, connectFirestoreEmulator, deleteDoc, doc, getFirestore, initializeFirestore, memoryLocalCache,
  onSnapshot, persistentLocalCache, persistentMultipleTabManager, setDoc, updateDoc, writeBatch,
  type Firestore,
} from 'firebase/firestore';
import { isEmulator } from '../firebaseConfig';
import type { Collections, Data, Settings } from '../lib/types';
import { reportStoreError, type Store } from './types';

const COLLECTIONS = ['shifts', 'expenses', 'payments'] as const;
const EMULATOR_HOST = '127.0.0.1';

export function createFirebaseStore(config: FirebaseOptions): Store {
  const app = initializeApp(config);
  const auth = getAuth(app);
  let fs: Firestore;
  if (isEmulator) {
    // Локальні емулятори; кеш у пам'яті, щоб після перезапуску емуляторів не бачити старих даних
    connectAuthEmulator(auth, `http://${EMULATOR_HOST}:9099`, { disableWarnings: true });
    fs = initializeFirestore(app, { localCache: memoryLocalCache() });
    connectFirestoreEmulator(fs, EMULATOR_HOST, 8181);
  } else {
    try {
      // Офлайн-кеш: додаток працює без інтернету, зміни долетять, коли зв'язок повернеться
      fs = initializeFirestore(app, {
        localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
      });
    } catch {
      fs = getFirestore(app);
    }
  }

  const col = (name: keyof Collections) => collection(fs, 'families', 'main', name);
  const settingsRef = doc(fs, 'families', 'main', 'settings', 'main');

  return {
    mode: 'firebase',
    onAuth(cb) {
      return onAuthStateChanged(auth, (u) => cb(u ? { email: u.email } : null));
    },
    async signIn(email, password) {
      await signInWithEmailAndPassword(auth, email, password);
    },
    signOut() {
      return signOut(auth);
    },
    subscribe(cb, onError) {
      const state: Data = { shifts: [], expenses: [], payments: [], settings: {} };
      // Віддаємо дані лише коли прийшли всі чотири джерела — інакше екран блимає неповними сумами
      const ready = new Set<string>();
      const markReady = (k: string) => ready.add(k);
      const emit = () => { if (ready.size === COLLECTIONS.length + 1) cb({ ...state }); };
      const unsubs = COLLECTIONS.map((name) =>
        onSnapshot(col(name), (snap) => {
          // Записи з бази приводимо до наших типів (структуру гарантує сам додаток)
          (state as unknown as Record<string, unknown[]>)[name] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          markReady(name);
          emit();
        }, onError));
      unsubs.push(onSnapshot(settingsRef, (d) => {
        state.settings = (d.data() as Settings | undefined) ?? {};
        markReady('settings');
        emit();
      }, onError));
      return () => unsubs.forEach((u) => u());
    },
    async add(name, data) {
      // Не чекаємо сервера: офлайн запис з'являється одразу, а на сервер піде пізніше
      const ref = doc(col(name));
      setDoc(ref, data).catch(reportStoreError);
      return ref.id;
    },
    async update(name, id, patch) {
      updateDoc(doc(col(name), id), patch).catch(reportStoreError);
    },
    async remove(name, id) {
      deleteDoc(doc(col(name), id)).catch(reportStoreError);
    },
    async saveSettings(patch) {
      setDoc(settingsRef, patch, { merge: true }).catch(reportStoreError);
    },
    async pay(payment, shiftIds, expenseIds) {
      const b = writeBatch(fs);
      const ref = doc(col('payments'));
      b.set(ref, payment);
      shiftIds.forEach((id) => b.update(doc(col('shifts'), id), { paymentId: ref.id }));
      expenseIds.forEach((id) => b.update(doc(col('expenses'), id), { paymentId: ref.id }));
      b.commit().catch(reportStoreError);
    },
    async unpay(paymentId, shiftIds, expenseIds) {
      const b = writeBatch(fs);
      shiftIds.forEach((id) => b.update(doc(col('shifts'), id), { paymentId: null }));
      expenseIds.forEach((id) => b.update(doc(col('expenses'), id), { paymentId: null }));
      b.delete(doc(col('payments'), paymentId));
      b.commit().catch(reportStoreError);
    },
  };
}
