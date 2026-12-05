import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { ukUA } from '@mui/x-date-pickers/locales';
import 'dayjs/locale/uk';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { theme } from './theme';
import { ConfirmProvider } from './confirm';
import { ToastProvider } from './toast';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      {/* Календарі українською; тиждень у локалі uk починається з понеділка */}
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="uk"
        localeText={ukUA.components.MuiLocalizationProvider.defaultProps.localeText}>
      <ToastProvider>
        <ConfirmProvider>
          <App />
        </ConfirmProvider>
      </ToastProvider>
      </LocalizationProvider>
    </ThemeProvider>
  </StrictMode>,
);

// Service worker — лише в зібраній версії (у dev-режимі заважав би оновленням)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
