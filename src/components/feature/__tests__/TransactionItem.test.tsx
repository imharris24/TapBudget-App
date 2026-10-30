import { render, screen } from '@testing-library/react-native';

import { TransactionItem } from '@/components/feature/TransactionItem';

const category = {
  id: 'c1',
  name: 'Food',
  icon: 'Utensils',
  color: '#00B549',
  kind: 'expense' as const,
  isDefault: true,
  sortOrder: 0,
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
};

function tx(kind: 'expense' | 'income' | 'transfer', amount: number) {
  return {
    id: 't1',
    walletId: 'w1',
    categoryId: kind === 'transfer' ? null : 'c1',
    amount,
    kind,
    transferWalletId: kind === 'transfer' ? 'w2' : null,
    currency: 'USD',
    note: null,
    tags: [],
    happenedAt: 0,
    recurringId: null,
    receiptId: null,
    status: 'confirmed' as const,
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
  };
}

describe('TransactionItem', () => {
  it('renders an expense with a minus sign', async () => {
    await render(
      <TransactionItem transaction={tx('expense', 2500)} category={category} walletName="Cash" />,
    );
    expect(screen.getByText('-$25.00')).toBeOnTheScreen();
    expect(screen.getByText('Food')).toBeOnTheScreen();
  });

  it('renders an income with a plus sign', async () => {
    await render(
      <TransactionItem transaction={tx('income', 5000)} category={category} walletName="Cash" />,
    );
    expect(screen.getByText('+$50.00')).toBeOnTheScreen();
  });

  it('renders a transfer with its wallet label', async () => {
    await render(
      <TransactionItem transaction={tx('transfer', 3000)} category={null} walletName="Cash" />,
    );
    expect(screen.getByText('Transfer')).toBeOnTheScreen();
    expect(screen.getByText('$30.00')).toBeOnTheScreen();
  });
});
