import { useState, type FormEvent } from 'react';
import { useApp } from '../AppContext';
import { durStr, fromInputDT, minutesOf, money, shiftAmount, shiftRate, toInputDT } from '../lib/calc';
import { Modal } from './Modal';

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
    if (start == null || invalid) return;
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
    <Modal onClose={closeModal}>
      <h2>{s ? 'Зміна' : 'Нова зміна'}</h2>
      {paid && <p className="note">Цю зміну вже оплачено. Щоб її змінити, скасуйте виплату у вкладці «Виплати».</p>}
      <form onSubmit={submit}>
        <fieldset disabled={paid}>
          <label>Прийшла
            <input type="datetime-local" required value={form.start} onChange={set('start')} />
          </label>
          <label>Пішла{isRunning && <span className="muted small"> (порожньо — ще тут)</span>}
            <input type="datetime-local" required={!isRunning} value={form.end} onChange={set('end')} />
          </label>
          <label>Ставка, ₴/год
            <input type="number" min="0" step="0.01" inputMode="decimal" required value={form.rate} onChange={set('rate')} />
          </label>
          <label>Нотатка
            <input value={form.note} placeholder="необов'язково" onChange={set('note')} />
          </label>
        </fieldset>
        <div className="preview">{preview}</div>
        <div className="modal-actions">
          {s && !paid && <button type="button" className="danger" onClick={remove}>Видалити</button>}
          <button type="button" onClick={closeModal}>{paid ? 'Закрити' : 'Скасувати'}</button>
          {!paid && <button type="submit" className="primary" disabled={invalid}>Зберегти</button>}
        </div>
      </form>
    </Modal>
  );
}
