import { addDays, addMonths, periodRange, type BudgetPeriod, type DateRange } from './date';

export type { DateRange };

const DAY_MS = 24 * 60 * 60 * 1000;

export type BudgetHealthStatus = 'on-track' | 'near-limit' | 'over-budget';

export interface BudgetMath {
  limit: number;
  spent: number;
  percent: number;
  status: BudgetHealthStatus;
  remaining: number;
}

export function budgetHealthStatus(percent: number): BudgetHealthStatus {
  if (percent >= 100) {
    return 'over-budget';
  }
  if (percent >= 80) {
    return 'near-limit';
  }
  return 'on-track';
}

export function computeBudgetHealth(limit: number, spent: number): BudgetMath {
  const percent = limit > 0 ? (spent / limit) * 100 : 0;
  return {
    limit,
    spent,
    percent,
    status: budgetHealthStatus(percent),
    remaining: Math.max(0, limit - spent),
  };
}

export function carryForward(limit: number, spent: number, rollover: boolean): number {
  if (!rollover) {
    return 0;
  }
  return Math.max(0, limit - spent);
}

export function nextPeriodAmount(limit: number, spent: number, rollover: boolean): number {
  return limit + carryForward(limit, spent, rollover);
}

export function nextPeriodRange(
  period: BudgetPeriod,
  anchorMs: number,
  startsOn?: number,
  endsOn?: number,
): DateRange {
  const current = periodRange(period, anchorMs, startsOn, endsOn);
  switch (period) {
    case 'weekly':
      return { start: addDays(current.start, 7), end: addDays(current.end, 7) };
    case 'monthly':
      return { start: addMonths(current.start, 1), end: addMonths(current.end, 1) };
    case 'custom':
      if (startsOn !== undefined && endsOn !== undefined) {
        const durationDays = Math.max(1, Math.round((endsOn - startsOn) / DAY_MS));
        const nextStart = addDays(current.start, durationDays + 1);
        return { start: nextStart, end: addDays(nextStart, durationDays) };
      }
      return { start: addMonths(current.start, 1), end: addMonths(current.end, 1) };
  }
}

export interface EnvelopeSource {
  limit: number;
  spent: number;
}

export function transferEnvelope(
  from: EnvelopeSource,
  to: EnvelopeSource,
  amount: number,
): { fromLimit: number; toLimit: number } | null {
  const fromRemaining = Math.max(0, from.limit - from.spent);
  if (amount <= 0 || amount > fromRemaining) {
    return null;
  }
  return { fromLimit: from.limit - amount, toLimit: to.limit + amount };
}
