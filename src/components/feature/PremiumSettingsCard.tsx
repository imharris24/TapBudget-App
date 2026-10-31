import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { FeatureIcon } from '@/components/feature/FeatureIcon';
import {
  useEntitlementStatus,
  useIsPro,
  useManageSubscription,
  useRestore,
  useSyncEntitlement,
} from '@/hooks/usePremium';
import { FREE_LIMITS } from '@/services/premium/limits';
import { spacing, typeScale, useTheme } from '@/theme';

export interface PremiumSettingsCardProps {
  onOpenUpsell: () => void;
}

export function PremiumSettingsCard({ onOpenUpsell }: PremiumSettingsCardProps) {
  const { colors } = useTheme();
  const { data: isPro = false } = useIsPro();
  const { data: status } = useEntitlementStatus();
  const sync = useSyncEntitlement();
  const restore = useRestore();
  const manage = useManageSubscription();
  const synced = useRef(false);

  useEffect(() => {
    if (synced.current) {
      return;
    }
    synced.current = true;
    sync.mutateAsync().catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const limits = isPro
    ? 'Unlimited wallets, budgets and goals.'
    : `Free plan: ${FREE_LIMITS.wallets} wallets · ${FREE_LIMITS.budgets} budgets · ${FREE_LIMITS.goals} goal.`;

  const productLabel =
    status?.productId === 'premium_lifetime'
      ? 'Lifetime'
      : status?.productId === 'premium_monthly'
        ? 'Monthly'
        : null;

  return (
    <Card padded style={styles.card}>
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: colors.primarySubtle }]}>
          <FeatureIcon name="Crown" size={20} color={colors.primary} />
        </View>
        <View style={styles.body}>
          <Text style={[styles.title, { color: colors.text }]}>
            {isPro ? 'Premium' : 'Free plan'}
          </Text>
          <Text style={[styles.caption, { color: colors.textMuted }]}>{limits}</Text>
        </View>
      </View>

      {isPro ? (
        <View style={styles.actions}>
          {productLabel ? (
            <Text style={[styles.product, { color: colors.primary }]}>
              {productLabel} subscription active
            </Text>
          ) : null}
          <Button
            variant="secondary"
            fullWidth
            size="sm"
            loading={manage.isPending}
            onPress={() => manage.mutateAsync().catch(() => undefined)}
          >
            Manage subscription
          </Button>
        </View>
      ) : (
        <View style={styles.actions}>
          <Button variant="primary" fullWidth size="sm" onPress={onOpenUpsell}>
            Go Premium
          </Button>
          <Button
            variant="ghost"
            fullWidth
            size="sm"
            loading={restore.isPending}
            onPress={() => restore.mutateAsync().catch(() => undefined)}
          >
            Restore purchases
          </Button>
        </View>
      )}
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
  product: {
    ...typeScale.caption,
    textAlign: 'center',
  },
  actions: {
    gap: spacing.sm,
  },
});
