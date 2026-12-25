import { createTheme } from "@mui/material/styles";

/**
 * NexusCommerce design system — single source of truth.
 * Tailwind (index.css) mirrors the same tokens for layout utilities.
 */
export const theme = createTheme({
  palette: {
    primary: {
      main: "#4f46e5", // indigo-600
      dark: "#4338ca",
      light: "#818cf8",
      contrastText: "#ffffff",
    },
    secondary: { main: "#0d9488", dark: "#0f766e", light: "#5eead4" },
    error: { main: "#dc2626" },
    success: { main: "#16a34a" },
    warning: { main: "#d97706" },
    background: { default: "#f6f7fb", paper: "#ffffff" },
    text: { primary: "#0f172a", secondary: "#64748b" },
    divider: "#e6e8f0",
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif',
    h1: { fontWeight: 800, letterSpacing: "-0.03em" },
    h2: { fontWeight: 800, letterSpacing: "-0.025em" },
    h3: { fontWeight: 750, letterSpacing: "-0.02em" },
    h4: { fontWeight: 700, letterSpacing: "-0.015em" },
    h5: { fontWeight: 700 },
    h6: { fontWeight: 650 },
    button: { textTransform: "none", fontWeight: 600, letterSpacing: "0.01em" },
    body1: { lineHeight: 1.6 },
  },
  shadows: [
    "none",
    "0 1px 2px rgba(15,23,42,.06)",
    "0 2px 8px rgba(15,23,42,.07)",
    "0 4px 16px rgba(15,23,42,.08)",
    "0 8px 28px rgba(15,23,42,.09)",
    "0 12px 40px rgba(15,23,42,.10)",
    "0 16px 56px rgba(15,23,42,.11)",
    "0 20px 64px rgba(15,23,42,.12)",
    "0 24px 72px rgba(15,23,42,.13)",
    "0 28px 80px rgba(15,23,42,.14)",
    "0 32px 88px rgba(15,23,42,.15)",
    "0 36px 96px rgba(15,23,42,.16)",
    "0 40px 104px rgba(15,23,42,.17)",
    "0 44px 112px rgba(15,23,42,.18)",
    "0 48px 120px rgba(15,23,42,.19)",
    "0 52px 128px rgba(15,23,42,.20)",
    "0 56px 136px rgba(15,23,42,.21)",
    "0 60px 144px rgba(15,23,42,.22)",
    "0 64px 152px rgba(15,23,42,.23)",
    "0 68px 160px rgba(15,23,42,.24)",
    "0 72px 168px rgba(15,23,42,.25)",
    "0 76px 176px rgba(15,23,42,.26)",
    "0 80px 184px rgba(15,23,42,.27)",
    "0 84px 192px rgba(15,23,42,.28)",
    "0 88px 200px rgba(15,23,42,.29)",
  ],
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { WebkitFontSmoothing: "antialiased", MozOsxFontSmoothing: "grayscale" },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 10, paddingInline: 20 },
        contained: { boxShadow: "0 1px 2px rgba(79,70,229,.25)" },
        sizeLarge: { paddingBlock: 12, fontSize: "1rem" },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          borderRadius: 16,
          border: "1px solid #eceef6",
          transition: "transform .25s ease, box-shadow .25s ease, border-color .25s ease",
        },
      },
    },
    MuiTextField: {
      defaultProps: { size: "small" },
      styleOverrides: { root: { "& .MuiOutlinedInput-root": { borderRadius: 10 } } },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiPaper: { defaultProps: { elevation: 0 } },
    MuiDrawer: { styleOverrides: { paper: { border: "none" } } },
    MuiSnackbarContent: { styleOverrides: { root: { borderRadius: 12 } } },
  },
});
