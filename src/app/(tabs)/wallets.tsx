import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { FeatureIcon } from '@/components/feature/FeatureIcon';
import { PremiumUpsellSheet } from '@/components/feature/PremiumUpsellSheet';
import { TransferSheet } from '@/components/feature/TransferSheet';
import { WalletFormSheet } from '@/components/feature/WalletFormSheet';
import type { Wallet } from '@/db/repositories/wallets';
import { WALLET_TYPE_META } from '@/features/wallets/meta';
import {
  useArchiveWallet,
  useCreateWallet,
  useTotalBalance,
  useTransfer,
  useUpdateWallet,
  useWallets,
} from '@/hooks/useWallets';
import { useFreeLimit, usePremiumUpsell } from '@/hooks/usePremium';
import { formatMoney } from '@/lib/money';
import { spacing, typeScale, useTheme } from '@/theme';

export default function WalletsScreen() {
  const { colors } = useTheme();
  const { data: wallets = [], isLoading } = useWallets(false);
  const { data: totalBalance = 0 } = useTotalBalance();

  const createWallet = useCreateWallet();
  const updateWallet = useUpdateWallet();
  const archiveWallet = useArchiveWallet();
  const transfer = useTransfer();

  const [formVisible, setFormVisible] = useState(false);
  const [editing, setEditing] = useState<Wallet | undefined>(undefined);
  const [transferVisible, setTransferVisible] = useState(false);
  const limit = useFreeLimit('wallets', wallets.length);
  const upsell = usePremiumUpsell();

  function openCreate() {
    if (!limit.allowed) {
      upsell.show('wallets');
      return;
    }
    setEditing(undefined);
    setFormVisible(true);
  }

  function openEdit(wallet: Wallet) {
    setEditing(wallet);
    setFormVisible(true);
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Wallets</Text>
        <Text style={[styles.total, { color: colors.primary }]}>{formatMoney(totalBalance)}</Text>
      </View>

      {wallets.length === 0 ? (
        <View style={styles.empty}>
          <FeatureIcon name="Wallet" size={32} color={colors.textTertiary} />
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            {isLoading ? 'Loading wallets…' : 'No wallets yet. Add one to start tracking money.'}
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {wallets.map((wallet) => {
            const meta = WALLET_TYPE_META[wallet.type];
            return (
              <Card key={wallet.id} onPress={() => openEdit(wallet)} style={styles.row}>
                <View
                  style={[
                    styles.rowIcon,
                    { backgroundColor: wallet.color ?? colors.primarySubtle },
                  ]}
                >
                  <FeatureIcon name={wallet.icon ?? meta.icon} color={colors.textOnPrimary} />
                </View>
                <View style={styles.rowBody}>
                  <Text style={[styles.rowName, { color: colors.text }]}>{wallet.name}</Text>
                  <Text style={[styles.rowType, { color: colors.textMuted }]}>
                    {meta.label} · {wallet.currency}
                  </Text>
                </View>
                <View style={styles.rowRight}>
                  <Text style={[styles.rowBalance, { color: colors.text }]}>
                    {formatMoney(wallet.balance, wallet.currency)}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Archive ${wallet.name}`}
                    onPress={() => archiveWallet.mutate({ id: wallet.id, archived: true })}
                    style={styles.archiveButton}
                  >
                    <FeatureIcon name="Archive" size={18} color={colors.textTertiary} />
                  </Pressable>
                </View>
              </Card>
            );
          })}
        </View>
      )}

      <View style={styles.actions}>
        <Button
          variant="primary"
          fullWidth
          onPress={openCreate}
          disabled={createWallet.isPending || updateWallet.isPending}
        >
          Add wallet
        </Button>
        <Button
          variant="secondary"
          fullWidth
          onPress={() => setTransferVisible(true)}
          disabled={wallets.length < 2}
        >
          Transfer
        </Button>
      </View>

      <WalletFormSheet
        visible={formVisible}
        onClose={() => setFormVisible(false)}
        wallet={editing}
        onSubmit={(input) =>
          editing
            ? updateWallet.mutateAsync({ id: editing.id, ...input })
            : createWallet.mutateAsync(input)
        }
        submitLabel={editing ? 'Save changes' : 'Create wallet'}
      />

      <TransferSheet
        visible={transferVisible}
        onClose={() => setTransferVisible(false)}
        wallets={wallets}
        onSubmit={(input) => transfer.mutateAsync(input)}
      />

      <PremiumUpsellSheet visible={upsell.visible} onClose={upsell.hide} context={upsell.context ?? undefined} />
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
  total: {
    ...typeScale.title3,
  },
  empty: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xl,
  },
  emptyText: {
    ...typeScale.body,
    textAlign: 'center',
  },
  list: {
    gap: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rowIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  rowName: {
    ...typeScale.bodyStrong,
  },
  rowType: {
    ...typeScale.caption,
  },
  rowRight: {
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  rowBalance: {
    ...typeScale.bodyStrong,
  },
  archiveButton: {
    padding: spacing.xs,
  },
  actions: {
    gap: spacing.sm,
  },
});
