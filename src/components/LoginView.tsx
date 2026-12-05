import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState, type FormEvent } from 'react';
import type { Store } from '../store';
import { Section } from './ui';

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
    } catch (err) {
      const code = (err as { code?: string }).code ?? '';
      setError(
        code === 'auth/network-request-failed' ? 'Немає інтернету. Перевірте з’єднання й спробуйте ще раз'
        : code === 'auth/too-many-requests' ? 'Забагато спроб. Зачекайте кілька хвилин'
        : 'Невірний email або пароль',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Container maxWidth="xs" sx={{ mt: '15vh', px: 1.5 }}>
      <Section sx={{ textAlign: 'center' }}>
        <Typography component="h1" variant="h4" sx={{ fontWeight: 700 }}>Няня ⏱</Typography>
        <Typography color="text.secondary" sx={{ mt: 1, mb: 1 }}>Увійдіть, щоб бачити спільні дані</Typography>
        <form onSubmit={submit}>
          <TextField label="Email" type="email" autoComplete="username" required
            value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextField label="Пароль" type="password" autoComplete="current-password" required
            value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" fullWidth size="large" variant="contained" sx={{ mt: 1.5 }} disabled={busy}>
            {busy ? 'Входимо…' : 'Увійти'}
          </Button>
          <Typography color="error" sx={{ mt: 1, minHeight: '1.5em' }}>{error}</Typography>
        </form>
      </Section>
    </Container>
  );
}
