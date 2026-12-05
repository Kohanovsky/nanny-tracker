import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { DEFAULT_RATE, useApp } from '../AppContext';
import { useConfirm } from '../confirm';
import { round2 } from '../lib/calc';
import { Section } from './ui';

/** Дні тижня в порядку пн–нд; номери як у Date.getDay() */
const WEEK: [number, string][] = [[1, 'пн'], [2, 'вт'], [3, 'ср'], [4, 'чт'], [5, 'пт'], [6, 'сб'], [0, 'нд']];

export function SettingsView() {
  const { store, user, data, myName, setMyName, workDays, run, toast } = useApp();
  const confirm = useConfirm();
  // Поля локальні: зберігаємо, коли людина вийшла з поля (onBlur)
  const [rate, setRate] = useState(String(data.settings.rate ?? (DEFAULT_RATE || '')));
  const [nanny, setNanny] = useState(data.settings.nannyName ?? '');
  const [me, setMe] = useState(myName);

  const saveRate = () => {
    const v = round2(Number(rate) || 0);
    if (v === (data.settings.rate ?? DEFAULT_RATE)) return;
    run(store.saveSettings({ rate: v }));
    toast('Збережено');
  };
  const saveNanny = () => {
    const v = nanny.trim();
    if (v === (data.settings.nannyName ?? '')) return;
    run(store.saveSettings({ nannyName: v }));
    toast('Збережено');
  };
  const saveMe = () => {
    const v = me.trim();
    if (v === myName) return;
    setMyName(v);
    toast('Збережено');
  };

  return (
    <>
      <Section>
        <TextField label="Ставка за годину, ₴" type="number"
          slotProps={{ htmlInput: { min: 0, step: 0.01, inputMode: 'decimal' } }}
          helperText="Нова ставка діє для нових змін. Уже записані зміни зберігають свою ставку."
          value={rate} onChange={(e) => setRate(e.target.value)} onBlur={saveRate} />
        <TextField label="Ім'я няні" placeholder="Няня"
          value={nanny} onChange={(e) => setNanny(e.target.value)} onBlur={saveNanny} />
        <TextField label="Ваше ім'я (на цьому пристрої)" placeholder="Наприклад, Саша"
          helperText="Підписує записи, щоб було видно, хто з вас їх додав."
          value={me} onChange={(e) => setMe(e.target.value)} onBlur={saveMe} />
      </Section>

      <Section title="Робочі дні няні">
        <ToggleButtonGroup
          value={workDays}
          onChange={(_, v: number[]) => {
            if (!v.length) { toast('Залиште хоча б один робочий день'); return; }
            run(store.saveSettings({ workDays: [...v].sort() }));
            toast('Збережено');
          }}
          fullWidth
          size="small"
          color="primary"
          sx={{ '& .MuiToggleButton-root': { py: 1, fontWeight: 700, textTransform: 'none' } }}
        >
          {WEEK.map(([n, label]) => <ToggleButton key={n} value={n}>{label}</ToggleButton>)}
        </ToggleButtonGroup>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Інші дні не показуються на діаграмі тижня (хіба що в цей день таки була зміна).
        </Typography>
      </Section>

      <Section>
        {store.mode === 'local' ? (
          <>
            <Chip label="демо-режим" size="small" color="warning" />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Дані зберігаються лише в цьому браузері.</Typography>
          </>
        ) : (
          <>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>Ви увійшли як {user.email}</Typography>
            <Button variant="outlined" color="inherit" onClick={async () => { if (await confirm({ title: 'Вийти з акаунта?', ok: 'Вийти' })) run(store.signOut()); }}>
              Вийти
            </Button>
          </>
        )}
      </Section>
    </>
  );
}
