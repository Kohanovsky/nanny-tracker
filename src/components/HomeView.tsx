import CloseRounded from '@mui/icons-material/CloseRounded';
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
import { useEffect, useRef, type ReactNode } from 'react';
import { useApp } from '../AppContext';
import { useConfirm } from '../confirm';
import {
  addDays, addMonths, dateStr, dayLabel, durStr, expenseAmount, isSameDay, minutesOf, money, monthName, monthTotals,
  shiftAmount, shiftRate, sum, timeStr, timerStr, totals, unpaid, weekLabel, mondayStart,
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
      // clip, а не hidden: hidden-контейнер браузер може прокрутити до кнопки у фокусі, і верх картки «з'їжджає»
      position: 'relative', overflow: 'clip', color: '#fff', border: 0, p: 2.75, textAlign: 'center',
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

const heroLink = { color: 'rgba(255,255,255,.85)', fontWeight: 500 } as const;

/** Через скільки годин зміни показувати попередження «можливо, забули зупинити» */
const FORGOTTEN_AFTER_H = 12;

export function HomeView() {
  const { store, data, rate, nannyName, myName, run, toast, openModal, setTab } = useApp();
  const confirm = useConfirm();
  const runningAll = data.shifts.filter((s) => s.end == null).sort((a, b) => a.start - b.start);
  const running = runningAll[0];
  // Поки няня з нами — оновлюємо щосекунди (таймер), інакше раз на хвилину
  const now = useNow(running ? 1000 : 60_000);
  // Захист від подвійного натискання: друге натискання до оновлення даних не створить другу зміну
  const busy = useRef(false);
  useEffect(() => { busy.current = false; }, [running?.id]);

  const u = unpaid(data.shifts, data.expenses);
  const due = totals(u.shifts, u.expenses, rate, now);

  const start = () => {
    if (running || busy.current) return;
    busy.current = true;
    setTimeout(() => { busy.current = false; }, 3000);
    run(store.add('shifts', { start: Date.now(), end: null, rate, note: '', createdBy: myName, paymentId: null }));
  };
  const stop = () => {
    if (!running || busy.current) return;
    busy.current = true;
    setTimeout(() => { busy.current = false; }, 3000);
    // Якщо час приходу виправили на майбутнє, кінець не може бути раніше за початок
    const end = Math.max(Date.now(), running.start);
    const r = shiftRate(running, rate);
    run(store.update('shifts', running.id, { end, rate: r }));
    const done = { ...running, end, rate: r };
    toast(`Зміну завершено: ${durStr(minutesOf(done))}, ${money(shiftAmount(done, rate))}`);
  };
  const cancel = async () => {
    if (!running) return;
    const ok = await confirm({
      title: 'Скасувати зміну?',
      text: `Зміну, розпочату о ${timeStr(running.start)}, буде видалено, ніби її й не було.`,
      ok: 'Скасувати зміну',
      danger: true,
    });
    if (!ok) return;
    run(store.remove('shifts', running.id));
    toast('Зміну скасовано');
  };
  // Зміна триває підозріло довго — схоже, забули натиснути «Няня пішла»
  const forgotten = running && now - running.start > FORGOTTEN_AFTER_H * 3600_000;

  return (
    <>
      {runningAll.length > 1 && (
        <Alert severity="error">
          Є {runningAll.length} незавершені зміни (мабуть, «Няня прийшла» натиснули з двох телефонів).
          Відкрийте «Історію» та видаліть зайву.
        </Alert>
      )}
      {forgotten && (
        <Alert severity="warning" action={
          <Button color="inherit" size="small" sx={{ whiteSpace: 'nowrap' }}
            onClick={() => openModal({ kind: 'shift', id: running.id })}>
            Вказати час
          </Button>
        }>
          Зміна триває вже {Math.floor((now - running.start) / 3600_000)} год. Можливо, забули натиснути «Няня пішла»?
        </Alert>
      )}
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
          {/* Завжди видно, поки зміна триває: виправити час або скасувати випадково розпочату зміну */}
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'center', mt: 1 }}>
            <Button size="small" startIcon={<EditOutlined />} sx={heroLink}
              onClick={() => openModal({ kind: 'shift', id: running.id })}>
              змінити час
            </Button>
            <Button size="small" startIcon={<CloseRounded />} sx={heroLink} onClick={cancel}>
              скасувати зміну
            </Button>
          </Stack>
        </Hero>
      ) : (
        <Hero gradient="linear-gradient(140deg, #7b6cff 0%, #4a36d1 100%)">
          <Typography sx={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.01em' }}>Зараз няні немає</Typography>
          {/* Ім'я не переводимо в нижній регістр: «Оля» має лишатися «Оля» */}
          <Typography sx={{ opacity: 0.8, mt: 0.5 }}>Натисніть, щойно {nannyName === 'Няня' ? 'няня' : nannyName} прийде</Typography>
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
      <MonthCard now={now} />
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
  const { data, rate, workDays } = useApp();
  const ws = mondayStart(now); // графік — календарний тиждень пн–нд
  const we = addDays(ws, 7);
  const shifts = data.shifts.filter((s) => s.start >= ws && s.start < we);
  const expenses = data.expenses.filter((e) => e.date >= ws && e.date < we);
  const total = sum(shifts, (s) => shiftAmount(s, rate, now)) + sum(expenses, expenseAmount);

  const allDays = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(ws, i);
    const next = addDays(ws, i + 1);
    return { day, mins: sum(shifts.filter((s) => s.start >= day && s.start < next), (s) => minutesOf(s, now)) };
  });
  // Вихідні няні (за налаштуваннями) показуємо, лише якщо в цей день таки була зміна
  const days = allDays.filter(({ day, mins }) => mins > 0 || workDays.includes(new Date(day).getDay()));
  const max = Math.max(...days.map((d) => d.mins), 60);
  const hours = (m: number) => (m >= 60 ? `${Math.round(m / 6) / 10} г` : `${m} хв`).replace('.', ',');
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

/** Підсумки поточного місяця і, для довідки, минулого */
function MonthCard({ now }: { now: number }) {
  const { data, rate } = useApp();
  const cur = monthTotals(data.shifts, data.expenses, now, rate, now);
  const prevMs = addMonths(now, -1);
  const prev = monthTotals(data.shifts, data.expenses, prevMs, rate, now);
  // Відсоток «▲/▼» навмисно не показуємо: неповний поточний місяць проти повного минулого
  // завжди виглядав би як різке падіння

  return (
    <Section title={monthName(now)} aside="цей місяць">
      <Typography sx={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.2, mb: 1.5 }}>
        {money(cur.total)}
      </Typography>
      <Stack direction="row" spacing={1}>
        <Stat label="Години" value={durStr(cur.minutes)} />
        <Stat label="За роботу" value={money(cur.workAmount)} />
        <Stat label="Витрати" value={money(cur.expensesAmount)} />
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
        Минулий місяць ({monthName(prevMs).toLowerCase()}): {money(prev.total)} · {durStr(prev.minutes)}
      </Typography>
    </Section>
  );
}
