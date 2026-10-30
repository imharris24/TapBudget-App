import { useQuery } from '@tanstack/react-query';

import { categoriesRepository, transactionsRepository } from '@/db/repositories';
import { computeCategoryBreakdown, computeSummary, computeTrend, previousRange } from '@/features/insights';
import type { TrendGranularity } from '@/features/insights/trend';
import type { DateRange } from '@/lib/date';
import { insightKeys } from './keys';

export interface InsightRange extends DateRange {
  period: 'weekly' | 'monthly';
}

function rangeKey(range: DateRange): string {
  return `${range.start}-${range.end}`;
}

export function useInsightsSummary(range: InsightRange) {
  const prev = previousRange(range, range.period);
  return useQuery({
    queryKey: insightKeys.summary(rangeKey(range)),
    queryFn: async () => {
      const [income, expense, previousIncome, previousExpense] = await Promise.all([
        transactionsRepository.sumByKind('income', range),
        transactionsRepository.sumByKind('expense', range),
        transactionsRepository.sumByKind('income', prev),
        transactionsRepository.sumByKind('expense', prev),
      ]);
      return computeSummary(income, expense, previousIncome, previousExpense);
    },
  });
}

export function useInsightsBreakdown(range: DateRange) {
  return useQuery({
    queryKey: insightKeys.breakdown(rangeKey(range)),
    queryFn: async () => {
      const [rows, categories] = await Promise.all([
        transactionsRepository.categoryTotals(range),
        categoriesRepository.list(),
      ]);
      return computeCategoryBreakdown(rows, categories);
    },
  });
}

export function useInsightsTrend(range: DateRange, granularity: TrendGranularity) {
  return useQuery({
    queryKey: insightKeys.trend(rangeKey(range), granularity),
    queryFn: async () => {
      const transactions = await transactionsRepository.list({
        kind: 'expense',
        start: range.start,
        end: range.end,
      });
      return computeTrend(transactions, range, granularity);
    },
  });
}
