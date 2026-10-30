export const palette = {
  brand: {
    50: '#EBFBF3',
    100: '#D2F7E4',
    300: '#79E3AE',
    400: '#00C951',
    500: '#00B549',
    600: '#00A141',
    700: '#008D39',
    900: '#006529',
  },
  brandDark: {
    50: '#F3FDF5',
    100: '#C8E6C9',
    300: '#81C784',
    400: '#66BB6A',
    500: '#25D366',
    600: '#128C7E',
    700: '#075E54',
    900: '#034140',
  },
  gray: {
    50: '#F8FAFC',
    100: '#F1F5F9',
    200: '#E2E8F0',
    300: '#CBD5E1',
    400: '#94A3B8',
    500: '#64748B',
    600: '#475569',
    700: '#334155',
    800: '#1E293B',
    900: '#0B121E',
  },
  success: {
    50: '#E8F5E9',
    500: '#00B327',
    600: '#128C7E',
  },
  warning: {
    50: '#FFFBEB',
    500: '#F59E0B',
    600: '#D97706',
  },
  danger: {
    50: '#FEF2F2',
    500: '#EF4444',
    600: '#DC2626',
  },
  destructive: '#FF5260',
  accent: {
    cyan: '#06B6D4',
    iris: '#A855F7',
    sun: '#FACC15',
  },
  white: '#FFFFFF',
  black: '#0B121E',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const spacingScale = [4, 8, 12, 16, 20, 24, 32, 40, 48, 64] as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 9999,
} as const;

export const borderWidth = {
  hairline: 1,
} as const;

export const shadows = {
  card: {
    shadowColor: '#101828',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  floating: {
    shadowColor: '#101828',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 6,
  },
  modal: {
    shadowColor: '#101828',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 10,
  },
} as const;

export const iconSize = {
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
} as const;

export const screenGutter = {
  small: 16,
  large: 20,
} as const;

export const maxContentWidth = 640 as const;
