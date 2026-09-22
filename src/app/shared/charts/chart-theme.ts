export const CHART = {
  surface: '#ffffff',
  ink: '#101f42',
  secondary: '#4b5675',
  muted: '#8a93ad',
  grid: '#e7ebf3',
  baseline: '#c9d0e0',
  font: 'Poppins, ui-sans-serif, system-ui, sans-serif',
  series: ['#2a78d6', '#eb6834', '#1baf7a'],
  ordinal: ['#86b6ef', '#5598e7', '#256abf', '#184f95'],
  status: {
    good: '#0ca30c',
    warning: '#fab219',
    serious: '#ec835a',
    critical: '#d03b3b',
    neutral: '#a3abc2',
  },
} as const;

export const GRADE_BAND_AXIS: Record<string, string> = {
  C: 'C\nEn inicio',
  B: 'B\nEn proceso',
  A: 'A\nLogrado',
  AD: 'AD\nDestacado',
};

export const GRADE_BAND_LABELS: Record<string, string> = {
  C: 'C · En inicio',
  B: 'B · En proceso',
  A: 'A · Logro esperado',
  AD: 'AD · Destacado',
};

export const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

export const shortDate = (iso: string): string => {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) {
    return iso;
  }
  return new Date(year, month - 1, day).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
};

export const formatNumber = (value: number, decimals = 1): string =>
  value.toLocaleString('es-PE', { minimumFractionDigits: 0, maximumFractionDigits: decimals });

export const withAlpha = (hex: string, alpha: number): string => {
  const value = hex.replace('#', '');
  const red = parseInt(value.slice(0, 2), 16);
  const green = parseInt(value.slice(2, 4), 16);
  const blue = parseInt(value.slice(4, 6), 16);
  return `rgba(${red},${green},${blue},${alpha})`;
};
