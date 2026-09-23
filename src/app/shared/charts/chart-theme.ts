export const CHART = {
  surface: '#ffffff',
  ink: '#0e2e21',
  secondary: '#4f6355',
  muted: '#87968b',
  grid: '#e5ebe6',
  baseline: '#c2cfc5',
  font: 'Poppins, ui-sans-serif, system-ui, sans-serif',
  series: ['#1f7a4d', '#d69a14', '#a4562f'],
  ordinal: ['#a8d5ba', '#6bb68c', '#2f8f60', '#175f3f'],
  status: {
    good: '#1f7a4d',
    warning: '#d9a514',
    serious: '#d1702a',
    critical: '#b8302f',
    neutral: '#9aa79f',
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
