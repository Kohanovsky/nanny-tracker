import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

// Власне вікно підтвердження замість window.confirm():
// системні вікна у PWA на iPhone виглядають чужорідно, а іноді й зовсім не показуються.

interface ConfirmOptions {
  title: string;
  text?: ReactNode;
  /** Текст кнопки підтвердження */
  ok?: string;
  /** Червона кнопка — для незворотних дій */
  danger?: boolean;
}

type Confirm = (o: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<Confirm>(async () => false);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  // Опції тримаємо й після закриття, щоб текст не зникав під час анімації
  const [req, setReq] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);

  const confirm = useCallback<Confirm>((o) => new Promise((resolve) => {
    setReq({ ...o, resolve });
    setOpen(true);
  }), []);

  const close = (v: boolean) => {
    req?.resolve(v);
    setOpen(false);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog open={open} onClose={() => close(false)} fullWidth maxWidth="xs"
        slotProps={{ paper: { sx: { borderRadius: '24px', backgroundImage: 'none' } } }}>
        <DialogTitle sx={{ fontWeight: 800 }}>{req?.title}</DialogTitle>
        {req?.text && (
          <DialogContent>
            <Typography color="text.secondary">{req.text}</Typography>
          </DialogContent>
        )}
        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button color="inherit" onClick={() => close(false)}>Ні</Button>
          <Button variant="contained" color={req?.danger ? 'error' : 'primary'} onClick={() => close(true)} autoFocus>
            {req?.ok ?? 'Так'}
          </Button>
        </DialogActions>
      </Dialog>
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmContext);
