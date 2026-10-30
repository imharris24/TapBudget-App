import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { SecuritySetup } from '@/components/feature/SecuritySetup';
import { useTheme, typeScale, spacing, radius } from '@/theme';
import { usePreferencesStore } from '@/store';
import { seedDefaultCategories } from '@/features/categories';

export default function OnboardingScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const setOnboardingCompleted = usePreferencesStore((s) => s.setOnboardingCompleted);
  const [step, setStep] = useState<'welcome' | 'security'>('welcome');

  async function finish() {
    try {
      await seedDefaultCategories('en');
    } catch {
      // seeding is best-effort; onboarding should still complete
    }
    setOnboardingCompleted(true);
    router.replace('/(tabs)');
  }

  if (step === 'security') {
    return <SecuritySetup title="Secure your data" onComplete={finish} />;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.badge, { backgroundColor: colors.primarySubtle }]}>
        <Text style={[styles.badgeText, { color: colors.primary }]}>TapBudget</Text>
      </View>
      <Card style={styles.card}>
        <Text style={[styles.title, { color: colors.text }]}>Money in a tap.</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Track spending, manage wallets, and hit savings goals — fast, private, and fully offline.
        </Text>
        <View style={styles.actions}>
          <Button fullWidth onPress={() => setStep('security')}>
            Get started
          </Button>
          <Button variant="ghost" fullWidth onPress={finish}>
            Skip setup
          </Button>
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    marginBottom: spacing.lg,
  },
  badgeText: {
    ...typeScale.label,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    gap: spacing.md,
  },
  title: {
    ...typeScale.title1,
    textAlign: 'center',
  },
  subtitle: {
    ...typeScale.body,
    color: undefined,
    textAlign: 'center',
  },
  actions: {
    alignSelf: 'stretch',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});
