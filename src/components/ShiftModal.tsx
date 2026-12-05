import AddRounded from '@mui/icons-material/AddRounded';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useApp } from '../AppContext';
import { useConfirm } from '../confirm';
import {
  durStr, expenseAmount, fromInputDate, fromInputDT, isSameDay, minutesOf, money, round2, shiftAmount, shiftRate, sum,
  timeStr, toInputDate, toInputDT, dayLabel,
} from '../lib/calc';
import type { Shift } from '../lib/types';
import { tint } from '../theme';
import { QUICK_EXPENSES } from './ExpenseModal';
import { ExpenseItem, ItemList } from './Items';
import { DateTimeInput } from './DateInputs';
import { Modal } from './Modal';


/** Невеликий запас для «майбутнього» часу: годинники телефонів трохи розходяться */
const FUTURE_SLACK = 5 * 60_000;

/** Витрати того дня, коли була зміна: список і швидке додавання прямо у вікні зміни */
function DayExpenses({ shift, disabled }: { shift: Shift; disabled: boolean }) {
  const { store, data, myName, run, toast } = useApp();
  const [what, setWhat] = useState('');
  const [amount, setAmount] = useState('');
  const amountRef = useRef<HTMLInputElement>(null);

  const list = data.expenses.filter((e) => isSameDay(e.date, shift.start)).sort((a, b) => a.date - b.date);
  const canAdd = what.trim() !== '' && Number(amount) > 0;

  const add = () => {
    if (!canAdd) return;
    run(store.add('expenses', {
      description: what.trim(),
      amount: round2(Number(amount)),
      date: fromInputDate(toInputDate(shift.start))!, // полудень дня зміни
      createdBy: myName,
      paymentId: null,
    }));
    toast(`Додано: ${what.trim()}, ${money(Number(amount))}`);
    setWhat('');
    setAmount('');
  };
  // Enter у полях витрати додає витрату, а не зберігає всю зміну
  const onEnter = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); add(); } };

  return (
    <Box sx={{ mt: 2, pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 0.5 }}>
        <Typography sx={{ fontWeight: 700 }}>Витрати цього дня</Typography>
        <Typography variant="body2" color="text.secondary">{money(sum(list, expenseAmount))}</Typography>
      </Stack>
      {list.length > 0 ? (
        <ItemList>{list.map((e) => <ExpenseItem key={e.id} expense={e} back={{ kind: 'shift', id: shift.id }} />)}</ItemList>
      ) : (
        <Typography variant="body2" color="text.secondary">Немає</Typography>
      )}
      {!disabled && (
        <>
          <Stack direction="row" useFlexGap spacing={0.75} sx={{ flexWrap: 'wrap', mt: 2 }}>
            {QUICK_EXPENSES.map((q) => (
              <Chip key={q} label={q} variant={what === q ? 'filled' : 'outlined'} color={what === q ? 'primary' : 'default'}
                onClick={() => { setWhat(q); amountRef.current?.focus(); }} />
            ))}
          </Stack>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 2 }}>
            <TextField label="Що купила" size="small" value={what} onChange={(e) => setWhat(e.target.value)} onKeyDown={onEnter} />
            <TextField label="₴" size="small" type="number" inputRef={amountRef} sx={{ maxWidth: 100 }}
              slotProps={{ htmlInput: { min: 0, step: 0.01, inputMode: 'decimal' } }}
              value={amount} onChange={(e) => setAmount(e.target.value)} onKeyDown={onEnter} />
            <IconButton color="primary" disabled={!canAdd} onClick={add} aria-label="Додати витрату"
              sx={{ mt: 0.5, bgcolor: canAdd ? tint('primary', 0.12) : undefined }}>
              <AddRounded />
            </IconButton>
          </Stack>
        </>
      )}
    </Box>
  );
}

export function ShiftModal({ id }: { id?: string }) {
  const { store, data, rate, myName, run, toast, closeModal } = useApp();
  const confirm = useConfirm();
  const s = id ? data.shifts.find((x) => x.id === id) : undefined;
  const paid = !!s?.paymentId;
  const isRunning = !!s && s.end == null;
  const [wasRunning] = useState(isRunning);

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
  const nowMs = Date.now();
  // Інша зміна, з якою ця перетинається в часі (незавершену рахуємо до «зараз»)
  const overlap = start == null ? undefined : data.shifts.find((x) => x.id !== s?.id
    && x.start < (end ?? nowMs) && start < (x.end ?? nowMs));
  const problem =
    start == null ? ''
    : end != null && end <= start ? '«Пішла» має бути пізніше, ніж «Прийшла»'
    : start > nowMs + FUTURE_SLACK ? '«Прийшла» не може бути в майбутньому'
    : end != null && end > nowMs + FUTURE_SLACK ? '«Пішла» не може бути в майбутньому'
    : overlap ? `Перетинається з іншою зміною: ${dayLabel(overlap.start)}, ${timeStr(overlap.start)}–${overlap.end != null ? timeStr(overlap.end) : 'зараз'}`
    : '';
  const invalid = problem !== '';
  const preview = start == null ? '' : invalid
    ? `⚠️ ${problem}`
    : `${durStr(minutesOf({ start, end }))} × ${r} ₴ = ${money(shiftAmount({ start, end, rate: r }, r))}`;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (paid || start == null || invalid) return;
    const running = data.shifts.find((x) => x.end == null);
    if (end == null && running && running.id !== s?.id) { toast('Вже є незавершена зміна'); return; }
    // Поки вікно було відкрите, зміну завершили з іншого телефона — не «відкриваємо» її знову
    const keepEnd = end == null && wasRunning && s?.end != null ? s.end : end;
    const v = { start, end: keepEnd, rate: r, note: form.note.trim() };
    if (s) run(store.update('shifts', s.id, v));
    else run(store.add('shifts', { ...v, createdBy: myName, paymentId: null }));
    closeModal();
  };

  const remove = async () => {
    if (!s || !await confirm({ title: 'Видалити зміну?', text: 'Витрати цього дня залишаться.', ok: 'Видалити', danger: true })) return;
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
      <DateTimeInput label="Прийшла" required disabled={paid} maxMs={nowMs + FUTURE_SLACK}
        value={form.start} onChange={(v) => setForm({ ...form, start: v })} />
      <DateTimeInput label="Пішла" required={!isRunning} disabled={paid} clearable={isRunning} maxMs={nowMs + FUTURE_SLACK}
        helperText={isRunning ? 'Порожньо — няня ще тут' : undefined}
        value={form.end} onChange={(v) => setForm({ ...form, end: v })} />
      <TextField label="Ставка, ₴/год" type="number" required disabled={paid}
        slotProps={{ htmlInput: { min: 0, step: 0.01, inputMode: 'decimal' } }}
        value={form.rate} onChange={set('rate')} />
      <TextField label="Нотатка" placeholder="необов'язково" disabled={paid}
        value={form.note} onChange={set('note')} />
      <Typography sx={{ fontWeight: 600, mt: 1.5, minHeight: '1.5em' }}>{preview}</Typography>
      {s && <DayExpenses shift={s} disabled={paid} />}
    </Modal>
  );
}
