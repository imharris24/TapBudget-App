import { renderHook } from '@testing-library/react-native';
import * as ReactNative from 'react-native';

import { useTheme } from '@/theme/useTheme';
import { darkColors, lightColors } from '@/theme/semantic';

describe('useTheme', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('resolves the light theme by default', async () => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('light');
    const { result } = await renderHook(() => useTheme());
    expect(result.current.scheme).toBe('light');
    expect(result.current.colors).toEqual(lightColors);
  });

  it('resolves the dark theme when the system scheme is dark', async () => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark');
    const { result } = await renderHook(() => useTheme());
    expect(result.current.scheme).toBe('dark');
    expect(result.current.colors).toEqual(darkColors);
  });

  it('falls back to light when the scheme is unavailable', async () => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue(null);
    const { result } = await renderHook(() => useTheme());
    expect(result.current.scheme).toBe('light');
  });
});
