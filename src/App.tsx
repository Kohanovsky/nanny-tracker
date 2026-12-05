import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppContext, type AppCtx, type ModalState, type Tab } from './AppContext';
import { ExpenseModal } from './components/ExpenseModal';
import { HistoryView } from './components/HistoryView';
import { HomeView } from './components/HomeView';
import { LoginView } from './components/LoginView';
import { PaymentModal, PayModal } from './components/PayModals';
import { PaymentsView } from './components/PaymentsView';
import { SettingsView } from './components/SettingsView';
import { ShiftModal } from './components/ShiftModal';
import { firebaseConfig, isEmulator } from './firebaseConfig';
import type { Data, User } from './lib/types';
import { createStore, type Store } from './store';
import { useToast } from './toast';

const TABS: [Tab, string, string][] = [
  ['home', '⏱', 'Головна'],
  ['history', '📋', 'Історія'],
  ['payments', '💸', 'Виплати'],
  ['settings', '⚙️', 'Налаштування'],
];

const MY_NAME_KEY = 'myName';

export default function App() {
  const toast = useToast();
  const [store, setStore] = useState<Store | null>(null);
  const [loadError, setLoadError] = useState(false);
  // undefined — ще не знаємо; null — не увійшли
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    createStore(firebaseConfig).then(setStore, (e) => { console.error(e); setLoadError(true); });
  }, []);

  useEffect(() => store?.onAuth(setUser), [store]);

  useEffect(() => {
    if (!store || !user) { setData(null); return; }
    return store.subscribe(setData, (e) => toast('Немає доступу до даних: ' + e.message));
  }, [store, user, toast]);

  if (loadError) {
    return (
      <div className="card center">
        <p>Не вдалося завантажити додаток. Перевірте інтернет.</p>
        <button className="primary" onClick={() => location.reload()}>Спробувати ще</button>
      </div>
    );
  }
  if (!store || user === undefined) return <div className="card center muted">Завантаження…</div>;
  if (!user) return <LoginView store={store} />;
  if (!data) return <div className="card center muted">Завантаження даних…</div>;

  return <Shell store={store} user={user} data={data} />;
}

function Shell({ store, user, data }: { store: Store; user: User; data: Data }) {
  const toast = useToast();
  const [tab, setTabState] = useState<Tab>('home');
  const [modal, setModal] = useState<ModalState>(null);
  const [myName, setMyNameState] = useState(
    () => localStorage.getItem(MY_NAME_KEY) || (user.email ? user.email.split('@')[0] : ''),
  );

  const setTab = useCallback((t: Tab) => { setTabState(t); window.scrollTo(0, 0); }, []);
  const setMyName = useCallback((n: string) => { localStorage.setItem(MY_NAME_KEY, n); setMyNameState(n); }, []);
  const run = useCallback((p: Promise<unknown>) => { p.catch((e: Error) => toast('Помилка: ' + e.message)); }, [toast]);
  const closeModal = useCallback(() => setModal(null), []);

  const ctx: AppCtx = useMemo(() => ({
    store, user, data,
    rate: Number(data.settings.rate) || 0,
    nannyName: data.settings.nannyName || 'Няня',
    myName, setMyName, toast, run,
    openModal: setModal, closeModal, setTab,
  }), [store, user, data, myName, setMyName, toast, run, closeModal, setTab]);

  return (
    <AppContext.Provider value={ctx}>
      <header className="top">
        <h1>{ctx.nannyName}</h1>
        {store.mode === 'local' && <span className="badge warn">демо-режим</span>}
        {store.mode === 'firebase' && isEmulator && <span className="badge warn">локальна база</span>}
      </header>
      <main>
        {tab === 'home' && <HomeView />}
        {tab === 'history' && <HistoryView />}
        {tab === 'payments' && <PaymentsView />}
        {tab === 'settings' && <SettingsView />}
      </main>
      <nav className="tabs">
        {TABS.map(([k, icon, label]) => (
          <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>
            <span className="ico">{icon}</span>{label}
          </button>
        ))}
      </nav>

      {modal?.kind === 'shift' && <ShiftModal id={modal.id} />}
      {modal?.kind === 'expense' && <ExpenseModal id={modal.id} />}
      {modal?.kind === 'pay' && <PayModal />}
      {modal?.kind === 'payment' && <PaymentModal id={modal.id} />}
    </AppContext.Provider>
  );
}
