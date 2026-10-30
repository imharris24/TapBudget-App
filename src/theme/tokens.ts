export const palette = {
  peach: '#FF8A5C',
  peachDeep: '#F26B3A',
  neonGreen: '#B4F04C',
  ink: '#12100E',
  paper: '#FBF8F4',
  white: '#FFFFFF',
  black: '#000000',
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
  lg: 20,
  pill: 999,
} as const;

export const borderWidth = {
  hairline: 1,
  strong: 2,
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
