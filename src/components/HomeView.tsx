import CookieOutlined from '@mui/icons-material/CookieOutlined';
import MoreTimeOutlined from '@mui/icons-material/MoreTimeOutlined';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useApp } from '../AppContext';
import {
  addDays, dateStr, dayLabel, durStr, expenseAmount, isSameDay, minutesOf, money,
  shiftAmount, shiftRate, sum, timeStr, timerStr, totals, unpaid, weekLabel, weekStart,
} from '../lib/calc';
import { useNow } from '../lib/useNow';
import { Row, Section } from './ui';

const bigButton = { mt: 1.5, py: 2.5, fontSize: 21, fontWeight: 700, borderRadius: 4.5 } as const;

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
        <Section sx={{
          textAlign: 'center',
          background: 'linear-gradient(160deg, var(--mui-palette-background-paper), rgba(var(--mui-palette-success-mainChannel) / 0.18))',
        }}>
          <Typography sx={{ fontSize: 17, mb: 1.5 }}>
            {nannyName} з нами з <b>{timeStr(running.start)}</b>
            {!isSameDay(running.start, now) && ` (${dateStr(running.start)})`}
          </Typography>
          <Typography sx={{ fontSize: 48, fontWeight: 700, fontVariantNumeric: 'tabular-nums', letterSpacing: 1, lineHeight: 1.2 }}>
            {timerStr(running.start, now)}
          </Typography>
          <Typography color="text.secondary">{money(shiftAmount(running, rate, now))}</Typography>
          <Button fullWidth variant="contained" color="error" sx={bigButton} onClick={stop}>Няня пішла</Button>
          <Button size="small" sx={{ mt: 1, color: 'text.secondary', textDecoration: 'underline', fontWeight: 400 }}
            onClick={() => openModal({ kind: 'shift', id: running.id })}>
            змінити час приходу
          </Button>
        </Section>
      ) : (
        <Section sx={{ textAlign: 'center' }}>
          <Typography sx={{ fontSize: 17 }}>Зараз няні немає</Typography>
          <Button fullWidth variant="contained" color="success" sx={bigButton} onClick={start}>Няня прийшла</Button>
        </Section>
      )}

      {!rate && (
        <Alert severity="warning">
          Вкажіть ставку за годину в{' '}
          <Link component="button" variant="body2" sx={{ verticalAlign: 'baseline' }} onClick={() => setTab('settings')}>налаштуваннях</Link>.
        </Alert>
      )}

      <Section title="До сплати">
        <Row label={`Години · ${u.shifts.length} змін`} value={durStr(due.minutes)} />
        <Row label="За роботу" value={money(due.workAmount)} />
        <Row label={`Витрати · ${u.expenses.length}`} value={money(due.expensesAmount)} />
        <Row total label="Разом" value={money(due.total)} />
        {running && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Поточна зміна ще триває — її буде враховано після завершення.
          </Typography>
        )}
        <Button fullWidth size="large" variant="contained" sx={{ mt: 1.5 }}
          disabled={!u.shifts.length && !u.expenses.length} onClick={() => openModal({ kind: 'pay' })}>
          Розрахуватися
        </Button>
      </Section>

      <Stack direction="row" spacing={1.25}>
        <Button fullWidth size="large" variant="outlined" startIcon={<CookieOutlined />}
          sx={{ bgcolor: 'background.paper' }} onClick={() => openModal({ kind: 'expense' })}>
          Витрата
        </Button>
        <Button fullWidth size="large" variant="outlined" startIcon={<MoreTimeOutlined />}
          sx={{ bgcolor: 'background.paper' }} onClick={() => openModal({ kind: 'shift' })}>
          Зміна вручну
        </Button>
      </Stack>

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
    <Section title="Цей тиждень" aside={weekLabel(ws)}>
      {Array.from({ length: 7 }, (_, i) => {
        const day = addDays(ws, i);
        const next = addDays(ws, i + 1);
        const m = sum(shifts.filter((s) => s.start >= day && s.start < next), (s) => minutesOf(s, now));
        return <Row key={day} label={dayLabel(day)} value={m ? durStr(m) : '—'} muted={!m} highlight={isSameDay(day, now)} />;
      })}
      <Row total label={durStr(sum(shifts, (s) => minutesOf(s, now)))} value={money(total)} />
    </Section>
  );
}
