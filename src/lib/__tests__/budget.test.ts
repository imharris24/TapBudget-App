import {
  budgetHealthStatus,
  carryForward,
  computeBudgetHealth,
  nextPeriodAmount,
  nextPeriodRange,
  transferEnvelope,
} from '../budget';

function ms(y: number, m: number, d: number): number {
  return new Date(y, m - 1, d, 12).getTime();
}

function ms0(y: number, m: number, d: number): number {
  return new Date(y, m - 1, d).getTime();
}

function msEnd(y: number, m: number, d: number): number {
  return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
}

describe('budget math', () => {
  it('derives status thresholds', () => {
    expect(budgetHealthStatus(50)).toBe('on-track');
    expect(budgetHealthStatus(79.9)).toBe('on-track');
    expect(budgetHealthStatus(80)).toBe('near-limit');
    expect(budgetHealthStatus(99)).toBe('near-limit');
    expect(budgetHealthStatus(100)).toBe('over-budget');
    expect(budgetHealthStatus(120)).toBe('over-budget');
  });

  it('computes health with remaining', () => {
    const health = computeBudgetHealth(10000, 2500);
    expect(health.percent).toBe(25);
    expect(health.status).toBe('on-track');
    expect(health.remaining).toBe(7500);
  });

  it('clamps remaining at zero when over budget', () => {
    const health = computeBudgetHealth(5000, 7000);
    expect(health.remaining).toBe(0);
    expect(health.status).toBe('over-budget');
  });

  it('carries forward unused amount only when rollover is on', () => {
    expect(carryForward(10000, 4000, true)).toBe(6000);
    expect(carryForward(10000, 4000, false)).toBe(0);
    expect(carryForward(5000, 7000, true)).toBe(0);
  });

  it('computes next period amount with carry', () => {
    expect(nextPeriodAmount(10000, 4000, true)).toBe(16000);
    expect(nextPeriodAmount(10000, 4000, false)).toBe(10000);
  });

  it('computes next weekly period range', () => {
    const anchor = ms(2026, 10, 15);
    const next = nextPeriodRange('weekly', anchor);
    expect(next.start).toBe(ms0(2026, 10, 18));
    expect(next.end).toBe(msEnd(2026, 10, 24));
  });

  it('computes next monthly period range', () => {
    const anchor = ms(2026, 10, 15);
    const next = nextPeriodRange('monthly', anchor);
    expect(next.start).toBe(ms0(2026, 11, 1));
    expect(next.end).toBe(msEnd(2026, 11, 30));
  });

  it('computes next custom period range from duration', () => {
    const start = ms(2026, 10, 1);
    const end = ms(2026, 10, 15);
    const next = nextPeriodRange('custom', start, start, end);
    expect(next.start).toBe(ms(2026, 10, 16));
    expect(next.end).toBe(ms(2026, 10, 30));
  });

  it('transfers unused envelope between budgets', () => {
    const result = transferEnvelope(
      { limit: 10000, spent: 4000 },
      { limit: 20000, spent: 0 },
      3000,
    );
    expect(result).toEqual({ fromLimit: 7000, toLimit: 23000 });
  });

  it('rejects invalid envelope transfers', () => {
    expect(
      transferEnvelope({ limit: 10000, spent: 4000 }, { limit: 20000, spent: 0 }, 0),
    ).toBeNull();
    expect(
      transferEnvelope({ limit: 10000, spent: 4000 }, { limit: 20000, spent: 0 }, 7000),
    ).toBeNull();
    expect(
      transferEnvelope({ limit: 10000, spent: 4000 }, { limit: 20000, spent: 0 }, -1),
    ).toBeNull();
  });
});
