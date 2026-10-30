import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';

import {
  resolveColors,
  type ColorSchemeName,
  type SemanticColors,
  type ThemeMode,
} from './semantic';

export interface Theme {
  scheme: ColorSchemeName;
  colors: SemanticColors;
}

export interface ThemeContextValue {
  theme: Theme;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  toggle: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useThemeContext(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useThemeContext must be used within a ThemeProvider');
  }
  return context;
}

export function useTheme(): Theme {
  const context = useContext(ThemeContext);
  const systemScheme: ColorSchemeName = useColorScheme() === 'dark' ? 'dark' : 'light';

  if (context) {
    return context.theme;
  }

  return { scheme: systemScheme, colors: resolveColors(systemScheme) };
}
