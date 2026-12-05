import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command, mode }) => {
  // Продакшн-збірка без конфігу Firebase зібралася б «успішно», а на сайті показала б білий екран.
  // Тому зупиняємо збірку одразу з зрозумілою підказкою.
  const env = loadEnv(mode, process.cwd());
  if (command === 'build' && !env.VITE_DEMO && !env.VITE_EMULATOR && !env.VITE_FIREBASE_PROJECT_ID) {
    throw new Error('Немає конфігу Firebase: скопіюйте .env.local.example у .env.local і заповніть його');
  }

  return {
    plugins: [react()],
    base: './',
    server: { port: 5173 },
    // Firebase SDK ~650 КБ (окремий шматок), основний із MUI і календарем ~790 КБ (≈230 КБ gzip)
    build: { chunkSizeWarningLimit: 850 },
  };
});
