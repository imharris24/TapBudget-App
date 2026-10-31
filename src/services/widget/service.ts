import { settingsRepository, transactionsRepository, walletsRepository } from '@/db/repositories';
import type { Transaction } from '@/db/repositories/transactions';
import type { WalletBalance } from '@/db/repositories/wallets';
import { buildWidgetPayload, WIDGET_PAYLOAD_KEY, type WidgetPayload } from './data';

export async function refreshWidgetData(
  wallets?: WalletBalance[],
  transactions?: Transaction[],
): Promise<WidgetPayload> {
  const resolvedWallets = wallets ?? (await walletsRepository.list());
  const resolvedTransactions =
    transactions ?? (await transactionsRepository.list({ limit: 5 }));
  const currency = resolvedWallets[0]?.currency ?? 'USD';
  const payload = buildWidgetPayload(resolvedWallets, resolvedTransactions, currency);
  await settingsRepository.setJson(WIDGET_PAYLOAD_KEY, payload);
  return payload;
}

export async function readWidgetData(): Promise<WidgetPayload | null> {
  return settingsRepository.getJson<WidgetPayload>(WIDGET_PAYLOAD_KEY);
}
