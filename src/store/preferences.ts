import { create } from 'zustand';

import type { ThemeMode } from '@/theme/semantic';

export type { ThemeMode };

export interface PreferencesState {
  themeMode: ThemeMode;
  onboardingCompleted: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  setOnboardingCompleted: (completed: boolean) => void;
}

export const usePreferencesStore = create<PreferencesState>((set) => ({
  themeMode: 'system',
  onboardingCompleted: false,
  setThemeMode: (themeMode) => set({ themeMode }),
  setOnboardingCompleted: (onboardingCompleted) => set({ onboardingCompleted }),
}));
