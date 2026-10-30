export type ColorSchemeName = 'light' | 'dark';
export type ThemeMode = ColorSchemeName | 'system';

export interface SemanticColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  borderSubtle: string;
  text: string;
  textMuted: string;
  textTertiary: string;
  textOnPrimary: string;
  primary: string;
  primaryPressed: string;
  primarySubtle: string;
  success: string;
  danger: string;
  warning: string;
  info: string;
  overlay: string;
}

export const lightColors: SemanticColors = {
  background: '#FAFBFA',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  border: '#E2E8F0',
  borderSubtle: '#F1F5F9',
  text: '#0B121E',
  textMuted: '#475569',
  textTertiary: '#94A3B8',
  textOnPrimary: '#FFFFFF',
  primary: '#00B549',
  primaryPressed: '#00A141',
  primarySubtle: '#EBFBF3',
  success: '#00B327',
  danger: '#EF4444',
  warning: '#D97706',
  info: '#06B6D4',
  overlay: 'rgba(11,18,26,0.45)',
};

export const darkColors: SemanticColors = {
  background: '#0B141A',
  surface: '#111B21',
  surfaceMuted: '#202C33',
  border: '#1E293B',
  borderSubtle: '#2A3942',
  text: '#F8FAFC',
  textMuted: '#CBD5E1',
  textTertiary: '#64748B',
  textOnPrimary: '#0B141A',
  primary: '#25D366',
  primaryPressed: '#128C7E',
  primarySubtle: '#034140',
  success: '#25D366',
  danger: '#FF5260',
  warning: '#FBBF24',
  info: '#22D3EE',
  overlay: 'rgba(0,0,0,0.6)',
};

export function resolveColors(scheme: ColorSchemeName): SemanticColors {
  return scheme === 'dark' ? darkColors : lightColors;
}
