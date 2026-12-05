import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { DEFAULT_RATE, useApp } from '../AppContext';
import { round2 } from '../lib/calc';
import { Section } from './ui';

export function SettingsView() {
  const { store, user, data, myName, setMyName, run, toast } = useApp();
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

      <Section>
        {store.mode === 'local' ? (
          <>
            <Chip label="демо-режим" size="small" color="warning" />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Дані зберігаються лише в цьому браузері.</Typography>
          </>
        ) : (
          <>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>Ви увійшли як {user.email}</Typography>
            <Button variant="outlined" color="inherit" onClick={() => { if (confirm('Вийти з акаунта?')) run(store.signOut()); }}>
              Вийти
            </Button>
          </>
        )}
      </Section>
    </>
  );
}
