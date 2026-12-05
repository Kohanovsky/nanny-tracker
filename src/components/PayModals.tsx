import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { useState, type ReactNode } from 'react';
import { useApp } from '../AppContext';
import { durStr, fullDateStr, money, totals, unpaid } from '../lib/calc';
import { ExpenseItem, ItemList, ShiftItem } from './Items';
import { Modal } from './Modal';
import { Row } from './ui';

function Summary({ minutes, workAmount, expensesAmount, total, totalLabel }:
  { minutes: number; workAmount: number; expensesAmount: number; total: number; totalLabel: string }) {
  return (
    <>
      <Row label="Години" value={durStr(minutes)} />
      <Row label="За роботу" value={money(workAmount)} />
      <Row label="Витрати" value={money(expensesAmount)} />
      <Row total label={totalLabel} value={money(total)} />
    </>
  );
}

/** Прокручуваний список записів усередині вікна */
function Records({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ maxHeight: '35vh', overflow: 'auto', mb: 1, px: 1, pb: 0.5, borderBottom: 1, borderColor: 'divider' }}>
      <ItemList>{children}</ItemList>
    </Box>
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
    <Modal
      title="Розрахунок"
      onClose={closeModal}
      actions={<>
        <Button color="inherit" onClick={closeModal}>Скасувати</Button>
        <Button variant="contained" color="success" onClick={confirmPay}>Оплачено ✓</Button>
      </>}
    >
      <Records>
        {snap.shifts.map((s) => <ShiftItem key={s.id} shift={s} />)}
        {snap.expenses.map((e) => <ExpenseItem key={e.id} expense={e} />)}
      </Records>
      <Summary {...snap} totalLabel="Разом до сплати" />
      {running && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Поточна зміна ще триває і не входить у цей розрахунок.
        </Typography>
      )}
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
    <Modal
      title={`Виплата ${fullDateStr(p.date)}`}
      onClose={closeModal}
      actions={<>
        <Button color="error" sx={{ mr: 'auto' }} onClick={unpay}>Скасувати виплату</Button>
        <Button color="inherit" onClick={closeModal}>Закрити</Button>
      </>}
    >
      <Records>
        {shifts.map((s) => <ShiftItem key={s.id} shift={s} />)}
        {expenses.map((e) => <ExpenseItem key={e.id} expense={e} />)}
      </Records>
      <Summary minutes={p.minutes || 0} workAmount={p.workAmount || 0} expensesAmount={p.expensesAmount || 0}
        total={p.total || 0} totalLabel="Сплачено" />
      {p.createdBy && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Записав(ла): {p.createdBy}</Typography>
      )}
    </Modal>
  );
}
