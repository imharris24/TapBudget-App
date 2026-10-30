import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  periodRange,
  isInRange,
  monthKey,
  dateKey,
} from '../date';

function ms(y: number, m: number, d: number, h = 0, min = 0, s = 0): number {
  return new Date(y, m - 1, d, h, min, s).getTime();
}

describe('date', () => {
  it('computes start/end of week (Sunday-start)', () => {
    const anchor = ms(2026, 10, 30, 12);
    expect(startOfWeek(anchor)).toBe(ms(2026, 10, 25));
    expect(endOfWeek(anchor)).toBe(ms(2026, 10, 31, 23, 59, 59) + 999);
  });

  it('computes start/end of month including leap Feb', () => {
    expect(startOfMonth(ms(2026, 2, 15))).toBe(ms(2026, 2, 1));
    expect(endOfMonth(ms(2026, 2, 15))).toBe(ms(2026, 2, 28, 23, 59, 59) + 999);
    expect(endOfMonth(ms(2024, 2, 15))).toBe(ms(2024, 2, 29, 23, 59, 59) + 999);
  });

  it('computes start/end of year', () => {
    expect(startOfYear(ms(2026, 6, 1))).toBe(ms(2026, 1, 1));
    expect(endOfYear(ms(2026, 6, 1))).toBe(ms(2026, 12, 31, 23, 59, 59) + 999);
  });

  it('computes period ranges', () => {
    const anchor = ms(2026, 10, 30, 12);
    const weekly = periodRange('weekly', anchor);
    expect(weekly.start).toBe(ms(2026, 10, 25));
    expect(weekly.end).toBe(ms(2026, 10, 31, 23, 59, 59) + 999);

    const monthly = periodRange('monthly', anchor);
    expect(monthly.start).toBe(ms(2026, 10, 1));
    expect(monthly.end).toBe(ms(2026, 10, 31, 23, 59, 59) + 999);

    const custom = periodRange('custom', anchor, ms(2026, 10, 5), ms(2026, 10, 20));
    expect(custom.start).toBe(ms(2026, 10, 5));
    expect(custom.end).toBe(ms(2026, 10, 20));
  });

  it('checks range membership', () => {
    const range = { start: ms(2026, 10, 1), end: ms(2026, 10, 31) };
    expect(isInRange(ms(2026, 10, 15), range)).toBe(true);
    expect(isInRange(ms(2026, 11, 1), range)).toBe(false);
  });

  it('produces month and date keys', () => {
    expect(monthKey(ms(2026, 3, 5))).toBe('2026-03');
    expect(dateKey(ms(2026, 3, 5))).toBe('2026-03-05');
  });
});
