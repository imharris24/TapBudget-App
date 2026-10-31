import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Input } from '@/components/ui';
import type { Receipt } from '@/db/repositories/receipts';
import { formatMoney } from '@/lib/money';
import { parseReceiptText, recognizeReceiptText, type ReceiptOcrData } from '@/services/receipts/ocr';
import { spacing, typeScale, useTheme } from '@/theme';
import { FeatureIcon } from './FeatureIcon';
import { ZoomableImage } from './ZoomableImage';

export interface ReceiptViewerProps {
  visible: boolean;
  receipt: Receipt | null;
  isPro: boolean;
  currency: string;
  onClose: () => void;
  onDelete: (receipt: Receipt) => Promise<unknown> | void;
  onExtracted: (receipt: Receipt, data: ReceiptOcrData) => Promise<unknown> | void;
  onManualText: (receipt: Receipt, data: ReceiptOcrData) => Promise<unknown> | void;
}

export function ReceiptViewer({
  visible,
  receipt,
  isPro,
  currency,
  onClose,
  onDelete,
  onExtracted,
  onManualText,
}: ReceiptViewerProps) {
  const { colors } = useTheme();
  const [ocrBusy, setOcrBusy] = useState(false);
  const [manualVisible, setManualVisible] = useState(false);
  const [manualText, setManualText] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function runOcr() {
    if (!receipt) {
      return;
    }
    setOcrBusy(true);
    setError(null);
    try {
      const text = await recognizeReceiptText(receipt.uri);
      if (!text) {
        setManualVisible(true);
        return;
      }
      const data = parseReceiptText(text, currency);
      await onExtracted(receipt, data);
    } catch {
      setError('Could not read the receipt. Try entering the text manually.');
      setManualVisible(true);
    } finally {
      setOcrBusy(false);
    }
  }

  async function submitManual() {
    if (!receipt) {
      return;
    }
    const data = parseReceiptText(manualText, currency);
    await onManualText(receipt, data);
    setManualText('');
    setManualVisible(false);
  }

  return (
    <Modal visible={visible} transparent={false} animationType="fade" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { borderColor: colors.border }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close receipt"
            testID="receipt-close"
            onPress={onClose}
            style={styles.headerButton}
          >
            <FeatureIcon name="X" size={24} color={colors.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Receipt</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete receipt"
            testID="receipt-delete"
            onPress={() => receipt && onDelete(receipt)}
            style={styles.headerButton}
          >
            <FeatureIcon name="Trash2" size={22} color={colors.danger} />
          </Pressable>
        </View>

        {receipt ? (
          <>
            <View style={styles.imageArea}>
              <ZoomableImage uri={receipt.uri} accessibilityLabel="Receipt image" />
            </View>

            <ScrollView style={styles.details} contentContainerStyle={styles.detailsContent}>
              {isPro ? (
                <View style={styles.proSection}>
                  <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                    OCR details (Pro)
                  </Text>
                  {receipt.ocrText ? (
                    <View style={styles.resultCard}>
                      {receipt.merchant ? (
                        <Text style={[styles.resultLine, { color: colors.text }]}>
                          Merchant: {receipt.merchant}
                        </Text>
                      ) : null}
                      {receipt.amount !== null && receipt.amount !== undefined ? (
                        <Text style={[styles.resultLine, { color: colors.text }]}>
                          Amount: {formatMoney(receipt.amount, currency)}
                        </Text>
                      ) : null}
                    </View>
                  ) : (
                    <Button variant="secondary" fullWidth loading={ocrBusy} onPress={runOcr}>
                      Extract details
                    </Button>
                  )}
                  {manualVisible ? (
                    <View style={styles.manual}>
                      <Input
                        label="Receipt text"
                        value={manualText}
                        onChangeText={setManualText}
                        placeholder="Paste or type the receipt text"
                        multiline
                      />
                      <Button
                        variant="primary"
                        fullWidth
                        disabled={!manualText.trim()}
                        onPress={submitManual}
                      >
                        Apply
                      </Button>
                    </View>
                  ) : null}
                  {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
                </View>
              ) : (
                <Text style={[styles.proHint, { color: colors.textMuted }]}>
                  Upgrade to Premium to extract receipt details automatically.
                </Text>
              )}
            </ScrollView>
          </>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  headerButton: {
    padding: spacing.xs,
  },
  headerTitle: {
    ...typeScale.title3,
  },
  imageArea: {
    flex: 1,
  },
  details: {
    maxHeight: 260,
  },
  detailsContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionLabel: {
    ...typeScale.label,
  },
  proSection: {
    gap: spacing.sm,
  },
  resultCard: {
    gap: spacing.xs,
  },
  resultLine: {
    ...typeScale.bodyStrong,
  },
  manual: {
    gap: spacing.sm,
  },
  proHint: {
    ...typeScale.caption,
  },
  error: {
    ...typeScale.caption,
  },
});
