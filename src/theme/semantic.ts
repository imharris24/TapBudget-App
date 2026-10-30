export type ColorSchemeName = 'light' | 'dark';

export interface SemanticColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  text: string;
  textMuted: string;
  textOnPrimary: string;
  primary: string;
  primaryPressed: string;
  success: string;
  danger: string;
  warning: string;
  info: string;
  overlay: string;
}

export const lightColors: SemanticColors = {
  background: '#FBF8F4',
  surface: '#FFFFFF',
  surfaceMuted: '#F2EEE8',
  border: '#12100E',
  text: '#12100E',
  textMuted: '#5C554D',
  textOnPrimary: '#FFFFFF',
  primary: '#FF8A5C',
  primaryPressed: '#F26B3A',
  success: '#2E7D32',
  danger: '#C62828',
  warning: '#B26A00',
  info: '#1565C0',
  overlay: 'rgba(18,16,14,0.45)',
};

export const darkColors: SemanticColors = {
  background: '#12100E',
  surface: '#1E1B18',
  surfaceMuted: '#2A2723',
  border: '#3A3630',
  text: '#F7F3EE',
  textMuted: '#A9A29A',
  textOnPrimary: '#FFFFFF',
  primary: '#FF9E73',
  primaryPressed: '#FF8A5C',
  success: '#8BD97A',
  danger: '#FF6B6B',
  warning: '#FFB74D',
  info: '#64B5F6',
  overlay: 'rgba(0,0,0,0.6)',
};

export function resolveColors(scheme: ColorSchemeName): SemanticColors {
  return scheme === 'dark' ? darkColors : lightColors;
}
