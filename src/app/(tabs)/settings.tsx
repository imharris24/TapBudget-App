import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Input, Sheet } from '@/components/ui';
import { AccessibilitySettingsCard } from '@/components/feature/AccessibilitySettingsCard';
import { FeatureIcon } from '@/components/feature/FeatureIcon';
import { PremiumSettingsCard } from '@/components/feature/PremiumSettingsCard';
import { PremiumUpsellSheet } from '@/components/feature/PremiumUpsellSheet';
import { SyncSettingsCard } from '@/components/feature/SyncSettingsCard';
import { WidgetSettingsCard } from '@/components/feature/WidgetSettingsCard';
import { useExportBackup, useExportCsv, useImportBackup } from '@/hooks/useBackup';
import { useIsPro, usePremiumUpsell } from '@/hooks/usePremium';
import { spacing, typeScale, useTheme } from '@/theme';

export default function SettingsScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const exportCsv = useExportCsv();
  const exportBackup = useExportBackup();
  const importBackup = useImportBackup();
  const { data: isPro = false } = useIsPro();

  const [importVisible, setImportVisible] = useState(false);
  const [importRaw, setImportRaw] = useState('');
  const upsell = usePremiumUpsell();

  const isBusy = exportCsv.isPending || exportBackup.isPending || importBackup.isPending;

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

      <PremiumSettingsCard onOpenUpsell={() => upsell.show('settings')} />

      <SyncSettingsCard />

      <WidgetSettingsCard />

      <AccessibilitySettingsCard />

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

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>Data & backup</Text>
        <Button
          variant="secondary"
          fullWidth
          disabled={isBusy}
          onPress={() => exportCsv.mutateAsync().catch(() => undefined)}
        >
          Export transactions (CSV)
        </Button>
        <Button
          variant="secondary"
          fullWidth
          disabled={isBusy}
          onPress={() => exportBackup.mutateAsync().catch(() => undefined)}
        >
          Export backup (JSON)
        </Button>
        <Button variant="ghost" fullWidth disabled={isBusy} onPress={() => setImportVisible(true)}>
          Import backup
        </Button>
        <Button
          variant="secondary"
          fullWidth
          onPress={() => router.push('/statement-import')}
          disabled={!isPro}
        >
          Import bank statement (Pro)
        </Button>
      </View>

      <Sheet visible={importVisible} onClose={() => setImportVisible(false)} title="Import backup">
        <Input
          label="Backup JSON"
          value={importRaw}
          onChangeText={setImportRaw}
          placeholder="Paste backup contents"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Button
          variant="primary"
          fullWidth
          disabled={isBusy || !importRaw.trim()}
          onPress={() => {
            importBackup
              .mutateAsync(importRaw)
              .then(() => {
                setImportVisible(false);
                setImportRaw('');
              })
              .catch(() => undefined);
          }}
        >
          Restore from backup
        </Button>
      </Sheet>

      <PremiumUpsellSheet
        visible={upsell.visible}
        onClose={upsell.hide}
        context={upsell.context ?? undefined}
      />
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
  section: {
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typeScale.label,
  },
});
