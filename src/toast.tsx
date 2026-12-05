import Snackbar from '@mui/material/Snackbar';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { STORE_ERROR_EVENT } from './store/types';

const ToastContext = createContext<(msg: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  // Черга повідомлень: показуємо по одному
  const [queue, setQueue] = useState<{ id: number; msg: string }[]>([]);
  const [open, setOpen] = useState(false);
  const current = queue[0];

  const toast = useCallback((msg: string) => {
    setQueue((xs) => [...xs, { id: Date.now() + Math.random(), msg }]);
  }, []);

  useEffect(() => { if (current) setOpen(true); }, [current]);

  // Помилки фонового запису в базу
  useEffect(() => {
    const onError = (e: Event) => toast('Помилка збереження: ' + String((e as CustomEvent).detail?.message ?? e));
    window.addEventListener(STORE_ERROR_EVENT, onError);
    return () => window.removeEventListener(STORE_ERROR_EVENT, onError);
  }, [toast]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <Snackbar
        key={current?.id}
        open={open && !!current}
        message={current?.msg}
        autoHideDuration={3500}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        onClose={(_, reason) => { if (reason !== 'clickaway') setOpen(false); }}
        slotProps={{ transition: { onExited: () => setQueue((xs) => xs.slice(1)) } }}
        sx={{ top: 'calc(env(safe-area-inset-top) + 12px) !important' }}
      />
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
