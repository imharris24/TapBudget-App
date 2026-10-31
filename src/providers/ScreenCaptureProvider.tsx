import { allowScreenCaptureAsync, preventScreenCaptureAsync } from 'expo-screen-capture';
import { useEffect, type ReactNode } from 'react';

import { usePreferencesStore } from '@/store';

const SCREEN_CAPTURE_KEY = 'tapbudget-screenshot';

export function ScreenCaptureProvider({ children }: { children: ReactNode }) {
  const screenshotBlocked = usePreferencesStore((s) => s.screenshotBlocked);

  useEffect(() => {
    if (!screenshotBlocked) {
      return;
    }
    void preventScreenCaptureAsync(SCREEN_CAPTURE_KEY).catch(() => undefined);
    return () => {
      void allowScreenCaptureAsync(SCREEN_CAPTURE_KEY).catch(() => undefined);
    };
  }, [screenshotBlocked]);

  return children;
}
