import { useCallback, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { usePreferencesStore } from '@/store/preferences';
import { resolveColors } from './semantic';
import { ThemeContext } from './useTheme';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const mode = usePreferencesStore((state) => state.themeMode);
  const setMode = usePreferencesStore((state) => state.setThemeMode);

  const scheme = mode === 'system' ? systemScheme : mode;
  const theme = useMemo(() => ({ scheme, colors: resolveColors(scheme) }), [scheme]);

  const toggle = useCallback(() => {
    setMode(scheme === 'dark' ? 'light' : 'dark');
  }, [scheme, setMode]);

  const value = useMemo(() => ({ theme, mode, setMode, toggle }), [theme, mode, setMode, toggle]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
