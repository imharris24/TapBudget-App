import { StyleSheet, Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { FeatureIcon } from '@/components/feature/FeatureIcon';
import { PremiumUpsellSheet } from '@/components/feature/PremiumUpsellSheet';
import { useIsPro, usePremiumUpsell } from '@/hooks/usePremium';
import { useWidgetData } from '@/hooks/useWidgetData';
import { formatMoney } from '@/lib/money';
import { spacing, typeScale, useTheme } from '@/theme';

export function WidgetSettingsCard() {
  const { colors } = useTheme();
  const { data: isPro = false } = useIsPro();
  const { data: payload } = useWidgetData();
  const upsell = usePremiumUpsell();

  const status = isPro
    ? payload
      ? `Balance ${formatMoney(payload.balance, payload.currency)} · ready to render`
      : 'Widget data refreshes as you spend.'
    : 'Add a balance + quick-add widget to your home screen.';

  return (
    <Card padded style={styles.card}>
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: colors.primarySubtle }]}>
          <FeatureIcon name="LayoutGrid" size={20} color={colors.primary} />
        </View>
        <View style={styles.body}>
          <Text style={[styles.title, { color: colors.text }]}>Home screen widget</Text>
          <Text style={[styles.caption, { color: colors.textMuted }]}>{status}</Text>
        </View>
      </View>

      {isPro ? (
        <Text style={[styles.note, { color: colors.textTertiary }]}>
          The widget data layer is live. Rendering the native widget requires a build with the
          widget extension plugin.
        </Text>
      ) : (
        <Button
          variant="secondary"
          fullWidth
          size="sm"
          onPress={() => upsell.show('widget')}
        >
          Unlock with Pro
        </Button>
      )}

      <PremiumUpsellSheet
        visible={upsell.visible}
        onClose={upsell.hide}
        context={upsell.context ?? undefined}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...typeScale.bodyStrong,
  },
  caption: {
    ...typeScale.caption,
  },
  note: {
    ...typeScale.caption,
  },
});
