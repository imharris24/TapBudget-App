import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Splash } from '@/components/Splash';
import { useDeepLinkListener } from '@/hooks/useDeepLinkListener';
import { AppProviders, AppLockProvider } from '@/providers';

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 0);
    return () => clearTimeout(timer);
  }, []);

  useDeepLinkListener();

  return (
    <ErrorBoundary>
      <AppProviders>
        <StatusBar style="auto" />
        {ready ? (
          <AppLockProvider>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="onboarding" options={{ headerShown: false }} />
              <Stack.Screen name="recurring" options={{ headerShown: true, title: 'Recurring' }} />
              <Stack.Screen
                name="statement-import"
                options={{ headerShown: true, title: 'Import statement' }}
              />
              <Stack.Screen
                name="transaction/[id]"
                options={{ headerShown: true, title: 'Transaction' }}
              />
              <Stack.Screen
                name="dev/design-system"
                options={{ headerShown: true, title: 'Design System' }}
              />
            </Stack>
          </AppLockProvider>
        ) : (
          <Splash />
        )}
      </AppProviders>
    </ErrorBoundary>
  );
}
