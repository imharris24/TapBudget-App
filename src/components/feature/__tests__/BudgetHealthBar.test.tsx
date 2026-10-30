import { render, screen } from '@testing-library/react-native';

import { BudgetHealthBar } from '@/components/feature/BudgetHealthBar';
import type { Budget, BudgetHealth } from '@/db/repositories/budgets';

const budget: Budget = {
  id: 'b1',
  categoryId: 'c1',
  walletId: null,
  period: 'monthly',
  amount: 10000,
  rollover: false,
  startsOn: null,
  endsOn: null,
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
};

function makeHealth(spent: number, limit: number): BudgetHealth {
  const percent = (spent / limit) * 100;
  const status = percent >= 100 ? 'over-budget' : percent >= 80 ? 'near-limit' : 'on-track';
  return { budget, limit, spent, percent, status };
}

describe('BudgetHealthBar', () => {
  it('shows spent, limit and percent on track', async () => {
    await render(<BudgetHealthBar health={makeHealth(5000, 10000)} currency="USD" />);
    expect(screen.getByText('$50.00 / $100.00')).toBeOnTheScreen();
    expect(screen.getByText('50%')).toBeOnTheScreen();
    expect(screen.getByText('On track')).toBeOnTheScreen();
    expect(screen.getByText('$50.00 left')).toBeOnTheScreen();
  });

  it('shows near-limit status at 80%', async () => {
    await render(<BudgetHealthBar health={makeHealth(8000, 10000)} currency="USD" />);
    expect(screen.getByText('Near limit')).toBeOnTheScreen();
  });

  it('shows over-budget status and overspend', async () => {
    await render(<BudgetHealthBar health={makeHealth(12000, 10000)} currency="USD" />);
    expect(screen.getByText('Over budget')).toBeOnTheScreen();
    expect(screen.getByText('$20.00 over')).toBeOnTheScreen();
  });

  it('hides status footer in compact mode', async () => {
    await render(<BudgetHealthBar health={makeHealth(5000, 10000)} currency="USD" compact />);
    expect(screen.queryByText('On track')).toBeNull();
  });
});
