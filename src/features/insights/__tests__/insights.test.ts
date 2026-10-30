import {
  computeCategoryBreakdown,
  computeSummary,
  computeTrend,
  currentRange,
  formatRangeLabel,
  nextRange,
  previousRange,
  rangeDurationDays,
  shiftRange,
} from '@/features/insights';
import type { CategoryTotalRow } from '@/features/insights';
import type { Transaction } from '@/db/repositories/transactions';
import { endOfDay, endOfMonth, startOfDay, startOfMonth, startOfWeek, endOfWeek } from '@/lib/date';

function tx(id: string, amount: number, happenedAt: number, kind: 'expense' | 'income' = 'expense', categoryId: string | null = null): Transaction {
  return {
    id,
    walletId: 'w1',
    categoryId,
    amount,
    kind,
    transferWalletId: null,
    currency: 'USD',
    note: null,
    tags: [],
    happenedAt,
    recurringId: null,
    receiptId: null,
    status: 'confirmed',
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
  };
}

describe('computeSummary', () => {
  it('computes income, expense, net and deltas', () => {
    const summary = computeSummary(20000, 12000, 16000, 15000);
    expect(summary.income).toBe(20000);
    expect(summary.expense).toBe(12000);
    expect(summary.net).toBe(8000);
    expect(summary.incomeDelta).toBeCloseTo(25);
    expect(summary.expenseDelta).toBeCloseTo(-20);
    expect(summary.netDelta).toBeCloseTo(700);
  });

  it('returns 100% delta when previous period was zero but current is positive', () => {
    const summary = computeSummary(1000, 0, 0, 0);
    expect(summary.incomeDelta).toBe(100);
    expect(summary.expenseDelta).toBe(0);
    expect(summary.netDelta).toBe(100);
  });
});

describe('computeCategoryBreakdown', () => {
  const categories = [
    { id: 'c1', name: 'Food', icon: 'Utensils', color: '#00B549' },
    { id: 'c2', name: 'Transport', icon: 'Bus', color: '#06B6D4' },
  ];

  it('resolves category metadata, percents, and sorts descending', () => {
    const rows: CategoryTotalRow[] = [
      { categoryId: 'c1', total: 6000, count: 3 },
      { categoryId: 'c2', total: 4000, count: 2 },
    ];
    const items = computeCategoryBreakdown(rows, categories as never);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ name: 'Food', icon: 'Utensils', color: '#00B549', percent: 60 });
    expect(items[1]).toMatchObject({ name: 'Transport', percent: 40 });
  });

  it('labels uncategorized rows and handles an empty grand total', () => {
    const items = computeCategoryBreakdown(
      [{ categoryId: null, total: 0, count: 0 }],
      categories as never,
    );
    expect(items[0]?.name).toBe('Uncategorized');
    expect(items[0]?.percent).toBe(0);
  });
});

describe('computeTrend', () => {
  const day1 = new Date(2026, 9, 1, 12, 0, 0).getTime();
  const day2 = new Date(2026, 9, 2, 12, 0, 0).getTime();
  const day3 = new Date(2026, 9, 8, 12, 0, 0).getTime();

  it('buckets daily expenses in ascending order and ignores income', () => {
    const range = { start: startOfDay(day1), end: endOfDay(day3) };
    const points = computeTrend(
      [tx('a', 1000, day2), tx('b', 500, day1), tx('c', 2000, day3, 'income')],
      range,
      'daily',
    );
    expect(points).toHaveLength(2);
    expect(points[0]?.value).toBe(500);
    expect(points[1]?.value).toBe(1000);
    expect(points.every((point) => point.date >= range.start && point.date <= range.end)).toBe(true);
  });

  it('aggregates the same day into one point', () => {
    const sameDay = new Date(2026, 9, 1, 8, 0, 0).getTime();
    const points = computeTrend(
      [tx('a', 300, day1), tx('b', 200, sameDay)],
      { start: startOfDay(day1), end: endOfDay(day2) },
      'daily',
    );
    expect(points).toHaveLength(1);
    expect(points[0]?.value).toBe(500);
  });

  it('buckets weekly and drops points outside the range', () => {
    const range = { start: startOfWeek(day1), end: endOfWeek(day3) };
    const points = computeTrend([tx('a', 100, day1), tx('b', 400, day3)], range, 'weekly');
    expect(points.length).toBeGreaterThanOrEqual(1);
    expect(points.every((point) => point.date >= range.start && point.date <= range.end)).toBe(true);
  });
});

describe('range helpers', () => {
  it('shifts weekly ranges forward and backward', () => {
    const range = { start: startOfWeek(Date.now()), end: endOfWeek(Date.now()) };
    const prev = previousRange(range, 'weekly');
    const next = nextRange(range, 'weekly');
    expect(prev.start).toBeLessThan(range.start);
    expect(next.start).toBeGreaterThan(range.start);
    expect(shiftRange(range, 'weekly', -1)).toEqual(prev);
    expect(shiftRange(range, 'weekly', 1)).toEqual(next);
  });

  it('shifts monthly ranges by one calendar month', () => {
    const range = { start: startOfMonth(Date.now()), end: endOfMonth(Date.now()) };
    const next = nextRange(range, 'monthly');
    expect(new Date(next.start).getMonth()).not.toBe(new Date(range.start).getMonth());
  });

  it('currentRange reflects the requested period', () => {
    const now = Date.now();
    const monthly = currentRange('monthly', now);
    expect(monthly.start).toBe(startOfMonth(now));
    expect(monthly.end).toBe(endOfMonth(now));
    const weekly = currentRange('weekly', now);
    expect(weekly.start).toBe(startOfWeek(now));
    expect(weekly.end).toBe(endOfWeek(now));
  });

  it('computes range duration in days inclusive', () => {
    expect(rangeDurationDays({ start: 0, end: 6 * 24 * 60 * 60 * 1000 })).toBe(7);
  });

  it('formats labels for monthly and weekly periods', () => {
    const now = Date.now();
    expect(formatRangeLabel(currentRange('monthly', now), 'monthly')).toMatch(/[A-Za-z]+ \d{4}/);
    expect(formatRangeLabel(currentRange('weekly', now), 'weekly')).toMatch(/[A-Za-z]{3} \d{1,2} – [A-Za-z]{3} \d{1,2}/);
  });
});
