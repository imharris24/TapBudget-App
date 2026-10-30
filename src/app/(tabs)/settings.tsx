import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui';
import { FeatureIcon } from '@/components/feature/FeatureIcon';
import { spacing, typeScale, useTheme } from '@/theme';

export default function SettingsScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Manage your money automations.
        </Text>
      </View>

      <Card padded style={styles.row}>
        <View style={styles.rowLeft}>
          <View style={[styles.icon, { backgroundColor: colors.primarySubtle }]}>
            <FeatureIcon name="Repeat" size={18} color={colors.primary} />
          </View>
          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>Recurring transactions</Text>
            <Text style={[styles.rowCaption, { color: colors.textMuted }]}>
              Automate bills, rent and salaries.
            </Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open recurring transactions"
          testID="open-recurring"
          onPress={() => router.push('/recurring')}
          style={styles.chevron}
        >
          <FeatureIcon name="ChevronRight" size={20} color={colors.textTertiary} />
        </Pressable>
      </Card>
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    ...typeScale.bodyStrong,
  },
  rowCaption: {
    ...typeScale.caption,
  },
  chevron: {
    padding: spacing.xs,
  },
});
