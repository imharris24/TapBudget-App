import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { QuickAddSheet } from '@/components/feature/QuickAddSheet';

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

describe('QuickAddSheet', () => {
  it('quick-adds an expense', async () => {
    const onSubmit = jest.fn();
    await render(
      <QuickAddSheet
        visible
        onClose={() => {}}
        wallets={[wallet]}
        categories={categories}
        onSubmit={onSubmit}
      />,
    );
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Amount'), '12');
    });
    await act(async () => {
      fireEvent.press(screen.getByText('Add'));
    });
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    const payload = onSubmit.mock.calls[0]?.[0] as {
      amount: number;
      kind: string;
      walletId: string;
    };
    expect(payload.amount).toBe(1200);
    expect(payload.kind).toBe('expense');
    expect(payload.walletId).toBe('w1');
  });
});
