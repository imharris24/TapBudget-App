import { computeNextRun, computeReminderAt, isReminderDue } from '@/lib/recurring';

const DAY = 24 * 60 * 60 * 1000;

describe('computeNextRun', () => {
  it('advances daily by the interval', () => {
    const from = new Date(2026, 0, 10, 9, 0, 0).getTime();
    expect(computeNextRun({ frequency: 'daily', interval: 1 }, from)).toBe(from + DAY);
    expect(computeNextRun({ frequency: 'daily', interval: 3 }, from)).toBe(from + 3 * DAY);
  });

  it('advances weekly by the interval in whole weeks', () => {
    const from = new Date(2026, 0, 10, 9, 0, 0).getTime();
    expect(computeNextRun({ frequency: 'weekly', interval: 1 }, from)).toBe(from + 7 * DAY);
    expect(computeNextRun({ frequency: 'weekly', interval: 2 }, from)).toBe(from + 14 * DAY);
  });

  it('advances monthly preserving the anchor day', () => {
    const from = new Date(2026, 0, 15, 9, 0, 0).getTime();
    const next = computeNextRun({ frequency: 'monthly', interval: 1 }, from);
    const d = new Date(next);
    expect(d.getMonth()).toBe(1);
    expect(d.getDate()).toBe(15);
  });

  it('clamps monthly to the last day for short months (leap aware)', () => {
    const from = new Date(2026, 0, 31, 9, 0, 0).getTime();
    const feb = new Date(computeNextRun({ frequency: 'monthly', interval: 1 }, from));
    expect(feb.getMonth()).toBe(1);
    expect(feb.getDate()).toBe(28);
  });

  it('advances yearly by the interval', () => {
    const from = new Date(2026, 5, 20, 9, 0, 0).getTime();
    const next = computeNextRun({ frequency: 'yearly', interval: 1 }, from);
    const d = new Date(next);
    expect(d.getFullYear()).toBe(2027);
    expect(d.getMonth()).toBe(5);
    expect(d.getDate()).toBe(20);
  });

  it('handles custom frequency with a day of month', () => {
    const from = new Date(2026, 0, 10, 9, 0, 0).getTime();
    const next = computeNextRun({ frequency: 'custom', interval: 1, dayOfMonth: 5 }, from);
    const d = new Date(next);
    expect(d.getDate()).toBe(5);
    expect(d.getMonth()).toBe(1);
  });

  it('handles custom frequency with a day of week', () => {
    const from = new Date(2026, 0, 10, 9, 0, 0).getTime();
    const next = computeNextRun({ frequency: 'custom', interval: 1, dayOfWeek: 1 }, from);
    expect(new Date(next).getDay()).toBe(1);
  });

  it('falls back to a positive interval of 1', () => {
    const from = new Date(2026, 0, 10, 9, 0, 0).getTime();
    expect(computeNextRun({ frequency: 'daily', interval: 0 }, from)).toBe(from + DAY);
  });
});

describe('reminder helpers', () => {
  const nextRunAt = new Date(2026, 0, 15, 9, 0, 0).getTime();

  it('computes a reminder timestamp the given number of days before', () => {
    expect(computeReminderAt(nextRunAt, 3)).toBe(nextRunAt - 3 * DAY);
  });

  it('is due only inside the reminder window', () => {
    expect(isReminderDue(nextRunAt, 3, nextRunAt - 2 * DAY)).toBe(true);
    expect(isReminderDue(nextRunAt, 3, nextRunAt - 4 * DAY)).toBe(false);
    expect(isReminderDue(nextRunAt, 3, nextRunAt)).toBe(false);
  });

  it('never fires when reminder days are zero', () => {
    expect(isReminderDue(nextRunAt, 0, nextRunAt - DAY)).toBe(false);
  });
});
