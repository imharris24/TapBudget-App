import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { getDbAsync, type DbProvider } from '@/db/client';
import { toCsv, type CsvRow } from '@/lib/csv';

interface CsvTransactionRow {
  id: string;
  happened_at: number;
  kind: string;
  amount: number;
  currency: string;
  note: string | null;
  tags: string | null;
  category: string | null;
  wallet: string | null;
}

const CSV_HEADERS: CsvRow = [
  'id',
  'date',
  'kind',
  'category',
  'wallet',
  'amount',
  'currency',
  'note',
  'tags',
];

export async function exportTransactionsCsv(provider: DbProvider = getDbAsync): Promise<string> {
  const db = await provider();
  const rows = await db.getAllAsync<CsvTransactionRow>(
    `SELECT t.id, t.happened_at, t.kind, t.amount, t.currency, t.note, t.tags,
            c.name AS category, w.name AS wallet
     FROM transactions t
     LEFT JOIN categories c ON c.id = t.category_id
     LEFT JOIN wallets w ON w.id = t.wallet_id
     WHERE t.deleted_at IS NULL
     ORDER BY t.happened_at DESC`,
  );

  const body: CsvRow[] = rows.map((row) => [
    row.id,
    new Date(row.happened_at).toISOString(),
    row.kind,
    row.category ?? '',
    row.wallet ?? '',
    row.amount,
    row.currency,
    row.note ?? '',
    row.tags ?? '',
  ]);

  return toCsv(CSV_HEADERS, body);
}

export async function saveAndShareCsv(content: string, filename = 'tapbudget-transactions.csv'): Promise<void> {
  const file = new File(Paths.cache, filename);
  file.write(content);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/csv',
      dialogTitle: 'Export transactions',
      UTI: 'public.comma-separated-values-text',
    });
  }
}
