import { render, screen } from '@testing-library/react-native';

import { BalanceHero } from '@/components/feature/BalanceHero';

describe('BalanceHero', () => {
  it('shows total balance, income, and expense', async () => {
    await render(<BalanceHero balance={12345} income={5000} expense={2000} currency="USD" />);
    expect(screen.getByText('Total balance')).toBeOnTheScreen();
    expect(screen.getByText('$123.45')).toBeOnTheScreen();
    expect(screen.getByText('$50.00')).toBeOnTheScreen();
    expect(screen.getByText('$20.00')).toBeOnTheScreen();
  });
});
