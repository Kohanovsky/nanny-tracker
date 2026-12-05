import CookieOutlined from '@mui/icons-material/CookieOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import MoreTimeOutlined from '@mui/icons-material/MoreTimeOutlined';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import StopRounded from '@mui/icons-material/StopRounded';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import { keyframes } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { useApp } from '../AppContext';
import {
  addDays, dateStr, dayLabel, durStr, expenseAmount, isSameDay, minutesOf, money,
  shiftAmount, shiftRate, sum, timeStr, timerStr, totals, unpaid, weekLabel, weekStart,
} from '../lib/calc';
import { useNow } from '../lib/useNow';
import { tint } from '../theme';
import { IconBadge, Section, Stat } from './ui';

const pulse = keyframes`
  0% { box-shadow: 0 0 0 0 rgba(255,255,255,.7); }
  70% { box-shadow: 0 0 0 10px rgba(255,255,255,0); }
  100% { box-shadow: 0 0 0 0 rgba(255,255,255,0); }
`;

/** Велика кольорова картка-статус угорі екрана */
function Hero({ gradient, children }: { gradient: string; children: ReactNode }) {
  return (
    <Card sx={{
      position: 'relative', overflow: 'hidden', color: '#fff', border: 0, p: 2.75, textAlign: 'center',
      background: gradient, boxShadow: '0 14px 34px rgba(40, 30, 120, 0.22)',
      // декоративні «бульбашки»
      '&::before, &::after': { content: '""', position: 'absolute', borderRadius: '50%', bgcolor: 'rgba(255,255,255,.1)' },
      '&::before': { width: 220, height: 220, top: -90, right: -70 },
      '&::after': { width: 140, height: 140, bottom: -70, left: -40 },
      '& > *': { position: 'relative', zIndex: 1 },
    }}>
      {children}
    </Card>
  );
}

const heroButton = {
  mt: 2.5, py: 1.75, fontSize: 19, fontWeight: 800, borderRadius: '18px', bgcolor: '#fff',
  boxShadow: '0 6px 16px rgba(0,0,0,.12)', '&:hover': { bgcolor: 'rgba(255,255,255,.92)' },
} as const;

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
        <Hero gradient="linear-gradient(140deg, #12b76a 0%, #0e9384 100%)">
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'center', alignItems: 'center', opacity: 0.95 }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#fff', animation: `${pulse} 1.8s infinite` }} />
            <Typography sx={{ fontWeight: 600 }}>
              {nannyName} з нами з {timeStr(running.start)}
              {!isSameDay(running.start, now) && ` (${dateStr(running.start)})`}
            </Typography>
          </Stack>
          <Typography sx={{ fontSize: 60, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, mt: 1.5 }}>
            {timerStr(running.start, now)}
          </Typography>
          <Box sx={{ display: 'inline-block', mt: 1, px: 1.5, py: 0.5, borderRadius: '99px', bgcolor: 'rgba(255,255,255,.18)', fontWeight: 700 }}>
            {money(shiftAmount(running, rate, now))}
          </Box>
          <Button fullWidth variant="contained" startIcon={<StopRounded />} sx={{ ...heroButton, color: 'error.main' }} onClick={stop}>
            Няня пішла
          </Button>
          <Button size="small" startIcon={<EditOutlined />} sx={{ mt: 1, color: 'rgba(255,255,255,.85)', fontWeight: 500 }}
            onClick={() => openModal({ kind: 'shift', id: running.id })}>
            змінити час приходу
          </Button>
        </Hero>
      ) : (
        <Hero gradient="linear-gradient(140deg, #7b6cff 0%, #4a36d1 100%)">
          <Typography sx={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.01em' }}>Зараз няні немає</Typography>
          <Typography sx={{ opacity: 0.8, mt: 0.5 }}>Натисніть, щойно {nannyName.toLowerCase()} прийде</Typography>
          <Button fullWidth variant="contained" startIcon={<PlayArrowRounded />} sx={{ ...heroButton, color: 'success.main' }} onClick={start}>
            Няня прийшла
          </Button>
        </Hero>
      )}

      {!rate && (
        <Alert severity="warning">
          Вкажіть ставку за годину в{' '}
          <Link component="button" variant="body2" sx={{ verticalAlign: 'baseline' }} onClick={() => setTab('settings')}>налаштуваннях</Link>.
        </Alert>
      )}

      <Section>
        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>До сплати</Typography>
        <Typography sx={{ fontSize: 36, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.2, mb: 1.5 }}>
          {money(due.total)}
        </Typography>
        <Stack direction="row" spacing={1}>
          <Stat label={`Години · ${u.shifts.length}`} value={durStr(due.minutes)} />
          <Stat label="За роботу" value={money(due.workAmount)} />
          <Stat label={`Витрати · ${u.expenses.length}`} value={money(due.expensesAmount)} />
        </Stack>
        {running && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1.25 }}>
            Поточна зміна ще триває — її буде враховано після завершення.
          </Typography>
        )}
        <Button fullWidth size="large" variant="contained" sx={{ mt: 2 }}
          disabled={!u.shifts.length && !u.expenses.length} onClick={() => openModal({ kind: 'pay' })}>
          Розрахуватися
        </Button>
      </Section>

      <Stack direction="row" spacing={1.5}>
        <QuickAction icon={<CookieOutlined />} color="warning" label="Витрата" hint="печиво, сік…"
          onClick={() => openModal({ kind: 'expense' })} />
        <QuickAction icon={<MoreTimeOutlined />} color="primary" label="Зміна" hint="вручну"
          onClick={() => openModal({ kind: 'shift' })} />
      </Stack>

      <WeekCard now={now} />
    </>
  );
}

