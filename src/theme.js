import { createTheme } from '@material-ui/core/styles';
import { SHARED_STYLES as S } from './utils/sharedStyles';

/**
 * Material UI theme: orange primary actions (black text),
 * dark grey secondary actions, white surfaces.
 */
const theme = createTheme({
  palette: {
    primary: { main: S.ACCENT, dark: S.ACCENT_DARK, contrastText: S.BLACK },
    secondary: { main: S.DARK_SURFACE, contrastText: S.WHITE },
    error: { main: S.DANGER },
    text: { primary: S.INK, secondary: S.MUTED },
    background: { default: S.CANVAS, paper: S.WHITE },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: S.FONT,
    button: { fontWeight: 700, letterSpacing: 0, textTransform: 'none' },
  },
  overrides: {
    MuiButton: {
      root: { borderRadius: 999, padding: '8px 18px' },
      contained: {
        boxShadow: 'none',
        '&:hover': { boxShadow: 'none' },
        '&:active': { boxShadow: 'none' },
      },
      containedPrimary: {
        '&:hover': { backgroundColor: '#ff8f3d' },
      },
      containedSecondary: {
        '&:hover': { backgroundColor: S.DARK_ELEVATED },
      },
      outlined: { borderColor: '#d4d7d4', padding: '7px 17px' },
      outlinedPrimary: {
        borderColor: S.INK,
        color: S.INK,
        '&:hover': { backgroundColor: S.SURFACE_ALT, borderColor: S.INK },
      },
      sizeLarge: { fontSize: 16, padding: '12px 28px' },
    },
    MuiPaper: {
      rounded: { borderRadius: 16 },
      elevation1: { border: S.BORDER, boxShadow: '0 1px 2px rgba(0,0,0,0.04)' },
      elevation3: { border: S.BORDER, boxShadow: S.CARD_SHADOW },
    },
    MuiDialog: {
      paper: { borderRadius: 20 },
    },
    MuiLinearProgress: {
      root: { borderRadius: 999, height: 6 },
      colorPrimary: { backgroundColor: '#e3e6e3' },
      barColorPrimary: { backgroundColor: S.ACCENT_DARK },
    },
    MuiCircularProgress: {
      colorPrimary: { color: S.ACCENT_DARK },
    },
  },
});

export default theme;
