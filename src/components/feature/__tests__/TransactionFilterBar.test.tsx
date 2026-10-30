import { fireEvent, render, screen } from '@testing-library/react-native';

import { TransactionFilterBar } from '@/components/feature/TransactionFilterBar';
import { DEFAULT_TRANSACTION_FILTERS } from '@/features/transactions/filters';

const wallet = {
  id: 'w1',
  name: 'Cash',
  type: 'cash' as const,
  icon: 'Banknote',
  color: '#00B549',
  currency: 'USD',
  openingBalance: 0,
  isArchived: false,
  sortOrder: 0,
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
};

const categories = [
  {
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
  },
];

describe('TransactionFilterBar', () => {
  it('filters by wallet', async () => {
    const onChange = jest.fn();
    await render(
      <TransactionFilterBar
        value={DEFAULT_TRANSACTION_FILTERS}
        onChange={onChange}
        wallets={[wallet]}
        categories={categories}
      />,
    );
    fireEvent.press(screen.getByText('Cash'));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ walletId: 'w1' }));
  });

  it('filters by period', async () => {
    const onChange = jest.fn();
    await render(
      <TransactionFilterBar
        value={DEFAULT_TRANSACTION_FILTERS}
        onChange={onChange}
        wallets={[wallet]}
        categories={categories}
      />,
    );
    fireEvent.press(screen.getByText('Month'));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ period: 'month' }));
  });
});
