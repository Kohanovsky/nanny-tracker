import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined';
import PaymentsOutlined from '@mui/icons-material/PaymentsOutlined';
import SettingsOutlined from '@mui/icons-material/SettingsOutlined';
import TimerOutlined from '@mui/icons-material/TimerOutlined';
import BottomNavigation from '@mui/material/BottomNavigation';
import BottomNavigationAction from '@mui/material/BottomNavigationAction';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useCallback, useEffect, useMemo, useState, type ElementType, type ReactNode } from 'react';
import { AppContext, DEFAULT_RATE, DEFAULT_WORK_DAYS, type AppCtx, type ModalState, type Tab } from './AppContext';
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
import { useNow } from './lib/useNow';
import { tint } from './theme';
import { useToast } from './toast';

const TABS: [Tab, ElementType, string][] = [
  ['home', TimerOutlined, 'Головна'],
  ['history', ReceiptLongOutlined, 'Історія'],
  ['payments', PaymentsOutlined, 'Виплати'],
  ['settings', SettingsOutlined, 'Налаштування'],
];

/** Екран по центру: завантаження або помилка */
function Center({ children }: { children: ReactNode }) {
  return (
    <Stack spacing={2} sx={{ alignItems: 'center', justifyContent: 'center', minHeight: '60vh', px: 2, textAlign: 'center' }}>
      {children}
    </Stack>
  );
}

function Loading({ text }: { text: string }) {
  return <Center><CircularProgress /><Typography color="text.secondary">{text}</Typography></Center>;
}

const MY_NAME_KEY = 'myName';

/** «субота, 5 грудня» для шапки */
const TODAY = new Intl.DateTimeFormat('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' });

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
      <Center>
        <Typography>Не вдалося завантажити додаток. Перевірте інтернет.</Typography>
        <Button variant="contained" onClick={() => location.reload()}>Спробувати ще</Button>
      </Center>
    );
  }
  if (!store || user === undefined) return <Loading text="Завантаження…" />;
  if (!user) return <LoginView store={store} />;
  if (!data) return <Loading text="Завантаження даних…" />;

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
    rate: Number(data.settings.rate) || DEFAULT_RATE,
    nannyName: data.settings.nannyName || 'Няня',
    workDays: data.settings.workDays ?? DEFAULT_WORK_DAYS,
    myName, setMyName, toast, run,
    openModal: setModal, closeModal, setTab,
  }), [store, user, data, myName, setMyName, toast, run, closeModal, setTab]);

  return (
    <AppContext.Provider value={ctx}>
      <Container maxWidth="sm" disableGutters sx={{
        px: 1.5,
        pt: 'calc(env(safe-area-inset-top) + 8px)',
        pb: 'calc(env(safe-area-inset-bottom) + 104px)',
      }}>
        <Stack component="header" direction="row" spacing={1.5} sx={{ alignItems: 'center', px: 0.5, pt: 1, pb: 2 }}>
          <Box component="img" src="./icons/favicon.svg" alt="" sx={{ width: 44, height: 44, borderRadius: '14px', flexShrink: 0 }} />
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.2, '&::first-letter': { textTransform: 'uppercase' } }}>
              <TodayLabel />
            </Typography>
            <Typography component="h1" variant="h5" noWrap>{ctx.nannyName}</Typography>
          </Box>
          {store.mode === 'local' && <Chip label="демо" size="small" color="warning" variant="outlined" />}
          {store.mode === 'firebase' && isEmulator && <Chip label="локальна база" size="small" color="warning" variant="outlined" />}
        </Stack>
        <Stack component="main" spacing={1.5}>
          {tab === 'home' && <HomeView />}
          {tab === 'history' && <HistoryView />}
          {tab === 'payments' && <PaymentsView />}
          {tab === 'settings' && <SettingsView />}
        </Stack>
      </Container>

      {/* Плаваюча нижня панель з напівпрозорим «склом» */}
      <Paper component="nav" elevation={0} sx={{
        position: 'fixed', zIndex: 'appBar',
        left: 12, right: 12, mx: 'auto', maxWidth: 576, // як ширина вмісту Container sm (600 − 2×12)
        bottom: 'calc(env(safe-area-inset-bottom) + 12px)',
        borderRadius: '24px', overflow: 'hidden',
        border: 1, borderColor: 'divider',
        bgcolor: 'rgba(var(--mui-palette-background-paperChannel) / 0.82)',
        backdropFilter: 'saturate(180%) blur(16px)',
        boxShadow: '0 10px 30px rgba(20, 16, 60, 0.12)',
      }}>
        <BottomNavigation showLabels value={tab} onChange={(_, v: Tab) => setTab(v)} sx={{
          height: 68, bgcolor: 'transparent',
          '& .MuiBottomNavigationAction-root': { minWidth: 0, px: 0.5, color: 'text.secondary', gap: 0.25 },
          '& .MuiBottomNavigationAction-label': { fontSize: 11, fontWeight: 600, '&.Mui-selected': { fontSize: 11 } },
          '& .MuiSvgIcon-root': { width: 52, height: 30, py: 0.5, borderRadius: '99px', transition: 'background-color .2s' },
          '& .Mui-selected': { color: 'primary.main' },
          '& .Mui-selected .MuiSvgIcon-root': { bgcolor: tint('primary', 0.14) },
        }}>
          {TABS.map(([k, Icon, label]) => (
            <BottomNavigationAction key={k} value={k} label={label} icon={<Icon />} />
          ))}
        </BottomNavigation>
      </Paper>

      {modal?.kind === 'shift' && <ShiftModal id={modal.id} />}
      {modal?.kind === 'expense' && <ExpenseModal id={modal.id} date={modal.date} back={modal.back} />}
      {modal?.kind === 'pay' && <PayModal />}
      {modal?.kind === 'payment' && <PaymentModal id={modal.id} />}
    </AppContext.Provider>
  );
}

/** Сьогоднішня дата в шапці; оновлюється, якщо додаток відкритий після півночі */
function TodayLabel() {
  const now = useNow(60_000);
  return <>{TODAY.format(now)}</>;
}