function QuickAction({ icon, color, label, hint, onClick }: {
  icon: ReactNode; color: 'primary' | 'warning'; label: string; hint: string; onClick: () => void;
}) {
  return (
    <Card sx={{ flex: 1 }}>
      <ButtonBase onClick={onClick} sx={{ width: '100%', p: 1.75, justifyContent: 'flex-start', gap: 1.5, textAlign: 'left' }}>
        <IconBadge color={color}>{icon}</IconBadge>
        <Box>
          <Typography sx={{ fontWeight: 700, lineHeight: 1.2 }}>+ {label}</Typography>
          <Typography variant="caption" color="text.secondary">{hint}</Typography>
        </Box>
      </ButtonBase>
    </Card>
  );
}

/** Тиждень у вигляді стовпчикової діаграми годин по днях */
function WeekCard({ now }: { now: number }) {
  const { data, rate } = useApp();
  const ws = weekStart(now);
  const we = addDays(ws, 7);
  const shifts = data.shifts.filter((s) => s.start >= ws && s.start < we);
  const expenses = data.expenses.filter((e) => e.date >= ws && e.date < we);
  const total = sum(shifts, (s) => shiftAmount(s, rate, now)) + sum(expenses, expenseAmount);

  const allDays = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(ws, i);
    const next = addDays(ws, i + 1);
    return { day, mins: sum(shifts.filter((s) => s.start >= day && s.start < next), (s) => minutesOf(s, now)) };
  });
  // Субота й неділя — вихідні няні: показуємо їх, лише якщо в цей день таки була зміна
  const days = allDays.filter(({ day, mins }) => mins > 0 || ![0, 6].includes(new Date(day).getDay()));
  const max = Math.max(...days.map((d) => d.mins), 60);
  const hours = (m: number) => (m >= 60 ? `${Math.round(m / 6) / 10}` : `${m}хв`).replace('.', ',');
  const empty = days.every((d) => !d.mins);

  return (
    <Section title="Цей тиждень" aside={weekLabel(ws)}>
      {empty && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Цього тижня змін ще не було
        </Typography>
      )}
      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'flex-end', height: empty ? 48 : 132, mt: 1 }}>
        {days.map(({ day, mins }) => {
          const today = isSameDay(day, now);
          return (
            <Stack key={day} spacing={0.5} sx={{ flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
              <Typography variant="caption" sx={{ fontWeight: 700, color: mins ? 'text.primary' : 'transparent', fontSize: 11 }}>
                {mins ? hours(mins) : '·'}
              </Typography>
              <Box sx={{
                width: '100%', maxWidth: 34, borderRadius: '8px',
                height: mins ? `${Math.max(8, (mins / max) * 88)}px` : '6px',
                bgcolor: mins ? (today ? 'primary.main' : tint('primary', 0.35)) : 'divider',
                transition: 'height .3s',
              }} />
              <Typography variant="caption" sx={{
                fontSize: 11, fontWeight: today ? 800 : 500, color: today ? 'primary.main' : 'text.secondary',
              }}>
                {dayLabel(day).split(',')[0]}
              </Typography>
            </Stack>
          );
        })}
      </Stack>
      <Stack direction="row" sx={{ justifyContent: 'space-between', mt: 2, pt: 1.5, borderTop: 1, borderColor: 'divider' }}>
        <Typography color="text.secondary">Разом {durStr(sum(allDays, (d) => d.mins))}</Typography>
        <Typography sx={{ fontWeight: 800 }}>{money(total)}</Typography>
      </Stack>
    </Section>
  );
}
