import { toMinor } from '@/lib/money';

export interface ReceiptOcrData {
  text: string;
  merchant: string | null;
  amountMinor: number | null;
  currency: string;
  date: number | null;
}

export interface TapBudgetOcrModule {
  recognize(uri: string): Promise<string | null>;
}

const TOTAL_KEYWORD = /total|amount due|grand total|balance due|net amount/i;
const RECEIPT_KEYWORD = /receipt|invoice|thank you|welcome|cashier|terminal|vat|tax/i;
const CURRENCY_BY_SYMBOL: Record<string, string> = {
  $: 'USD',
  '€': 'EUR',
  '£': 'GBP',
  '₹': 'INR',
  '¥': 'JPY',
  '₽': 'RUB',
  '₺': 'TRY',
  '₩': 'KRW',
  '₫': 'VND',
  'R': 'ZAR',
  '₨': 'PKR',
  '৳': 'BDT',
};

const DATE_PATTERNS: RegExp[] = [
  /(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/,
  /(\d{4})[\/.-](\d{1,2})[\/.-](\d{1,2})/,
];

function looksLikeAmountToken(token: string): boolean {
  return /^[\s]*[-+(]?[$€£₹¥₽₺₩₫R₨৳]?\s*[\d,]+(\.\d{1,2})?\s*[)\-]?[\s]*$/.test(token.trim());
}

function isDateToken(token: string): boolean {
  return DATE_PATTERNS.some((pattern) => pattern.test(token));
}

function parseAmountToken(token: string, currency: string): number | null {
  const cleaned = token
    .replace(/[$€£₹¥₽₺₩₫R₨৳]/g, '')
    .replace(/,/g, '')
    .replace(/\s/g, '')
    .replace(/^\(/, '-')
    .replace(/\)$/, '')
    .replace(/[^0-9.\-]/g, '');
  if (!/[\d]/.test(cleaned)) {
    return null;
  }
  const minor = toMinor(cleaned, currency);
  return Number.isFinite(minor) ? Math.abs(minor) : null;
}

function detectCurrency(text: string): string | null {
  for (const [symbol, code] of Object.entries(CURRENCY_BY_SYMBOL)) {
    if (text.includes(symbol)) {
      return code;
    }
  }
  return null;
}

function parseDate(text: string): number | null {
  for (const pattern of DATE_PATTERNS) {
    const match = text.match(pattern);
    if (!match) {
      continue;
    }
    const [, a, b, c] = match;
    let year: number;
    let month: number;
    let day: number;
    if ((a as string).length === 4) {
      year = Number(a);
      month = Number(b);
      day = Number(c);
    } else {
      day = Number(a);
      month = Number(b);
      year = Number(c);
      if (year < 100) {
        year += 2000;
      }
    }
    if (year > 1900 && year < 2200 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return new Date(year, month - 1, day).getTime();
    }
  }
  return null;
}

export function parseReceiptText(text: string, currency = 'USD'): ReceiptOcrData {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const detectedCurrency = detectCurrency(text) ?? currency;

  let amountMinor: number | null = null;
  const totalLine = lines.find((line) => TOTAL_KEYWORD.test(line) && /[\d]/.test(line));
  if (totalLine) {
    const tokens = totalLine.match(/[-+]?[$€£₹¥₽₺₩₫R₨৳]?\s*[\d,]+(\.\d{1,2})?/g) ?? [];
    const last = tokens[tokens.length - 1];
    if (last) {
      amountMinor = parseAmountToken(last, detectedCurrency);
    }
  }

  if (amountMinor === null) {
    const candidates: number[] = [];
    for (const line of lines) {
      const tokens = line.match(/[-+]?[$€£₹¥₽₺₩₫R₨৳]?\s*[\d,]+(\.\d{1,2})?/g) ?? [];
      for (const token of tokens) {
        const parsed = parseAmountToken(token, detectedCurrency);
        if (parsed !== null) {
          candidates.push(parsed);
        }
      }
    }
    if (candidates.length > 0) {
      amountMinor = Math.max(...candidates);
    }
  }

  let merchant: string | null = null;
  for (const line of lines) {
    if (TOTAL_KEYWORD.test(line) || RECEIPT_KEYWORD.test(line)) {
      continue;
    }
    if (looksLikeAmountToken(line) || isDateToken(line)) {
      continue;
    }
    if (line.length < 3 || /^[0-9.\-/,()]+$/.test(line)) {
      continue;
    }
    merchant = line;
    break;
  }

  const date = parseDate(text);

  return {
    text,
    merchant,
    amountMinor,
    currency: detectedCurrency,
    date,
  };
}

export async function recognizeReceiptText(uri: string): Promise<string | null> {
  try {
    const scope = globalThis as { __tapbudgetOcr?: TapBudgetOcrModule };
    if (scope.__tapbudgetOcr) {
      return await scope.__tapbudgetOcr.recognize(uri);
    }
  } catch {
    // OCR is best-effort; fall back to manual entry
  }
  return null;
}
