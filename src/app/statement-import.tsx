import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Chip, SegmentedControl } from '@/components/ui';
import { CategoryPicker } from '@/components/feature/CategoryPicker';
import { FeatureIcon } from '@/components/feature/FeatureIcon';
import type { Category } from '@/db/repositories/categories';
import type { Wallet } from '@/db/repositories/wallets';
import { useCategories } from '@/hooks/useCategories';
import { useIsPro } from '@/hooks/usePremium';
import { useImportStatement } from '@/hooks/useStatementImport';
import { useWallets } from '@/hooks/useWallets';
import { formatMoney } from '@/lib/money';
import type { StatementKindMode } from '@/services/statement/importTransactions';
import {
  buildStatementRows,
  detectStatementLayout,
  parseStatementCsv,
  type StatementColumnMap,
  type StatementRow,
} from '@/services/statement/parseCsv';
import { borderWidth, radius, spacing, typeScale, useTheme } from '@/theme';

type Step = 'pick' | 'map' | 'done';

interface LoadedStatement {
  headers: string[];
  rows: string[][];
  map: StatementColumnMap;
  filename: string;
}

interface ImportSummary {
  created: number;
  failed: number;
  errors: { index: number; message: string }[];
}

function formatDate(ms: number | null): string {
  if (ms === null) {
    return '—';
  }
  return new Date(ms).toLocaleDateString();
}

