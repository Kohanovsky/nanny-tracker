import { useState } from 'react';
import { useApp } from '../AppContext';
import { round2 } from '../lib/calc';

export function SettingsView() {
  const { store, user, data, myName, setMyName, run, toast } = useApp();
  // Поля локальні: зберігаємо, коли людина вийшла з поля (onBlur)
  const [rate, setRate] = useState(String(data.settings.rate ?? ''));
  const [nanny, setNanny] = useState(data.settings.nannyName ?? '');
  const [me, setMe] = useState(myName);

  const saveRate = () => {
    const v = round2(Number(rate) || 0);
    if (v === (data.settings.rate ?? 0)) return;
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
      <section className="card form">
        <label>Ставка за годину, ₴
          <input type="number" min="0" step="0.01" inputMode="decimal" value={rate}
            onChange={(e) => setRate(e.target.value)} onBlur={saveRate} />
        </label>
        <p className="muted small">Нова ставка діє для нових змін. Уже записані зміни зберігають свою ставку.</p>
        <label>Ім'я няні
          <input value={nanny} placeholder="Няня" onChange={(e) => setNanny(e.target.value)} onBlur={saveNanny} />
        </label>
        <label>Ваше ім'я (на цьому пристрої)
          <input value={me} placeholder="Наприклад, Саша" onChange={(e) => setMe(e.target.value)} onBlur={saveMe} />
        </label>
        <p className="muted small">Підписує записи, щоб було видно, хто з вас їх додав.</p>
      </section>

      <section className="card">
        {store.mode === 'local' ? (
          <>
            <p><span className="badge warn">демо-режим</span></p>
            <p className="muted small">Дані зберігаються лише в цьому браузері.</p>
          </>
        ) : (
          <>
            <p className="muted small">Ви увійшли як {user.email}</p>
            <button onClick={() => { if (confirm('Вийти з акаунта?')) run(store.signOut()); }}>Вийти</button>
          </>
        )}
      </section>
    </>
  );
}
