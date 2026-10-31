import { create } from 'zustand';

import type { ThemeMode } from '@/theme/semantic';

export type { ThemeMode };

export interface PreferencesState {
  themeMode: ThemeMode;
  onboardingCompleted: boolean;
  reduceMotionOverride: boolean | null;
  hapticsEnabled: boolean;
  screenshotBlocked: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  setOnboardingCompleted: (completed: boolean) => void;
  setReduceMotionOverride: (override: boolean | null) => void;
  setHapticsEnabled: (enabled: boolean) => void;
  setScreenshotBlocked: (blocked: boolean) => void;
}

export const usePreferencesStore = create<PreferencesState>((set) => ({
  themeMode: 'system',
  onboardingCompleted: false,
  reduceMotionOverride: null,
  hapticsEnabled: true,
  screenshotBlocked: false,
  setThemeMode: (themeMode) => set({ themeMode }),
  setOnboardingCompleted: (onboardingCompleted) => set({ onboardingCompleted }),
  setReduceMotionOverride: (reduceMotionOverride) => set({ reduceMotionOverride }),
  setHapticsEnabled: (hapticsEnabled) => set({ hapticsEnabled }),
  setScreenshotBlocked: (screenshotBlocked) => set({ screenshotBlocked }),
}));
