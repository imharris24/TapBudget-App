import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import Colors from '../constants/colors';

export default function RootLayout() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background }}>
      <StatusBar style="dark" backgroundColor={Colors.background} />
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="screens/AccountFormScreen" options={{ headerShown: false }} />
        <Stack.Screen name="screens/AccountDetailScreen" options={{ headerShown: false }} />
        <Stack.Screen name="screens/CategoriesScreen" options={{ headerShown: false }} />
        <Stack.Screen name="screens/CategoryFormScreen" options={{ headerShown: false }} />
        <Stack.Screen name="screens/TransactionFormScreen" options={{ headerShown: false }} />
        <Stack.Screen name="screens/TransactionDetailScreen" options={{ headerShown: false }} />
      </Stack>
    </SafeAreaView>
  );
}
