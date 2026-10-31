import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { usePreferencesStore } from '@/store';

export function useReducedMotion(): boolean {
  const override = usePreferencesStore((s) => s.reduceMotionOverride);
  const [system, setSystem] = useState(false);

  useEffect(() => {
    let subscription: { remove: () => void } | undefined;
    try {
      if (typeof AccessibilityInfo.isReduceMotionEnabled === 'function') {
        AccessibilityInfo.isReduceMotionEnabled()
          .then(setSystem)
          .catch(() => undefined);
      }
      subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystem);
    } catch {
      subscription = undefined;
    }
    return () => subscription?.remove();
  }, []);

  return override ?? system;
}
