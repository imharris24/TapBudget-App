import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Sheet } from '@/components/ui';
import { FeatureIcon } from '@/components/feature/FeatureIcon';
import { useIsPro, useProducts, usePurchase, useRestore } from '@/hooks/usePremium';
import { spacing, typeScale, useTheme } from '@/theme';
import type { PremiumProduct } from '@/services/payments/products';

export interface PremiumUpsellSheetProps {
  visible: boolean;
  onClose: () => void;
  context?: string;
}

const CONTEXT_COPY: Record<string, string> = {
  wallets: 'Unlock unlimited wallets and a unified view of every account.',
  budgets: 'Unlock unlimited budgets and keep every category in check.',
  goals: 'Unlock unlimited savings goals for every dream you have.',
  insights: 'Unlock deep drill-downs, filters and top-merchant analytics.',
  ocr: 'Unlock receipt OCR to auto-fill merchant and amount.',
  statement: 'Unlock bank statement import to bulk-load transactions.',
};

export function PremiumUpsellSheet({ visible, onClose, context }: PremiumUpsellSheetProps) {
  const { colors } = useTheme();
  const { data: products = [], isLoading } = useProducts();
  const purchase = usePurchase();
  const restore = useRestore();
  const { data: isPro = false } = useIsPro();

  const subtitle = context ? (CONTEXT_COPY[context] ?? '') : '';

  async function buy(product: PremiumProduct) {
    try {
      await purchase.mutateAsync(product.id);
      onClose();
    } catch {
      // Surface purchase failures to the caller; the sheet stays open.
    }
  }

  async function handleRestore() {
    try {
      await restore.mutateAsync();
      onClose();
    } catch {
      // Restore failures are non-fatal; the sheet stays open.
    }
  }

  return (
    <Sheet visible={visible} onClose={onClose} title="TapBudget Premium">
      <View style={styles.hero}>
        <View style={[styles.heroIcon, { backgroundColor: colors.primarySubtle }]}>
          <FeatureIcon name="Crown" size={28} color={colors.primary} />
        </View>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          {subtitle || 'Unlock every feature with a Premium subscription.'}
        </Text>
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : products.length === 0 ? (
        <Text style={[styles.empty, { color: colors.textTertiary }]}>
          Premium options are not available right now. Please try again later.
        </Text>
      ) : (
        <View style={styles.products}>
          {products.map((product) => (
            <Card key={product.id} padded style={styles.product}>
              <View style={styles.productRow}>
                <View style={styles.productBody}>
                  <Text style={[styles.productTitle, { color: colors.text }]}>
                    {product.period === 'monthly' ? 'Monthly' : 'Lifetime'}
                  </Text>
                  <Text style={[styles.productPrice, { color: colors.primary }]}>
                    {product.price}
                  </Text>
                  <Text style={[styles.productDesc, { color: colors.textMuted }]}>
                    {product.period === 'monthly'
                      ? 'Billed monthly. Cancel anytime.'
                      : 'One-time purchase. Yours forever.'}
                  </Text>
                </View>
                <Button
                  variant={product.period === 'lifetime' ? 'primary' : 'secondary'}
                  size="sm"
                  loading={purchase.isPending && purchase.variables === product.id}
                  onPress={() => buy(product)}
                  style={styles.buyButton}
                >
                  {product.period === 'monthly' ? 'Subscribe' : 'Get lifetime'}
                </Button>
              </View>
            </Card>
          ))}
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        onPress={handleRestore}
        disabled={restore.isPending}
        style={styles.restore}
      >
        {restore.isPending ? (
          <ActivityIndicator color={colors.textMuted} size="small" />
        ) : (
          <Text style={[styles.restoreText, { color: colors.textMuted }]}>
            {isPro ? 'Premium active' : 'Restore purchases'}
          </Text>
        )}
      </Pressable>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    gap: spacing.md,
  },
  heroIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: {
    ...typeScale.body,
    textAlign: 'center',
  },
  loader: {
    paddingVertical: spacing.lg,
  },
  empty: {
    ...typeScale.caption,
    textAlign: 'center',
    paddingVertical: spacing.lg,
  },
  products: {
    gap: spacing.sm,
  },
  product: {
    paddingVertical: spacing.md,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  productBody: {
    flex: 1,
    gap: 2,
  },
  productTitle: {
    ...typeScale.bodyStrong,
  },
  productPrice: {
    ...typeScale.title3,
  },
  productDesc: {
    ...typeScale.caption,
  },
  buyButton: {
    minWidth: 112,
  },
  restore: {
    alignSelf: 'center',
    paddingVertical: spacing.sm,
    minHeight: 32,
    justifyContent: 'center',
  },
  restoreText: {
    ...typeScale.caption,
  },
});
