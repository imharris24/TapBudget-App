import { useEffect, type ReactNode } from 'react';

import { useRecurringLifecycle } from '@/hooks/useRecurring';
import {
  configureNotificationHandler,
  ensureNotificationPermissions,
} from '@/services/notifications/permissions';
import { usePreferencesStore } from '@/store';

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const onboardingCompleted = usePreferencesStore((s) => s.onboardingCompleted);

  useEffect(() => {
    void configureNotificationHandler();
  }, []);

  useEffect(() => {
    if (!onboardingCompleted) {
      return;
    }
    void ensureNotificationPermissions().catch(() => undefined);
  }, [onboardingCompleted]);

  useRecurringLifecycle();

  return children;
}
