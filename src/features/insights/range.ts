import { addDays, addMonths, endOfMonth, endOfWeek, startOfMonth, startOfWeek, type DateRange } from '@/lib/date';

export function currentRange(period: 'weekly' | 'monthly', anchorMs = Date.now()): DateRange {
  return period === 'weekly'
    ? { start: startOfWeek(anchorMs), end: endOfWeek(anchorMs) }
    : { start: startOfMonth(anchorMs), end: endOfMonth(anchorMs) };
}

export function formatRangeLabel(range: DateRange, period: 'weekly' | 'monthly'): string {
  const start = new Date(range.start);
  const end = new Date(range.end);
  if (period === 'monthly') {
    return start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }
  const from = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const to = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${from} – ${to}`;
}

export function previousRange(range: DateRange, period: 'weekly' | 'monthly'): DateRange {
  const duration = range.end - range.start;
  if (period === 'weekly') {
    return { start: addDays(range.start, -7), end: addDays(range.end, -7) };
  }
  return { start: addMonths(range.start, -1), end: addMonths(range.end, -1) };
}

export function nextRange(range: DateRange, period: 'weekly' | 'monthly'): DateRange {
  if (period === 'weekly') {
    return { start: addDays(range.start, 7), end: addDays(range.end, 7) };
  }
  return { start: addMonths(range.start, 1), end: addMonths(range.end, 1) };
}

export function shiftRange(range: DateRange, period: 'weekly' | 'monthly', direction: -1 | 1): DateRange {
  if (direction === -1) {
    return previousRange(range, period);
  }
  return nextRange(range, period);
}

export function rangeDurationDays(range: DateRange): number {
  return Math.round((range.end - range.start) / (24 * 60 * 60 * 1000)) + 1;
}
