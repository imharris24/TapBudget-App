import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Splash } from '@/components/Splash';
import { AppProviders } from '@/providers/AppProviders';

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 0);
    return () => clearTimeout(timer);
  }, []);

  return (
    <ErrorBoundary>
      <AppProviders>
        <StatusBar style="auto" />
        {ready ? (
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="dev/design-system"
              options={{ headerShown: true, title: 'Design System' }}
            />
          </Stack>
        ) : (
          <Splash />
        )}
      </AppProviders>
    </ErrorBoundary>
  );
}
