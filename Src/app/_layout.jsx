import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Colors from '../constants/colors';
import Host from '../components/ui/Host';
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
      <Host
        colorScheme="light"
        seedColor={Colors.primary}
        ignoreSafeArea="all"
        style={{ flex: 1, backgroundColor: Colors.background }}
      >
        <View style={{ flex: 1, backgroundColor: Colors.background }}>
          <StatusBar style="dark" backgroundColor={Colors.background} />
          <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom', 'left', 'right']}>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="onboarding" />
              <Stack.Screen name="AccountFormScreen" />
              <Stack.Screen name="AccountDetailScreen" />
              <Stack.Screen name="CategoriesScreen" />
              <Stack.Screen name="CategoryFormScreen" />
              <Stack.Screen name="TransactionFormScreen" />
              <Stack.Screen name="TransactionDetailScreen" />
              <Stack.Screen name="PinSetupScreen" />
              <Stack.Screen name="ChangePinScreen" />
              <Stack.Screen name="VerifyPinScreen" />
              <Stack.Screen name="SecuritySetupScreen" />
              <Stack.Screen name="AIAnalysisScreen" />
              <Stack.Screen name="LegalDocumentScreen" />
            </Stack>
          </SafeAreaView>
          <SecurityLock />
        </View>
      </Host>
    </SecurityProvider>
  );
}
