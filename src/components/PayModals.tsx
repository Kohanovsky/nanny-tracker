import { useState } from 'react';
import { useApp } from '../AppContext';
import { durStr, fullDateStr, money, totals, unpaid } from '../lib/calc';
import { ExpenseItem, ShiftItem } from './Items';
import { Modal } from './Modal';

function Summary({ minutes, workAmount, expensesAmount, total, totalLabel }:
  { minutes: number; workAmount: number; expensesAmount: number; total: number; totalLabel: string }) {
  return (
    <>
      <div className="row"><span>Години</span><span>{durStr(minutes)}</span></div>
      <div className="row"><span>За роботу</span><span>{money(workAmount)}</span></div>
      <div className="row"><span>Витрати</span><span>{money(expensesAmount)}</span></div>
      <div className="row total"><span>{totalLabel}</span><span>{money(total)}</span></div>
    </>
  );
}

/** Розрахунок: фіксує всі неоплачені записи на момент відкриття вікна */
export function PayModal() {
  const { store, data, rate, myName, run, toast, closeModal } = useApp();
  // Знімок на момент відкриття, щоб сума не «попливла», якщо хтось додасть запис паралельно
  const [snap] = useState(() => {
    const u = unpaid(data.shifts, data.expenses);
    return { ...u, ...totals(u.shifts, u.expenses, rate) };
  });
  const running = data.shifts.some((s) => s.end == null);

  const confirmPay = () => {
    run(store.pay({
      date: Date.now(),
      minutes: snap.minutes,
      workAmount: snap.workAmount,
      expensesAmount: snap.expensesAmount,
      total: snap.total,
      shiftCount: snap.shifts.length,
      expenseCount: snap.expenses.length,
      createdBy: myName,
    }, snap.shifts.map((s) => s.id), snap.expenses.map((e) => e.id)));
    closeModal();
    toast(`Записано виплату ${money(snap.total)}`);
  };

  return (
    <Modal onClose={closeModal}>
      <h2>Розрахунок</h2>
      <div className="list">
        {snap.shifts.map((s) => <ShiftItem key={s.id} shift={s} />)}
        {snap.expenses.map((e) => <ExpenseItem key={e.id} expense={e} />)}
      </div>
      <Summary {...snap} totalLabel="Разом до сплати" />
      {running && <p className="muted small">Поточна зміна ще триває і не входить у цей розрахунок.</p>}
      <div className="modal-actions">
        <button type="button" onClick={closeModal}>Скасувати</button>
        <button type="button" className="primary" onClick={confirmPay}>Оплачено ✓</button>
      </div>
    </Modal>
  );
}

/** Деталі виплати з можливістю її скасувати */
export function PaymentModal({ id }: { id: string }) {
  const { store, data, run, closeModal } = useApp();
  const p = data.payments.find((x) => x.id === id);
  if (!p) return null;
  const shifts = data.shifts.filter((s) => s.paymentId === id).sort((a, b) => a.start - b.start);
  const expenses = data.expenses.filter((e) => e.paymentId === id).sort((a, b) => a.date - b.date);

  const unpay = () => {
    if (!confirm('Скасувати виплату? Усі її записи знову стануть неоплаченими.')) return;
    run(store.unpay(id, shifts.map((s) => s.id), expenses.map((e) => e.id)));
    closeModal();
  };

  return (
    <Modal onClose={closeModal}>
      <h2>Виплата {fullDateStr(p.date)}</h2>
      <div className="list">
        {shifts.map((s) => <ShiftItem key={s.id} shift={s} />)}
        {expenses.map((e) => <ExpenseItem key={e.id} expense={e} />)}
      </div>
      <Summary minutes={p.minutes || 0} workAmount={p.workAmount || 0} expensesAmount={p.expensesAmount || 0}
        total={p.total || 0} totalLabel="Сплачено" />
      {p.createdBy && <p className="muted small">Записав(ла): {p.createdBy}</p>}
      <div className="modal-actions">
        <button type="button" className="danger" onClick={unpay}>Скасувати виплату</button>
        <button type="button" onClick={closeModal}>Закрити</button>
      </div>
    </Modal>
  );
}
