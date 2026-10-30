export type BudgetPeriod = 'weekly' | 'monthly' | 'custom';

const DAY_MS = 24 * 60 * 60 * 1000;

export function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function endOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

export function startOfWeek(ms: number, weekStartsOn = 0): number {
  const d = new Date(startOfDay(ms));
  const day = d.getDay();
  const diff = (day - weekStartsOn + 7) % 7;
  d.setDate(d.getDate() - diff);
  return d.getTime();
}

export function endOfWeek(ms: number, weekStartsOn = 0): number {
  return startOfWeek(ms, weekStartsOn) + 7 * DAY_MS - 1;
}

export function startOfMonth(ms: number): number {
  const d = new Date(ms);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function endOfMonth(ms: number): number {
  const d = new Date(ms);
  d.setMonth(d.getMonth() + 1, 0);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

export function startOfYear(ms: number): number {
  const d = new Date(ms);
  d.setMonth(0, 1);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function endOfYear(ms: number): number {
  const d = new Date(ms);
  d.setFullYear(d.getFullYear() + 1, 0, 0);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

export function addDays(ms: number, days: number): number {
  const d = new Date(ms);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

export function addMonths(ms: number, months: number): number {
  const d = new Date(ms);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, maxDay));
  return d.getTime();
}

export function addYears(ms: number, years: number): number {
  const d = new Date(ms);
  const day = d.getDate();
  d.setDate(1);
  d.setFullYear(d.getFullYear() + years);
  const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, maxDay));
  return d.getTime();
}

export interface DateRange {
  start: number;
  end: number;
}

export function periodRange(
  period: BudgetPeriod,
  anchorMs: number,
  customStart?: number,
  customEnd?: number,
): DateRange {
  switch (period) {
    case 'weekly':
      return { start: startOfWeek(anchorMs), end: endOfWeek(anchorMs) };
    case 'monthly':
      return { start: startOfMonth(anchorMs), end: endOfMonth(anchorMs) };
    case 'custom':
      return {
        start: customStart ?? startOfMonth(anchorMs),
        end: customEnd ?? endOfMonth(anchorMs),
      };
  }
}

export function isInRange(ms: number, range: DateRange): boolean {
  return ms >= range.start && ms <= range.end;
}

export function monthKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function dateKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

export function nowMs(): number {
  return Date.now();
}
