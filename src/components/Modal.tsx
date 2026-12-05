import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import type { FormEvent, ReactNode } from 'react';

/**
 * Модальне вікно. На телефоні виїжджає знизу (bottom sheet), на ширших екранах — по центру.
 * Якщо передано onSubmit, вміст стає формою (Enter і кнопка type="submit" працюють).
 */
export function Modal({ title, onClose, onSubmit, actions, children }: {
  title: ReactNode;
  onClose: () => void;
  onSubmit?: (e: FormEvent) => void;
  actions: ReactNode;
  children: ReactNode;
}) {
  const body = (
    <>
      <DialogTitle sx={{ fontWeight: 700 }}>{title}</DialogTitle>
      <DialogContent>{children}</DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>{actions}</DialogActions>
    </>
  );

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      sx={{
        '& .MuiDialog-container': { alignItems: { xs: 'flex-end', sm: 'center' } },
        '& .MuiDialog-paper': {
          m: { xs: 0, sm: 4 },
          width: '100%',
          maxWidth: { xs: '100%', sm: 560 },
          maxHeight: '92vh',
          borderRadius: { xs: '20px 20px 0 0', sm: '20px' },
          pb: 'env(safe-area-inset-bottom)',
        },
      }}
    >
      {onSubmit ? <form onSubmit={onSubmit} style={{ display: 'contents' }}>{body}</form> : body}
    </Dialog>
  );
}
