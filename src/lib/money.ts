export interface CurrencyInfo {
  code: string;
  symbol: string;
  decimals: number;
  locale: string;
}

const ZERO_DECIMAL_CURRENCIES = new Set([
  'BIF',
  'CLP',
  'DJF',
  'GNF',
  'ISK',
  'JPY',
  'KMF',
  'KRW',
  'PYG',
  'RWF',
  'UGX',
  'VND',
  'VUV',
  'XAF',
  'XOF',
  'XPF',
]);

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
  JPY: '¥',
  CNY: '¥',
  CAD: 'CA$',
  AUD: 'A$',
  CHF: 'CHF',
  SEK: 'kr',
  NOK: 'kr',
  DKK: 'kr',
  SGD: 'S$',
  HKD: 'HK$',
  NZD: 'NZ$',
  AED: 'د.إ',
  SAR: '﷼',
  ZAR: 'R',
  BRL: 'R$',
  MXN: 'MX$',
  RUB: '₽',
  TRY: '₺',
  IDR: 'Rp',
  MYR: 'RM',
  PHP: '₱',
  THB: '฿',
  PLN: 'zł',
  CZK: 'Kč',
  HUF: 'Ft',
  ILS: '₪',
  PKR: '₨',
  BDT: '৳',
  NGN: '₦',
  EGP: 'E£',
  KES: 'KSh',
  VND: '₫',
  KRW: '₩',
};

export const CURRENCIES: Record<string, CurrencyInfo> = Object.fromEntries(
  Object.keys(CURRENCY_SYMBOLS).map((code) => [
    code,
    {
      code,
      symbol: CURRENCY_SYMBOLS[code] ?? code,
      decimals: ZERO_DECIMAL_CURRENCIES.has(code) ? 0 : 2,
      locale: 'en-US',
    },
  ]),
);

export function decimalsFor(currency: string): number {
  return ZERO_DECIMAL_CURRENCIES.has(currency.toUpperCase()) ? 0 : 2;
}

function parseMinorString(raw: string, decimals: number): number {
  let s = raw.trim().replace(/[,_\s]/g, '');
  let negative = false;
  if (s.startsWith('-')) {
    negative = true;
    s = s.slice(1);
  } else if (s.startsWith('+')) {
    s = s.slice(1);
  }
  const [intPartRaw = '', fracPartRaw = ''] = s.split('.');
  const intPart = intPartRaw.replace(/[^0-9]/g, '') || '0';
  const kept = fracPartRaw.replace(/[^0-9]/g, '').slice(0, decimals);
  const nextDigit = fracPartRaw.replace(/[^0-9]/g, '')[decimals];
  const base =
    parseInt(intPart, 10) * 10 ** decimals + parseInt(kept.padEnd(decimals, '0') || '0', 10);
  const rounded = nextDigit && nextDigit >= '5' ? base + 1 : base;
  return negative ? -rounded : rounded;
}

export function toMinor(value: string | number, currency = 'USD'): number {
  const decimals = decimalsFor(currency);
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return 0;
    }
    return parseMinorString(String(value), decimals);
  }
  return parseMinorString(value, decimals);
}

export function toMajor(minor: number, currency = 'USD'): string {
  const decimals = decimalsFor(currency);
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(Math.round(minor));
  const factor = 10 ** decimals;
  const intPart = Math.floor(abs / factor);
  const fracPart = decimals > 0 ? (abs % factor).toString().padStart(decimals, '0') : '';
  return `${sign}${intPart}${decimals > 0 ? `.${fracPart}` : ''}`;
}

function groupThousands(intPart: string): string {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatMoney(minor: number, currency = 'USD'): string {
  const decimals = decimalsFor(currency);
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(Math.round(minor));
  const factor = 10 ** decimals;
  const intPart = Math.floor(abs / factor).toString();
  const fracPart = decimals > 0 ? (abs % factor).toString().padStart(decimals, '0') : '';
  const symbol = CURRENCY_SYMBOLS[currency.toUpperCase()] ?? '';
  const number = decimals > 0 ? `${groupThousands(intPart)}.${fracPart}` : groupThousands(intPart);
  return `${sign}${symbol}${number}`;
}

export function formatSignedMoney(minor: number, currency = 'USD'): string {
  if (minor === 0) {
    return formatMoney(0, currency);
  }
  const sign = minor > 0 ? '+' : '';
  return `${sign}${formatMoney(minor, currency)}`;
}

export function addMinor(a: number, b: number): number {
  return a + b;
}

export function subtractMinor(a: number, b: number): number {
  return a - b;
}

export function multiplyMinor(amount: number, factor: number): number {
  return Math.round(amount * factor);
}

export function isPositiveMinor(value: number): boolean {
  return value > 0;
}
