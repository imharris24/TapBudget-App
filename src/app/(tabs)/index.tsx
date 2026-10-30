import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { spacing, typeScale, useTheme } from '@/theme';

export default function HomeScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>TapBudget</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>Money in a tap.</Text>
      </View>

      <Card>
        <Text style={[styles.label, { color: colors.textMuted }]}>Total balance</Text>
        <Text style={[styles.balance, { color: colors.text }]}>$0.00</Text>
      </Card>

      <View style={styles.actions}>
        <Button variant="primary" fullWidth>
          Add Expense
        </Button>
        <Button variant="secondary" fullWidth>
          Add Income
        </Button>
        <Button variant="ghost" fullWidth>
          Transfer
        </Button>
      </View>

      {__DEV__ ? (
        <Button variant="ghost" fullWidth onPress={() => router.push('/dev/design-system')}>
          Design System
        </Button>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  header: {
    gap: spacing.xs,
  },
  title: {
    ...typeScale.title1,
  },
  subtitle: {
    ...typeScale.body,
  },
  label: {
    ...typeScale.label,
  },
  balance: {
    ...typeScale.display,
    marginTop: spacing.xs,
  },
  actions: {
    gap: spacing.sm,
  },
});
