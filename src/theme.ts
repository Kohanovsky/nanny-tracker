import { createTheme } from '@mui/material/styles';
import type {} from '@mui/x-date-pickers/themeAugmentation';

// Тема MUI. Світла/темна — автоматично за налаштуваннями системи.
// Напівпрозорі відтінки пишемо через CSS-змінні: rgba(var(--mui-palette-primary-mainChannel) / 0.12)

/** Напівпрозорий відтінок кольору палітри (працює і в світлій, і в темній темі) */
export const tint = (color: 'primary' | 'success' | 'error' | 'warning' | 'info', alpha: number) =>
  `rgba(var(--mui-palette-${color}-mainChannel) / ${alpha})`;

export const theme = createTheme({
  cssVariables: true,
  colorSchemes: {
    light: {
      palette: {
        primary: { main: '#5b4bdb' },
        success: { main: '#16a364' },
        error: { main: '#e5484d' },
        warning: { main: '#f2a900' },
        background: { default: '#f4f3fa', paper: '#ffffff' },
        text: { primary: '#1d1b2c', secondary: '#757190' },
        divider: 'rgba(29, 27, 44, 0.08)',
      },
    },
    dark: {
      palette: {
        primary: { main: '#8b7dff' },
        success: { main: '#2fbf7c' },
        error: { main: '#ff6369' },
        warning: { main: '#ffc83d' },
        background: { default: '#0f0e15', paper: '#1a1923' },
        text: { primary: '#efeef7', secondary: '#9d9ab3' },
        divider: 'rgba(255, 255, 255, 0.08)',
      },
    },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    h4: { fontWeight: 800, letterSpacing: '-0.02em' },
    h5: { fontWeight: 800, letterSpacing: '-0.02em' },
    subtitle1: { fontWeight: 700 },
    button: { textTransform: 'none', fontWeight: 650, letterSpacing: 0 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { fontVariantNumeric: 'tabular-nums', WebkitTapHighlightColor: 'transparent' },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 24,
          border: '1px solid',
          borderColor: theme.vars.palette.divider,
          boxShadow: '0 1px 2px rgba(20, 16, 60, 0.04), 0 8px 24px rgba(20, 16, 60, 0.05)',
          ...theme.applyStyles('dark', { boxShadow: 'none' }),
        }),
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 14 }, sizeLarge: { padding: '12px 22px', fontSize: 16 } },
    },
    MuiChip: { styleOverrides: { root: { borderRadius: 10, fontWeight: 600 } } },
    MuiTextField: { defaultProps: { fullWidth: true, margin: 'dense' } },
    MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 14 } } },
    MuiAlert: { styleOverrides: { root: { borderRadius: 18 } } },
    // ---------- Календар (MUI X Date Pickers) ----------
    MuiPickerPopper: {
      styleOverrides: {
        paper: ({ theme }) => ({
          borderRadius: 20, marginTop: 6, backgroundImage: 'none',
          border: '1px solid', borderColor: theme.vars.palette.divider,
          boxShadow: '0 16px 40px rgba(20, 16, 60, 0.16)',
        }),
      },
    },
    // Заголовок діалогу («5 грудня  11:30») — трохи менший, щоб влазив у вузький екран
    MuiDateTimePickerToolbar: {
      styleOverrides: { root: { '& .MuiPickersToolbarText-root': { fontSize: '2rem' }, '& .MuiDateTimePickerToolbar-separator': { fontSize: '2rem' } } },
    },
    MuiPickersLayout: { styleOverrides: { actionBar: { padding: '4px 12px 12px' } } },
    MuiDayCalendar: { styleOverrides: { weekDayLabel: { fontWeight: 700, textTransform: 'capitalize' } } },
    MuiPickerDay: {
      styleOverrides: {
        root: ({ theme }) => ({
          fontSize: 14, fontWeight: 500,
          '&[data-today]:not([data-selected]), &.MuiPickerDay-today:not(.Mui-selected)': { borderColor: theme.vars.palette.primary.main, color: theme.vars.palette.primary.main, fontWeight: 700 },
          '&.Mui-selected': { fontWeight: 800 },
        }),
      },
    },
    MuiMultiSectionDigitalClockSection: {
      styleOverrides: { item: { borderRadius: 10, margin: '2px 6px', width: 'auto', justifyContent: 'center', fontWeight: 600 } },
    },
  },
});
