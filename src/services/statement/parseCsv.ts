import { parseCsvLine } from '@/lib/csv';
import { toMinor } from '@/lib/money';

export type StatementColumnKind = 'date' | 'description' | 'amount' | 'debit' | 'credit' | 'ignore';

export interface StatementColumnMap {
  date: number | null;
  description: number | null;
  amount: number | null;
  debit: number | null;
  credit: number | null;
}

export interface StatementRow {
  index: number;
  date: number | null;
  note: string;
  amountMinor: number | null;
  kind: 'expense' | 'income' | null;
  valid: boolean;
  error: string | null;
}

export interface ParsedStatement {
  headers: string[];
  rows: string[][];
}

const DATE_HEADER = /date|posted|value\s*date|transaction\s*date|time/i;
const AMOUNT_HEADER = /amount|value|amt\b|balance/i;
const DEBIT_HEADER = /debit|withdraw|paid\s*out|money\s*out|dr\b/i;
const CREDIT_HEADER = /credit|deposit|paid\s*in|money\s*in|cr\b/i;
const DESCRIPTION_HEADER = /description|narration|particular|memo|details|reference|note|desc|transaction/i;
const IGNORE_HEADER = /^$/i;

export function parseStatementCsv(text: string): ParsedStatement {
  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((line) => line.trim().length > 0);

  if (lines.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = parseCsvLine(lines[0] as string).map((h) => h.trim());
  const rows = lines.slice(1).map((line) => parseCsvLine(line).map((cell) => cell.trim()));

  return { headers, rows };
}

function looksLikeDateCell(value: string): boolean {
  return /^\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4}$/.test(value.trim());
}

export function detectStatementColumns(headers: string[]): StatementColumnMap {
  const map: StatementColumnMap = {
    date: null,
    description: null,
    amount: null,
    debit: null,
    credit: null,
  };

  headers.forEach((header, index) => {
    const normalized = header.trim().toLowerCase();
    if (IGNORE_HEADER.test(normalized)) {
      return;
    }
    if (DATE_HEADER.test(normalized)) {
      if (map.date === null) {
        map.date = index;
      }
      return;
    }
    if (DEBIT_HEADER.test(normalized)) {
      if (map.debit === null) {
        map.debit = index;
      }
      return;
    }
    if (CREDIT_HEADER.test(normalized)) {
      if (map.credit === null) {
        map.credit = index;
      }
      return;
    }
    if (AMOUNT_HEADER.test(normalized)) {
      if (map.amount === null) {
        map.amount = index;
      }
      return;
    }
    if (DESCRIPTION_HEADER.test(normalized)) {
      if (map.description === null) {
        map.description = index;
      }
      return;
    }
  });

  return map;
}

function inferDateColumn(headers: string[], rows: string[][]): number | null {
  const candidates = headers
    .map((header, index) => ({ header, index }))
    .filter(({ header }) => DATE_HEADER.test(header) || looksLikeDateCell(header));
  if (candidates.length > 0) {
    return candidates[0]!.index;
  }
  if (rows.length === 0) {
    return null;
  }
  const sample = rows[0]!;
  for (let index = 0; index < sample.length; index += 1) {
    if (looksLikeDateCell(sample[index] ?? '')) {
      return index;
    }
  }
  return null;
}

function inferAmountColumn(headers: string[], rows: string[][]): number | null {
  const numeric = headers
    .map((header, index) => ({ header, index }))
    .filter(({ header }) => AMOUNT_HEADER.test(header) && !DEBIT_HEADER.test(header) && !CREDIT_HEADER.test(header));
  if (numeric.length > 0) {
    return numeric[0]!.index;
  }
  if (rows.length === 0) {
    return null;
  }
  const sample = rows[0]!;
  for (let index = 0; index < sample.length; index += 1) {
    if (parseAmountCell(sample[index] ?? '') !== null) {
      return index;
    }
  }
  return null;
}

export function detectStatementLayout(headers: string[], rows: string[][]): StatementColumnMap {
  const map = detectStatementColumns(headers);
  if (map.date === null) {
    map.date = inferDateColumn(headers, rows);
  }
  if (map.amount === null && map.debit === null && map.credit === null) {
    map.amount = inferAmountColumn(headers, rows);
  }
  if (map.amount === null && map.debit !== null && map.credit !== null) {
    // paired debit/credit columns already detected
  }
  return map;
}

export function parseAmountCell(value: string): number | null {
  let cell = value.trim();
  if (!cell) {
    return null;
  }
  if (/^\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4}$/.test(cell)) {
    return null;
  }
  const lower = cell.toLowerCase();
  let sign = 1;
  if (lower.includes('dr') || lower.endsWith('-')) {
    sign = -1;
  }
  if (lower.includes('cr')) {
    sign = 1;
  }
  cell = cell.replace(/[$€£₹¥₽₺₩₫R₨৳]/g, '').replace(/,/g, '').replace(/\s/g, '');
  let negative = false;
  if (cell.startsWith('(') && cell.endsWith(')')) {
    negative = true;
    cell = cell.slice(1, -1);
  } else if (cell.startsWith('-')) {
    negative = true;
    cell = cell.slice(1);
  }
  cell = cell.replace(/[^0-9.]/g, '');
  if (!/[\d]/.test(cell)) {
    return null;
  }
  const num = Number(cell);
  if (!Number.isFinite(num)) {
    return null;
  }
  return sign < 0 || negative ? -Math.abs(num) : Math.abs(num);
}

function parseDateCell(value: string): number | null {
  const match = value.trim().match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/);
  if (!match) {
    return null;
  }
  const [, a, b, c] = match;
  let day: number;
  let month: number;
  let year: number;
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
  return null;
}

export function buildStatementRows(
  headers: string[],
  rows: string[][],
  map: StatementColumnMap,
  currency = 'USD',
): StatementRow[] {
  return rows.map((cells, index) => {
    const cell = (column: number | null): string => (column === null ? '' : (cells[column] ?? ''));

    const date = parseDateCell(cell(map.date));
    const note = cell(map.description).trim();

    let amountMinor: number | null = null;
    if (map.amount !== null) {
      const parsed = parseAmountCell(cell(map.amount));
      amountMinor = parsed === null ? null : toMinor(parsed, currency);
    } else if (map.debit !== null || map.credit !== null) {
      const debit = map.debit !== null ? parseAmountCell(cell(map.debit)) : null;
      const credit = map.credit !== null ? parseAmountCell(cell(map.credit)) : null;
      if (debit !== null || credit !== null) {
        amountMinor = toMinor((credit ?? 0) - (debit ?? 0), currency);
      }
    }

    let kind: StatementRow['kind'] = null;
    if (amountMinor !== null) {
      if (amountMinor > 0) {
        kind = 'income';
      } else if (amountMinor < 0) {
        kind = 'expense';
      }
    }

    const valid = date !== null && amountMinor !== null && amountMinor !== 0;
    let error: string | null = null;
    if (!valid) {
      if (date === null) {
        error = 'Missing or invalid date';
      } else if (amountMinor === null || amountMinor === 0) {
        error = 'Missing or zero amount';
      }
    }

    return { index, date, note, amountMinor, kind, valid, error };
  });
}
