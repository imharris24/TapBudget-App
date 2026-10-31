import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import type { Receipt } from '@/db/repositories/receipts';
import { useAttachReceipt, useDetachReceipt, useReceiptsForTransaction, useSaveReceiptData } from '@/hooks/useReceipts';
import type { ReceiptOcrData } from '@/services/receipts/ocr';
import { borderWidth, radius, spacing, typeScale, useTheme } from '@/theme';
import { FeatureIcon } from './FeatureIcon';
import { ReceiptViewer } from './ReceiptViewer';

export interface ReceiptAttachmentSectionProps {
  transactionId: string | null;
  currency: string;
  isPro: boolean;
  onPrefill: (data: { amountMinor: number | null; merchant: string | null }) => void;
}

export function ReceiptAttachmentSection({
  transactionId,
  currency,
  isPro,
  onPrefill,
}: ReceiptAttachmentSectionProps) {
  const { colors } = useTheme();
  const { data: receipts = [] } = useReceiptsForTransaction(transactionId);
  const attach = useAttachReceipt();
  const detach = useDetachReceipt();
  const saveData = useSaveReceiptData();

  const [viewerReceipt, setViewerReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isBusy = attach.isPending || detach.isPending;

  async function add(source: 'library' | 'camera') {
    if (!transactionId) {
      return;
    }
    setError(null);
    try {
      await attach.mutateAsync({ transactionId, source });
    } catch {
      setError('Could not attach the receipt. Pick an image and try again.');
    }
  }

  async function remove(receipt: Receipt) {
    setError(null);
    try {
      await detach.mutateAsync(receipt);
      setViewerReceipt(null);
    } catch {
      setError('Could not remove the receipt.');
    }
  }

  async function persistOcr(receipt: Receipt, data: ReceiptOcrData) {
    await saveData.mutateAsync({
      id: receipt.id,
      amount: data.amountMinor,
      merchant: data.merchant,
      ocrText: data.text,
    });
    onPrefill({ amountMinor: data.amountMinor, merchant: data.merchant });
  }

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.textMuted }]}>Receipts</Text>

      {receipts.length > 0 ? (
        <View style={styles.thumbRow}>
          {receipts.map((receipt) => (
            <Pressable
              key={receipt.id}
              accessibilityRole="button"
              accessibilityLabel="Open receipt"
              testID={`receipt-thumb-${receipt.id}`}
              onPress={() => setViewerReceipt(receipt)}
              style={[styles.thumb, { borderColor: colors.border }]}
            >
              <Image source={{ uri: receipt.uri }} style={styles.thumbImage} />
            </Pressable>
          ))}
        </View>
      ) : null}

      <View style={styles.actions}>
        <Button
          variant="secondary"
          size="sm"
          disabled={isBusy || !transactionId}
          onPress={() => add('library')}
        >
          Attach receipt
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={isBusy || !transactionId}
          onPress={() => add('camera')}
        >
          <View style={styles.cameraIcon}>
            <FeatureIcon name="Camera" size={14} color={colors.primary} />
          </View>
          Capture
        </Button>
      </View>

      {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

      <ReceiptViewer
        visible={viewerReceipt !== null}
        receipt={viewerReceipt}
        isPro={isPro}
        currency={currency}
        onClose={() => setViewerReceipt(null)}
        onDelete={remove}
        onExtracted={persistOcr}
        onManualText={persistOcr}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  label: {
    ...typeScale.label,
  },
  thumbRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    borderWidth: borderWidth.hairline,
    overflow: 'hidden',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  cameraIcon: {
    marginRight: spacing.xs,
  },
  error: {
    ...typeScale.caption,
  },
});
