import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState, type FormEvent } from 'react';
import { useApp } from '../AppContext';
import { durStr, fromInputDT, minutesOf, money, shiftAmount, shiftRate, toInputDT } from '../lib/calc';
import { Modal } from './Modal';

const shrink = { inputLabel: { shrink: true } } as const;

export function ShiftModal({ id }: { id?: string }) {
  const { store, data, rate, myName, run, toast, closeModal } = useApp();
  const s = id ? data.shifts.find((x) => x.id === id) : undefined;
  const paid = !!s?.paymentId;
  const isRunning = !!s && s.end == null;

  const [form, setForm] = useState(() => {
    const now = Date.now();
    return {
      start: toInputDT(s?.start ?? now - 3 * 3600_000),
      end: s ? (s.end != null ? toInputDT(s.end) : '') : toInputDT(now),
      rate: String(s ? shiftRate(s, rate) || '' : rate || ''),
      note: s?.note ?? '',
    };
  });
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  if (id && !s) return null; // запис видалили з іншого пристрою

  const start = fromInputDT(form.start);
  const end = fromInputDT(form.end);
  const r = Number(form.rate) || 0;
  const invalid = start != null && end != null && end <= start;
  const preview = start == null ? '' : invalid
    ? '⚠️ «Пішла» має бути пізніше, ніж «Прийшла»'
    : `${durStr(minutesOf({ start, end }))} × ${r} ₴ = ${money(shiftAmount({ start, end, rate: r }, r))}`;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (paid || start == null || invalid) return;
    const running = data.shifts.find((x) => x.end == null);
    if (end == null && running && running.id !== s?.id) { toast('Вже є незавершена зміна'); return; }
    const v = { start, end, rate: r, note: form.note.trim() };
    if (s) run(store.update('shifts', s.id, v));
    else run(store.add('shifts', { ...v, createdBy: myName, paymentId: null }));
    closeModal();
  };

  const remove = () => {
    if (!s || !confirm('Видалити цю зміну?')) return;
    run(store.remove('shifts', s.id));
    closeModal();
  };

  return (
    <Modal
      title={s ? 'Зміна' : 'Нова зміна'}
      onClose={closeModal}
      onSubmit={submit}
      actions={<>
        {s && !paid && <Button color="error" sx={{ mr: 'auto' }} onClick={remove}>Видалити</Button>}
        <Button color="inherit" onClick={closeModal}>{paid ? 'Закрити' : 'Скасувати'}</Button>
        {!paid && <Button type="submit" variant="contained" disabled={invalid}>Зберегти</Button>}
      </>}
    >
      {paid && (
        <Alert severity="warning" sx={{ mb: 1 }}>
          Цю зміну вже оплачено. Щоб її змінити, скасуйте виплату у вкладці «Виплати».
        </Alert>
      )}
      <TextField label="Прийшла" type="datetime-local" required disabled={paid} slotProps={shrink}
        value={form.start} onChange={set('start')} />
      <TextField label="Пішла" type="datetime-local" required={!isRunning} disabled={paid} slotProps={shrink}
        helperText={isRunning ? 'Порожньо — няня ще тут' : undefined}
        value={form.end} onChange={set('end')} />
      <TextField label="Ставка, ₴/год" type="number" required disabled={paid}
        slotProps={{ htmlInput: { min: 0, step: 0.01, inputMode: 'decimal' } }}
        value={form.rate} onChange={set('rate')} />
      <TextField label="Нотатка" placeholder="необов'язково" disabled={paid}
        value={form.note} onChange={set('note')} />
      <Typography sx={{ fontWeight: 600, mt: 1.5, minHeight: '1.5em' }}>{preview}</Typography>
    </Modal>
  );
}
