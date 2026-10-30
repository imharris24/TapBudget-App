import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import BudgetsScreen from '@/app/(tabs)/budgets';
import { installRealRepos } from '@/db/test-utils/install-repos';
import type { TestRepos } from '@/db/test-utils/helpers';

jest.mock('@/services/notifications/budgetAlerts', () => ({
  ensureBudgetChannel: jest.fn().mockResolvedValue(undefined),
  scheduleBudgetAlerts: jest.fn().mockResolvedValue(0),
}));

let queryClient: QueryClient;
let repos: TestRepos;

function makeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
}

async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

async function renderBudgets() {
  await render(
    <QueryClientProvider client={queryClient}>
      <BudgetsScreen />
    </QueryClientProvider>,
  );
  await flush();
}

beforeEach(async () => {
  repos = await installRealRepos();
  await repos.wallets.create({ name: 'Cash', type: 'cash', currency: 'USD', openingBalance: 0 });
  await repos.categories.create({
    name: 'Food',
    kind: 'expense',
    icon: 'Utensils',
    color: '#00B549',
  });
  queryClient = makeClient();
});

afterEach(() => {
  queryClient.clear();
});

describe('Budgets screen', () => {
  it('creates a budget and shows its health', async () => {
    await renderBudgets();
    expect(
      await screen.findByText('No budgets yet. Set one up to keep spending in check.'),
    ).toBeOnTheScreen();

    await act(async () => {
      fireEvent.press(screen.getByText('Add budget'));
    });
    await flush();

    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Limit'), '100');
    });
    await flush();

    await act(async () => {
      fireEvent.press(screen.getByText('Create budget'));
    });
    await flush();

    expect(await screen.findByText('$100.00')).toBeOnTheScreen();
    expect(await screen.findByText(/Monthly/)).toBeOnTheScreen();
    expect((await repos.budgets.listActive()).length).toBe(1);
  });

  it('reflects spending in the health bar', async () => {
    const wallet = (await repos.wallets.list())[0]!;
    const category = (await repos.categories.list())[0]!;
    await repos.budgets.create({ categoryId: category.id, period: 'monthly', amount: 10000 });
    await repos.transactions.create({
      walletId: wallet.id,
      categoryId: category.id,
      amount: 8000,
      kind: 'expense',
      happenedAt: Date.now(),
      currency: 'USD',
    });

    await renderBudgets();

    expect(await screen.findByText('80%')).toBeOnTheScreen();
    expect(await screen.findByText('Near limit')).toBeOnTheScreen();
  });

  it('deletes a budget', async () => {
    const category = (await repos.categories.list())[0]!;
    const budget = await repos.budgets.create({
      categoryId: category.id,
      period: 'monthly',
      amount: 10000,
    });

    await renderBudgets();

    await act(async () => {
      fireEvent.press(await screen.findByTestId(`delete-budget-${budget.id}`));
    });
    await flush();

    expect(await repos.budgets.get(budget.id)).toBeNull();
    expect(
      await screen.findByText('No budgets yet. Set one up to keep spending in check.'),
    ).toBeOnTheScreen();
  });
});
