import type { WalletType } from '@/lib/schemas';

export { COLOR_PRESETS, COMMON_CURRENCIES } from '@/features/presets';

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
