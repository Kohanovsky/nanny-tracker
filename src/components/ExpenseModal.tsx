import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { useRef, useState, type FormEvent } from 'react';
import { useApp, type ModalState } from '../AppContext';
import { useConfirm } from '../confirm';
import { expenseAmount, fromInputDate, money, round2, toInputDate } from '../lib/calc';
import { Modal } from './Modal';

/** Швидкі кнопки витрат (використовуються й у вікні зміни) */
export const QUICK_EXPENSES = ['Печиво', 'Банан', 'Сік'];

/**
 * date — дата нової витрати за замовчуванням;
 * back — вікно, до якого повернутися після закриття (наприклад, зміна, з якої відкрили витрату)
 */
export function ExpenseModal({ id, date: defaultDate, back }: { id?: string; date?: number; back?: ModalState }) {
  const { store, data, myName, run, closeModal: close, openModal } = useApp();
  const confirm = useConfirm();
  const closeModal = () => (back ? openModal(back) : close());
  const e = id ? data.expenses.find((x) => x.id === id) : undefined;
  const paid = !!e?.paymentId;
  const amountRef = useRef<HTMLInputElement>(null);

  const [description, setDescription] = useState(e?.description ?? '');
  const [amount, setAmount] = useState(e ? String(e.amount) : '');
  const [date, setDate] = useState(toInputDate(e?.date ?? defaultDate ?? Date.now()));

  if (id && !e) return null;

  const valid = description.trim() !== '' && Number(amount) > 0;

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (paid) return;
    const d = fromInputDate(date);
    if (d == null || !valid) return;
    const v = { description: description.trim(), amount: round2(Number(amount) || 0), date: d };
    if (e) run(store.update('expenses', e.id, v));
    else run(store.add('expenses', { ...v, createdBy: myName, paymentId: null }));
    closeModal();
  };

  const remove = async () => {
    if (!e || !await confirm({ title: 'Видалити витрату?', text: `«${e.description}» на ${money(expenseAmount(e))}`, ok: 'Видалити', danger: true })) return;
    run(store.remove('expenses', e.id));
    closeModal();
  };

  return (
    <Modal
      title={e ? 'Витрата' : 'Нова витрата'}
      onClose={closeModal}
      onSubmit={submit}
      actions={<>
        {e && !paid && <Button color="error" sx={{ mr: 'auto' }} onClick={remove}>Видалити</Button>}
        <Button color="inherit" onClick={closeModal}>{paid ? 'Закрити' : 'Скасувати'}</Button>
        {!paid && <Button type="submit" variant="contained" disabled={!valid}>Зберегти</Button>}
      </>}
    >
      {paid && (
        <Alert severity="warning" sx={{ mb: 1 }}>
          Цю витрату вже оплачено. Щоб її змінити, скасуйте виплату у вкладці «Виплати».
        </Alert>
      )}
      <TextField label="Що купила" placeholder="Печиво, банан…" required disabled={paid}
        value={description} onChange={(x) => setDescription(x.target.value)} />
      {!paid && (
        <Stack direction="row" useFlexGap spacing={0.75} sx={{ flexWrap: 'wrap', my: 0.5 }}>
          {QUICK_EXPENSES.map((q) => (
            <Chip key={q} label={q} variant="outlined" onClick={() => { setDescription(q); amountRef.current?.focus(); }} />
          ))}
        </Stack>
      )}
      <TextField label="Сума, ₴" type="number" required disabled={paid} inputRef={amountRef}
        slotProps={{ htmlInput: { min: 0, step: 0.01, inputMode: 'decimal' } }}
        value={amount} onChange={(x) => setAmount(x.target.value)} />
      <TextField label="Дата" type="date" required disabled={paid} slotProps={{ inputLabel: { shrink: true } }}
        value={date} onChange={(x) => setDate(x.target.value)} />
    </Modal>
  );
}
