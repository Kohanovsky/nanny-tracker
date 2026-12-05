import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { STORE_ERROR_EVENT } from './store/types';

const ToastContext = createContext<(msg: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<{ id: number; msg: string }[]>([]);

  const toast = useCallback((msg: string) => {
    const id = Date.now() + Math.random();
    setItems((xs) => [...xs, { id, msg }]);
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 3500);
  }, []);

  // Помилки фонового запису в базу
  useEffect(() => {
    const onError = (e: Event) => toast('Помилка збереження: ' + String((e as CustomEvent).detail?.message ?? e));
    window.addEventListener(STORE_ERROR_EVENT, onError);
    return () => window.removeEventListener(STORE_ERROR_EVENT, onError);
  }, [toast]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toasts">
        {items.map((t) => <div key={t.id} className="toast">{t.msg}</div>)}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
