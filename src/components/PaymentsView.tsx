import { useApp } from '../AppContext';
import { dayLabel, durStr, money } from '../lib/calc';

export function PaymentsView() {
  const { data, openModal } = useApp();
  const list = [...data.payments].sort((a, b) => b.date - a.date);

  if (!list.length) return <div className="card center muted">Виплат ще не було</div>;

  return (
    <section className="card">
      {list.map((p) => (
        <div className="item" key={p.id} onClick={() => openModal({ kind: 'payment', id: p.id })}>
          <div>
            <b>{dayLabel(p.date)}.{new Date(p.date).getFullYear()}</b>
            <div className="muted small">
              {durStr(p.minutes || 0)} · робота {money(p.workAmount || 0)} · витрати {money(p.expensesAmount || 0)}
            </div>
          </div>
          <div className="amt">{money(p.total || 0)}</div>
        </div>
      ))}
    </section>
  );
}
