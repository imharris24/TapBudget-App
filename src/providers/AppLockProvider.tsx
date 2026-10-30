import { useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { SecurityLock } from '@/components/feature/SecurityLock';
import { pinService } from '@/services/security/pin';
import { useAppLockStore, getIdleTimeoutMs } from '@/services/security/lock';

export function AppLockProvider({ children }: { children: ReactNode }) {
  const isLocked = useAppLockStore((s) => s.isLocked);
  const lock = useAppLockStore((s) => s.lock);
  const unlock = useAppLockStore((s) => s.unlock);
  const registerActivity = useAppLockStore((s) => s.registerActivity);
  const maybeLockAfterIdle = useAppLockStore((s) => s.maybeLockAfterIdle);
  const [idleMs, setIdleMs] = useState(30_000);

  useEffect(() => {
    let mounted = true;
    getIdleTimeoutMs()
      .then((ms) => {
        if (mounted) {
          setIdleMs(ms);
        }
      })
      .catch(() => {});

    pinService
      .hasPin()
      .then((hasPin) => {
        if (mounted && hasPin) {
          lock('startup');
        }
      })
      .catch(() => {});

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        const locked = maybeLockAfterIdle(idleMs);
        if (!locked) {
          registerActivity();
        }
      } else {
        registerActivity();
      }
    });

    return () => {
      mounted = false;
      sub.remove();
    };
  }, [lock, registerActivity, maybeLockAfterIdle, idleMs]);

  if (isLocked) {
    return <SecurityLock onUnlocked={unlock} />;
  }

  return children;
}
