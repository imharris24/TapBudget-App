import { useEffect, type ReactNode } from 'react';

import { configureSyncWiring, syncService } from '@/services/sync/service';

export function SyncProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    configureSyncWiring();
    syncService
      .getStatus()
      .then((status) => {
        if (status.enabled && status.url) {
          return syncService.syncNow().catch(() => undefined);
        }
        return undefined;
      })
      .catch(() => undefined);
  }, []);

  return <>{children}</>;
}
