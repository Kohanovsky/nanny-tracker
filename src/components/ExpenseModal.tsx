import { useRef, useState, type FormEvent } from 'react';
import { useApp } from '../AppContext';
import { fromInputDate, round2, toInputDate } from '../lib/calc';
import { Modal } from './Modal';

const QUICK_EXPENSES = ['Печиво', 'Банан', 'Фрукти', 'Сік', 'Таксі'];

export function ExpenseModal({ id }: { id?: string }) {
  const { store, data, myName, run, closeModal } = useApp();
  const e = id ? data.expenses.find((x) => x.id === id) : undefined;
  const paid = !!e?.paymentId;
  const amountRef = useRef<HTMLInputElement>(null);

  const [description, setDescription] = useState(e?.description ?? '');
  const [amount, setAmount] = useState(e ? String(e.amount) : '');
  const [date, setDate] = useState(toInputDate(e?.date ?? Date.now()));

  if (id && !e) return null;

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    const d = fromInputDate(date);
    if (d == null) return;
    const v = { description: description.trim(), amount: round2(Number(amount) || 0), date: d };
    if (e) run(store.update('expenses', e.id, v));
    else run(store.add('expenses', { ...v, createdBy: myName, paymentId: null }));
    closeModal();
  };

  const remove = () => {
    if (!e || !confirm('Видалити цю витрату?')) return;
    run(store.remove('expenses', e.id));
    closeModal();
  };

  return (
    <Modal onClose={closeModal}>
      <h2>{e ? 'Витрата' : 'Нова витрата'}</h2>
      {paid && <p className="note">Цю витрату вже оплачено. Щоб її змінити, скасуйте виплату у вкладці «Виплати».</p>}
      <form onSubmit={submit}>
        <fieldset disabled={paid}>
          <label>Що купила
            <input required value={description} placeholder="Печиво, банан…" onChange={(x) => setDescription(x.target.value)} />
          </label>
          <div className="chips">
            {QUICK_EXPENSES.map((q) => (
              <button type="button" className="chip" key={q} onClick={() => { setDescription(q); amountRef.current?.focus(); }}>{q}</button>
            ))}
          </div>
          <label>Сума, ₴
            <input ref={amountRef} type="number" min="0" step="0.01" inputMode="decimal" required value={amount} onChange={(x) => setAmount(x.target.value)} />
          </label>
          <label>Дата
            <input type="date" required value={date} onChange={(x) => setDate(x.target.value)} />
          </label>
        </fieldset>
        <div className="modal-actions">
          {e && !paid && <button type="button" className="danger" onClick={remove}>Видалити</button>}
          <button type="button" onClick={closeModal}>{paid ? 'Закрити' : 'Скасувати'}</button>
          {!paid && <button type="submit" className="primary">Зберегти</button>}
        </div>
      </form>
    </Modal>
  );
}
