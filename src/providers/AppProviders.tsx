import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { ThemeProvider } from '@/theme';
import { NotificationsProvider } from './NotificationsProvider';
import { ScreenCaptureProvider } from './ScreenCaptureProvider';
import { SyncProvider } from './SyncProvider';
import { WidgetProvider } from './WidgetProvider';

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 2,
            networkMode: 'offlineFirst',
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <SyncProvider>
          <NotificationsProvider>
            <ScreenCaptureProvider>
              <WidgetProvider>{children}</WidgetProvider>
            </ScreenCaptureProvider>
          </NotificationsProvider>
        </SyncProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
