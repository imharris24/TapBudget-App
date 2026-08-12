import { useEffect, useRef } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppState, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Colors from '../constants/colors';
import { SecurityProvider } from '../context/SecurityContext';
import SecurityLock from '../components/SecurityLock';
import { getReminderSettings } from '../utils/database';
import {
  ensureRemindersScheduled,
  registerReminderBackgroundSync,
  unregisterReminderBackgroundSync,
} from '../utils/notifications';

export default function RootLayout() {
  const syncingRef = useRef(false);

  useEffect(() => {
    // Re-register scheduled reminders whenever the app launches or comes back
    // to the foreground. Android drops an app's alarms when its process is
    // killed or when aggressive battery managers / OEM task killers clear
    // them, which is why reminders could previously only fire while the app
    // was open. Re-syncing on every 'active' transition repairs the schedule.
    const syncReminders = async () => {
      if (syncingRef.current) return;
      syncingRef.current = true;
      try {
        const reminder = await getReminderSettings();
        if (reminder?.enabled) {
          await ensureRemindersScheduled(reminder);
          await registerReminderBackgroundSync();
        } else {
          await unregisterReminderBackgroundSync();
        }
      } catch (_) {
      } finally {
        syncingRef.current = false;
      }
    };

    syncReminders();

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncReminders();
    });

    return () => subscription.remove();
  }, []);

  return (
    <SecurityProvider>
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        <StatusBar style="dark" backgroundColor={Colors.background} />
        <SafeAreaView style={{ flex: 1 }}>
          <Stack>
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="onboarding" options={{ headerShown: false }} />
            <Stack.Screen name="screens/AccountFormScreen" options={{ headerShown: false }} />
            <Stack.Screen name="screens/AccountDetailScreen" options={{ headerShown: false }} />
            <Stack.Screen name="screens/CategoriesScreen" options={{ headerShown: false }} />
            <Stack.Screen name="screens/CategoryFormScreen" options={{ headerShown: false }} />
            <Stack.Screen name="screens/TransactionFormScreen" options={{ headerShown: false }} />
            <Stack.Screen name="screens/TransactionDetailScreen" options={{ headerShown: false }} />
            <Stack.Screen name="screens/PinSetupScreen" options={{ headerShown: false }} />
            <Stack.Screen name="screens/ChangePinScreen" options={{ headerShown: false }} />
            <Stack.Screen name="screens/VerifyPinScreen" options={{ headerShown: false }} />
            <Stack.Screen name="screens/SecuritySetupScreen" options={{ headerShown: false }} />
            <Stack.Screen name="screens/AIAnalysisScreen" options={{ headerShown: false }} />
          </Stack>
        </SafeAreaView>
        <SecurityLock />
      </View>
    </SecurityProvider>
  );
}
