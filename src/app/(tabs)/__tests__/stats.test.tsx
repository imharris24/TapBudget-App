import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import StatsScreen from '@/app/(tabs)/stats';
import { installRealRepos } from '@/db/test-utils/install-repos';
import type { TestRepos } from '@/db/test-utils/helpers';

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

async function renderStats() {
  await render(
    <QueryClientProvider client={queryClient}>
      <StatsScreen />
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

describe('Stats screen', () => {
  it('renders period summary figures that match the database', async () => {
    const wallet = (await repos.wallets.list())[0]!;
    const category = (await repos.categories.list())[0]!;
    await repos.transactions.create({
      walletId: wallet.id,
      categoryId: category.id,
      amount: 5000,
      kind: 'expense',
      happenedAt: Date.now(),
      currency: 'USD',
    });
    await repos.transactions.create({
      walletId: wallet.id,
      amount: 10000,
      kind: 'income',
      happenedAt: Date.now(),
      currency: 'USD',
    });

    await renderStats();

    expect(await screen.findByText('$100.00')).toBeOnTheScreen();
    expect(screen.getAllByText('$50.00').length).toBeGreaterThanOrEqual(1);
    expect(await screen.findByText('Food')).toBeOnTheScreen();
  });

  it('shows an empty state when there are no expenses', async () => {
    await renderStats();
    expect(await screen.findByText('No expenses in this period.')).toBeOnTheScreen();
  });

  it('drills down into a category to reveal its transactions (premium)', async () => {
    await repos.settings.set('premium_entitlement', 'active');
    const wallet = (await repos.wallets.list())[0]!;
    const category = (await repos.categories.list())[0]!;
    await repos.transactions.create({
      walletId: wallet.id,
      categoryId: category.id,
      amount: 3000,
      kind: 'expense',
      happenedAt: Date.now(),
      currency: 'USD',
      note: 'Lunch',
    });

    await renderStats();

    await act(async () => {
      fireEvent.press(await screen.findByText('View →'));
    });
    await flush();

    expect(await screen.findByText('1 transaction · $30.00')).toBeOnTheScreen();
    expect(screen.getAllByText('-$30.00').length).toBeGreaterThanOrEqual(1);
  });
});
