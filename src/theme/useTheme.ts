import { useColorScheme } from 'react-native';

import { resolveColors, type ColorSchemeName, type SemanticColors } from './semantic';

export interface Theme {
  scheme: ColorSchemeName;
  colors: SemanticColors;
}

export function useTheme(): Theme {
  const scheme: ColorSchemeName = useColorScheme() === 'dark' ? 'dark' : 'light';
  return { scheme, colors: resolveColors(scheme) };
}
