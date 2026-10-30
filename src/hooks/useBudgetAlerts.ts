import { useEffect, useRef } from 'react';

import type { BudgetHealth } from '@/db/repositories/budgets';
import type { Category } from '@/db/repositories/categories';
import { ensureBudgetChannel, scheduleBudgetAlerts } from '@/services/notifications/budgetAlerts';

export function useBudgetAlerts(
  healthList: BudgetHealth[],
  categories: Category[],
  currency: string,
) {
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current || healthList.length === 0) {
      return;
    }
    ran.current = true;
    void ensureBudgetChannel().then(() => scheduleBudgetAlerts(healthList, categories, currency));
  }, [healthList, categories, currency]);
}
