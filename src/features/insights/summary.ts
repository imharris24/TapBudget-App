export interface PeriodSummary {
  income: number;
  expense: number;
  net: number;
  previousIncome: number;
  previousExpense: number;
  incomeDelta: number;
  expenseDelta: number;
  netDelta: number;
}

function percentChange(current: number, previous: number): number {
  if (previous === 0) {
    return current === 0 ? 0 : 100;
  }
  return ((current - previous) / previous) * 100;
}

export function computeSummary(
  income: number,
  expense: number,
  previousIncome: number,
  previousExpense: number,
): PeriodSummary {
  return {
    income,
    expense,
    net: income - expense,
    previousIncome,
    previousExpense,
    incomeDelta: percentChange(income, previousIncome),
    expenseDelta: percentChange(expense, previousExpense),
    netDelta: percentChange(income - expense, previousIncome - previousExpense),
  };
}
