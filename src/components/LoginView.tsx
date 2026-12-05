import { useState, type FormEvent } from 'react';
import type { Store } from '../store';

export function LoginView({ store }: { store: Store }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await store.signIn(email.trim(), password);
    } catch {
      setError('Невірний email або пароль');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card login">
      <h1>Няня ⏱</h1>
      <p className="muted">Увійдіть, щоб бачити спільні дані</p>
      <form onSubmit={submit}>
        <input type="email" placeholder="Email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" placeholder="Пароль" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="primary wide" disabled={busy}>{busy ? 'Входимо…' : 'Увійти'}</button>
        <p className="error">{error}</p>
      </form>
    </div>
  );
}
