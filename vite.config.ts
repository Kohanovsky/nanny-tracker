import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  server: { port: 5173 },
  // Firebase SDK сам по собі ~650 КБ; вантажиться окремим шматком
  build: { chunkSizeWarningLimit: 700 },
});
