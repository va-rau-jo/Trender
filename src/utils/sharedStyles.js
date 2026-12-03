/**
 * Design tokens shared by the whole app.
 * Palette: white canvas, warm orange accent, dark grey surfaces, black.
 */
export const SHARED_STYLES = {
  // Core palette
  ACCENT: '#ff7a1a',
  ACCENT_DARK: '#e8650a',
  // Darker orange for small accent text on white (4.5:1 contrast)
  ACCENT_TEXT: '#b84f06',
  ACCENT_TINT: '#fff1e6',
  BLACK: '#0b0b0b',
  DARK: '#121212',
  DARK_SURFACE: '#1c1c1c',
  DARK_ELEVATED: '#262626',
  DARK_LINE: '#2e2e2e',
  WHITE: '#ffffff',
  CANVAS: '#f5f6f5',
  INK: '#0b0b0b',
  INK_SOFT: '#2a2a2a',
  MUTED: '#6b6f6c',
  SUBTLE: '#9a9e9b',
  ON_DARK_MUTED: '#a7a7a7',
  LINE: '#e6e8e6',
  SURFACE: '#ffffff',
  SURFACE_ALT: '#f3f4f3',
  BORDER: '1px solid #e6e8e6',
  DANGER: '#e5484d',
  FONT: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  MONO: 'ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", Menlo, monospace',

  // Shape and depth
  BORDER_RADIUS: '14px',
  BORDER_RADIUS_CIRCLE: '50%',
  BOX_SHADOW_SCALED: '0 1px 2px rgba(0, 0, 0, 0.04), 0 8px 24px rgba(0, 0, 0, 0.06)',
  CARD_SHADOW: '0 1px 2px rgba(0, 0, 0, 0.04), 0 12px 32px rgba(0, 0, 0, 0.06)',
  BUTTON_HOVER_COLOR: '#eef0ee',

  // Layout
  SIDEBAR_WIDTH: 232,
  PAGE_HEIGHT: '100vh',

  // Legacy names still used by a few components
  FONT_SIZE_SMALL: '13px',
  FONT_SIZE_MED: '14px',
  FONT_SIZE_LARGE: '15px',
  FONT_SIZE_XLARGE: '16px',
  FONT_SIZE_HEADER: '20px',
};
