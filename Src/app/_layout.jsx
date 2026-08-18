import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Colors from '../constants/colors';
import { SecurityProvider } from '../context/SecurityContext';
import SecurityLock from '../components/SecurityLock';
import { bootstrapReminders, requestPermissionsOnLaunch } from '../utils/notifications';

export default function RootLayout() {
  useEffect(() => {
    bootstrapReminders().catch(() => {});
    requestPermissionsOnLaunch().catch(() => {});
  }, []);

  return (
    <SecurityProvider>
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        <StatusBar style="dark" backgroundColor={Colors.background} />
        <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom', 'left', 'right']}>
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
            <Stack.Screen name="screens/LegalDocumentScreen" options={{ headerShown: false }} />
          </Stack>
        </SafeAreaView>
        <SecurityLock />
      </View>
    </SecurityProvider>
  );
}
