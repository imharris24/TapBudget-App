import type { WalletType } from '@/lib/schemas';

export const WALLET_TYPE_META: Record<WalletType, { label: string; icon: string }> = {
  cash: { label: 'Cash', icon: 'Banknote' },
  bank: { label: 'Bank', icon: 'Landmark' },
  credit_card: { label: 'Credit card', icon: 'CreditCard' },
  upi: { label: 'UPI', icon: 'QrCode' },
  digital: { label: 'Digital', icon: 'Wallet' },
};

export const WALLET_TYPE_OPTIONS = (
  Object.keys(WALLET_TYPE_META) as WalletType[]
).map((value) => ({ value, label: WALLET_TYPE_META[value].label }));

export const WALLET_ICON_PRESETS = [
  'Wallet',
  'Landmark',
  'CreditCard',
  'QrCode',
  'Banknote',
  'PiggyBank',
  'Vault',
  'Coins',
] as const;

export const COLOR_PRESETS = [
  '#00B549',
  '#06B6D4',
  '#A855F7',
  '#D97706',
  '#EF4444',
  '#FACC15',
  '#64748B',
  '#0EA5E9',
] as const;

export const COMMON_CURRENCIES = [
  'USD',
  'EUR',
  'GBP',
  'INR',
  'JPY',
  'CNY',
  'AUD',
  'CAD',
] as const;
