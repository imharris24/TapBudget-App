import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { TransactionFormSheet } from '@/components/feature/TransactionFormSheet';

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
  {
    id: 'c2',
    name: 'Salary',
    icon: 'Banknote',
    color: '#00B549',
    kind: 'income' as const,
    isDefault: true,
    sortOrder: 100,
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
  },
];

async function fillAndSave(onSubmit: jest.Mock, amount: string) {
  await act(async () => {
    fireEvent.changeText(screen.getByLabelText('Amount'), amount);
  });
  await act(async () => {
    fireEvent.press(screen.getByText('Save'));
  });
  await waitFor(() => expect(onSubmit).toHaveBeenCalled());
}

describe('TransactionFormSheet', () => {
  it('submits an expense with minor-unit amount', async () => {
    const onSubmit = jest.fn();
    await render(
      <TransactionFormSheet
        visible
        onClose={() => {}}
        onSubmit={onSubmit}
        wallets={[wallet]}
        categories={categories}
      />,
    );
    await fillAndSave(onSubmit, '25.50');
    const payload = onSubmit.mock.calls[0]?.[0] as {
      amount: number;
      kind: string;
      walletId: string;
      currency: string;
    };
    expect(payload.amount).toBe(2550);
    expect(payload.kind).toBe('expense');
    expect(payload.walletId).toBe('w1');
    expect(payload.currency).toBe('USD');
  });

  it('switches to income and submits with income amount', async () => {
    const onSubmit = jest.fn();
    await render(
      <TransactionFormSheet
        visible
        onClose={() => {}}
        onSubmit={onSubmit}
        wallets={[wallet]}
        categories={categories}
      />,
    );
    await act(async () => {
      fireEvent.press(screen.getByText('Income'));
    });
    await fillAndSave(onSubmit, '100');
    const payload = onSubmit.mock.calls[0]?.[0] as { kind: string; amount: number };
    expect(payload.kind).toBe('income');
    expect(payload.amount).toBe(10000);
  });
});