export default function StatementImportScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { data: isPro = false } = useIsPro();
  const { data: wallets = [] } = useWallets(false);
  const { data: categories = [] } = useCategories();
  const importStatement = useImportStatement();

  const [step, setStep] = useState<Step>('pick');
  const [statement, setStatement] = useState<LoadedStatement | null>(null);
  const [map, setMap] = useState<StatementColumnMap>({ date: null, description: null, amount: null, debit: null, credit: null });
  const [walletId, setWalletId] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [kindMode, setKindMode] = useState<StatementKindMode>('auto');
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);

  const wallet = wallets.find((w) => w.id === walletId) ?? wallets[0] ?? null;
  const currency = wallet?.currency ?? 'USD';

  async function pickFile() {
    setError(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'text/comma-separated-values', 'application/csv'],
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets[0]) {
        return;
      }
      const asset = result.assets[0];
      const text = await new File(asset.uri).text();
      const parsed = parseStatementCsv(text);
      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        setError('The file has no usable rows.');
        return;
      }
      const detected = detectStatementLayout(parsed.headers, parsed.rows);
      setStatement({ headers: parsed.headers, rows: parsed.rows, map: detected, filename: asset.name ?? 'statement.csv' });
      setMap(detected);
      setWalletId(wallets[0]?.id ?? '');
      setStep('map');
    } catch {
      setError('Could not read the selected file. Choose a CSV statement and try again.');
    }
  }

  const previewRows: StatementRow[] = statement
    ? buildStatementRows(statement.headers, statement.rows.slice(0, 5), map, currency)
    : [];

  async function runImport() {
    if (!statement || !wallet) {
      setError('Choose a wallet first.');
      return;
    }
    setError(null);
    const rows = buildStatementRows(statement.headers, statement.rows, map, currency);
    const validCount = rows.filter((row) => row.valid).length;
    if (validCount === 0) {
      setError('No valid rows to import. Check the column mapping.');
      return;
    }
    const result = await importStatement.mutateAsync({
      rows,
      options: { walletId: wallet.id, categoryId, currency, kindMode },
    });
    setSummary(result);
    setStep('done');
  }

  if (!isPro) {
    return (
      <View style={[styles.locked, { backgroundColor: colors.background }]}>
        <FeatureIcon name="Lock" size={32} color={colors.textTertiary} />
        <Text style={[styles.lockedTitle, { color: colors.text }]}>Premium feature</Text>
        <Text style={[styles.lockedBody, { color: colors.textMuted }]}>
          Bank statement import is available on Premium. Upgrade to map CSV or XLSX statements to
          transactions.
        </Text>
      </View>
    );
  }

  if (step === 'done' && summary) {
    return (
      <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>Import complete</Text>
        <Card padded style={styles.card}>
          <Text style={[styles.stat, { color: colors.primary }]}>{summary.created} imported</Text>
          {summary.failed > 0 ? (
            <Text style={[styles.statMuted, { color: colors.textMuted }]}>{summary.failed} skipped</Text>
          ) : null}
        </Card>
        {summary.errors.length > 0 ? (
          <View style={styles.errors}>
            {summary.errors.slice(0, 20).map((rowError) => (
              <Text key={`${rowError.index}-${rowError.message}`} style={[styles.errorLine, { color: colors.danger }]}>
                Row {rowError.index + 1}: {rowError.message}
              </Text>
            ))}
          </View>
        ) : null}
        <Button variant="primary" fullWidth onPress={() => router.back()}>
          Done
        </Button>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Import statement</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Map a CSV bank statement to transactions.
        </Text>
      </View>

      {step === 'pick' ? (
        <View style={styles.pick}>
          <Button variant="primary" fullWidth onPress={pickFile}>
            Choose CSV file
          </Button>
          <Text style={[styles.hint, { color: colors.textMuted }]}>
            Pick a bank statement exported as CSV. We will auto-detect date, description and amount
            columns.
          </Text>
          {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
        </View>
      ) : statement ? (
        <View style={styles.map}>
          <Card padded style={styles.card}>
            <Text style={[styles.fileName, { color: colors.textMuted }]}>{statement.filename}</Text>
            <Text style={[styles.rowCount, { color: colors.text }]}>
              {statement.rows.length} rows
            </Text>
          </Card>

          <FieldMapper
            label="Date column"
            headers={statement.headers}
            value={map.date}
            onChange={(index) => setMap((m) => ({ ...m, date: index }))}
          />
          <FieldMapper
            label="Description column"
            headers={statement.headers}
            value={map.description}
            onChange={(index) => setMap((m) => ({ ...m, description: index }))}
          />
          <FieldMapper
            label="Amount column"
            headers={statement.headers}
            value={map.amount}
            onChange={(index) => setMap((m) => ({ ...m, amount: index }))}
          />
          <FieldMapper
            label="Debit column (optional)"
            headers={statement.headers}
            value={map.debit}
            onChange={(index) => setMap((m) => ({ ...m, debit: index }))}
          />
          <FieldMapper
            label="Credit column (optional)"
            headers={statement.headers}
            value={map.credit}
            onChange={(index) => setMap((m) => ({ ...m, credit: index }))}
          />

          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Wallet</Text>
            <View style={styles.chipRow}>
              {wallets.map((w) => {
                const selected = w.id === (wallet?.id ?? '');
                return (
                  <Pressable
                    key={w.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setWalletId(w.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected ? colors.primary : colors.surfaceMuted,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.chipText, { color: selected ? colors.textOnPrimary : colors.text }]}>
                      {w.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Default category</Text>
            <CategoryPicker
              categories={categories.filter((c) => c.kind === 'expense' || c.kind === 'income')}
              value={categoryId}
              onChange={setCategoryId}
              allowClear
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Kind</Text>
            <SegmentedControl
              options={[
                { label: 'Auto', value: 'auto' },
                { label: 'Expense', value: 'expense' },
                { label: 'Income', value: 'income' },
              ]}
              value={kindMode}
              onChange={(value) => setKindMode(value)}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>Preview</Text>
            {previewRows.map((row) => (
              <View key={row.index} style={[styles.previewRow, { borderColor: colors.border }]}>
                <Text style={[styles.previewDate, { color: colors.text }]}>{formatDate(row.date)}</Text>
                <Text style={[styles.previewNote, { color: colors.textMuted }]} numberOfLines={1}>
                  {row.note || '—'}
                </Text>
                <Text style={[styles.previewAmount, { color: colors.text }]}>
                  {row.amountMinor !== null ? formatMoney(row.amountMinor, currency) : '—'}
                </Text>
              </View>
            ))}
          </View>

          {error ? <Text style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}

          <Button variant="primary" fullWidth loading={importStatement.isPending} onPress={runImport}>
            Import transactions
          </Button>
          <Button variant="ghost" fullWidth onPress={() => setStep('pick')}>
            Choose a different file
          </Button>
        </View>
      ) : null}
    </ScrollView>
  );
}

interface FieldMapperProps {
  label: string;
  headers: string[];
  value: number | null;
  onChange: (index: number | null) => void;
}

function FieldMapper({ label, headers, value, onChange }: FieldMapperProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {headers.map((header, index) => {
          const selected = value === index;
          return (
            <Chip
              key={`${header}-${index}`}
              label={header}
              selected={selected}
              onPress={() => onChange(selected ? null : index)}
            />
          );
        })}
      </ScrollView>
    </View>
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
  locked: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  lockedTitle: {
    ...typeScale.title2,
  },
  lockedBody: {
    ...typeScale.body,
    textAlign: 'center',
  },
  pick: {
    gap: spacing.md,
  },
  hint: {
    ...typeScale.caption,
  },
  map: {
    gap: spacing.md,
  },
  card: {
    gap: spacing.xs,
  },
  fileName: {
    ...typeScale.caption,
  },
  rowCount: {
    ...typeScale.bodyStrong,
  },
  field: {
    gap: spacing.sm,
  },
  fieldLabel: {
    ...typeScale.label,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: 36,
    borderRadius: radius.pill,
    borderWidth: borderWidth.hairline,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    ...typeScale.caption,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: borderWidth.hairline,
  },
  previewDate: {
    ...typeScale.caption,
    width: 84,
  },
  previewNote: {
    ...typeScale.caption,
    flex: 1,
  },
  previewAmount: {
    ...typeScale.caption,
    minWidth: 72,
    textAlign: 'right',
  },
  errors: {
    gap: spacing.xs,
  },
  errorLine: {
    ...typeScale.caption,
  },
  error: {
    ...typeScale.caption,
  },
  stat: {
    ...typeScale.title2,
  },
  statMuted: {
    ...typeScale.body,
  },
});
