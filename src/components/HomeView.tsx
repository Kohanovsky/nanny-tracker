import { useApp } from '../AppContext';
import {
  addDays, dateStr, dayLabel, durStr, expenseAmount, isSameDay, minutesOf, money,
  shiftAmount, shiftRate, sum, timeStr, timerStr, totals, unpaid, weekLabel, weekStart,
} from '../lib/calc';
import { useNow } from '../lib/useNow';

export function HomeView() {
  const { store, data, rate, nannyName, myName, run, toast, openModal, setTab } = useApp();
  const running = data.shifts.find((s) => s.end == null);
  // Поки няня з нами — оновлюємо щосекунди (таймер), інакше раз на хвилину
  const now = useNow(running ? 1000 : 60_000);

  const u = unpaid(data.shifts, data.expenses);
  const due = totals(u.shifts, u.expenses, rate, now);

  const start = () => {
    if (running) return;
    run(store.add('shifts', { start: Date.now(), end: null, rate, note: '', createdBy: myName, paymentId: null }));
  };
  const stop = () => {
    if (!running) return;
    const end = Date.now();
    const r = shiftRate(running, rate);
    run(store.update('shifts', running.id, { end, rate: r }));
    const done = { ...running, end, rate: r };
    toast(`Зміну завершено: ${durStr(minutesOf(done))}, ${money(shiftAmount(done, rate))}`);
  };

  return (
    <>
      {running ? (
        <section className="card status on">
          <div className="status-label">
            {nannyName} з нами з <b>{timeStr(running.start)}</b>
            {!isSameDay(running.start, now) && ` (${dateStr(running.start)})`}
          </div>
          <div className="timer">{timerStr(running.start, now)}</div>
          <div className="muted">{money(shiftAmount(running, rate, now))}</div>
          <button className="big stop" onClick={stop}>Няня пішла</button>
          <button className="link" onClick={() => openModal({ kind: 'shift', id: running.id })}>змінити час приходу</button>
        </section>
      ) : (
        <section className="card status">
          <div className="status-label">Зараз няні немає</div>
          <button className="big start" onClick={start}>Няня прийшла</button>
        </section>
      )}

      {!rate && (
        <div className="card warn">
          Вкажіть ставку за годину в <a onClick={() => setTab('settings')}>налаштуваннях</a>.
        </div>
      )}

      <section className="card">
        <h2>До сплати</h2>
        <div className="row"><span>Години · {u.shifts.length} змін</span><span>{durStr(due.minutes)}</span></div>
        <div className="row"><span>За роботу</span><span>{money(due.workAmount)}</span></div>
        <div className="row"><span>Витрати · {u.expenses.length}</span><span>{money(due.expensesAmount)}</span></div>
        <div className="row total"><span>Разом</span><span>{money(due.total)}</span></div>
        {running && <p className="muted small">Поточна зміна ще триває — її буде враховано після завершення.</p>}
        <button className="primary wide" disabled={!u.shifts.length && !u.expenses.length} onClick={() => openModal({ kind: 'pay' })}>
          Розрахуватися
        </button>
      </section>

      <div className="actions">
        <button onClick={() => openModal({ kind: 'expense' })}>🍪 + Витрата</button>
        <button onClick={() => openModal({ kind: 'shift' })}>🕑 + Зміна вручну</button>
      </div>

      <WeekCard now={now} />
    </>
  );
}

function WeekCard({ now }: { now: number }) {
  const { data, rate } = useApp();
  const ws = weekStart(now);
  const we = addDays(ws, 7);
  const shifts = data.shifts.filter((s) => s.start >= ws && s.start < we);
  const expenses = data.expenses.filter((e) => e.date >= ws && e.date < we);
  const total = sum(shifts, (s) => shiftAmount(s, rate, now)) + sum(expenses, expenseAmount);

  return (
    <section className="card">
      <h2>Цей тиждень <span className="muted small">{weekLabel(ws)}</span></h2>
      {Array.from({ length: 7 }, (_, i) => {
        const day = addDays(ws, i);
        const next = addDays(ws, i + 1);
        const m = sum(shifts.filter((s) => s.start >= day && s.start < next), (s) => minutesOf(s, now));
        const cls = ['row', m ? '' : 'muted', isSameDay(day, now) ? 'today' : ''].join(' ');
        return <div key={day} className={cls}><span>{dayLabel(day)}</span><span>{m ? durStr(m) : '—'}</span></div>;
      })}
      <div className="row total"><span>{durStr(sum(shifts, (s) => minutesOf(s, now)))}</span><span>{money(total)}</span></div>
    </section>
  );
}
