import { createTheme } from '@mui/material/styles';

// Тема MUI: кольори ті самі, що були в styles.css. Світла/темна — автоматично за налаштуваннями системи.
export const theme = createTheme({
  cssVariables: true,
  colorSchemes: {
    light: {
      palette: {
        primary: { main: '#5b4bdb' },
        success: { main: '#1f9d55' },
        error: { main: '#d64545' },
        background: { default: '#f4f3fa', paper: '#ffffff' },
      },
    },
    dark: {
      palette: {
        primary: { main: '#8b7dff' },
        success: { main: '#2fbf6c' },
        error: { main: '#ef6161' },
        background: { default: '#121118', paper: '#1d1c26' },
      },
    },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiCard: { defaultProps: { elevation: 0 }, styleOverrides: { root: { borderRadius: 16 } } },
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiTextField: { defaultProps: { fullWidth: true, margin: 'dense' } },
  },
});
