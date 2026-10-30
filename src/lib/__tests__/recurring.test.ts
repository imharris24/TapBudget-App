import { computeNextRun } from '../recurring';
import { startOfDay, addDays } from '../date';

function ms(y: number, m: number, d: number): number {
  return new Date(y, m - 1, d).getTime();
}

describe('computeNextRun', () => {
  const base = ms(2026, 1, 15);

  it('advances daily by interval', () => {
    expect(computeNextRun({ frequency: 'daily', interval: 1 }, base)).toBe(addDays(base, 1));
    expect(computeNextRun({ frequency: 'daily', interval: 3 }, base)).toBe(addDays(base, 3));
  });

  it('advances weekly by interval weeks', () => {
    expect(computeNextRun({ frequency: 'weekly', interval: 1 }, base)).toBe(addDays(base, 7));
    expect(computeNextRun({ frequency: 'weekly', interval: 2 }, base)).toBe(addDays(base, 14));
  });

  it('advances monthly by interval months', () => {
    const next = computeNextRun({ frequency: 'monthly', interval: 1 }, base);
    expect(new Date(next).getMonth()).toBe(1);
    expect(computeNextRun({ frequency: 'monthly', interval: 2 }, base)).toBe(
      computeNextRun({ frequency: 'monthly', interval: 1 }, computeNextRun({ frequency: 'monthly', interval: 1 }, base)),
    );
  });

  it('clamps monthly day-of-month to the last day of the month', () => {
    const jan31 = ms(2026, 1, 31);
    const next = computeNextRun({ frequency: 'monthly', interval: 1, dayOfMonth: 31 }, jan31);
    expect(new Date(next).getMonth()).toBe(1);
    expect(new Date(next).getDate()).toBe(28);
  });

  it('advances yearly by interval years', () => {
    const next = computeNextRun({ frequency: 'yearly', interval: 1 }, base);
    expect(new Date(next).getFullYear()).toBe(2027);
  });

  it('defaults interval to 1 when non-positive', () => {
    expect(computeNextRun({ frequency: 'daily', interval: 0 }, base)).toBe(addDays(base, 1));
  });

  it('handles custom frequency via day of month', () => {
    const next = computeNextRun({ frequency: 'custom', interval: 1, dayOfMonth: 20 }, base);
    expect(new Date(next).getDate()).toBe(20);
    expect(new Date(next).getMonth()).toBe(1);
  });

  it('starts at startOfDay anchor', () => {
    expect(computeNextRun({ frequency: 'daily', interval: 1 }, startOfDay(base))).toBe(
      addDays(startOfDay(base), 1),
    );
  });
});
