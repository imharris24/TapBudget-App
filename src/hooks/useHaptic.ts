import { useCallback } from 'react';

import { hapticFeedback, type HapticKind } from '@/lib/haptics';
import { usePreferencesStore } from '@/store';
import { useReducedMotion } from './useReducedMotion';

export function useHaptic(): (kind?: HapticKind) => void {
  const reduceMotion = useReducedMotion();
  const hapticsEnabled = usePreferencesStore((s) => s.hapticsEnabled);

  return useCallback(
    (kind: HapticKind = 'light') => {
      if (reduceMotion || !hapticsEnabled) {
        return;
      }
      void hapticFeedback(kind);
    },
    [reduceMotion, hapticsEnabled],
  );
}
