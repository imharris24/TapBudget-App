import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import HomeScreen from '@/app/(tabs)/index';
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

async function renderHome() {
  await render(
    <QueryClientProvider client={queryClient}>
      <HomeScreen />
    </QueryClientProvider>,
  );
  await flush();
}

beforeEach(async () => {
  repos = await installRealRepos();
  await repos.wallets.create({ name: 'Cash', type: 'cash', currency: 'USD', openingBalance: 10000 });
  await repos.categories.create({ name: 'Food', kind: 'expense', icon: 'Utensils', color: '#00B549' });
  queryClient = makeClient();
});

afterEach(() => {
  queryClient.clear();
});

describe('Home dashboard integration', () => {
  it('quick-adds an expense and updates the list and balance', async () => {
    await renderHome();

    await act(async () => {
      fireEvent.press(screen.getByText('Add Expense'));
    });
    await flush();

    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Amount'), '25');
    });
    await flush();

    await act(async () => {
      fireEvent.press(screen.getByText('Add'));
    });
    await flush();

    expect(await screen.findByText('-$25.00')).toBeOnTheScreen();
    expect(screen.getAllByText('$75.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$25.00').length).toBeGreaterThan(0);
  });

  it('edits an existing transaction and updates its amount', async () => {
    const wallet = (await repos.wallets.list())[0]!;
    const category = (await repos.categories.list())[0]!;
    const tx = await repos.transactions.create({
      walletId: wallet.id,
      amount: 2500,
      kind: 'expense',
      categoryId: category.id,
      happenedAt: Date.now(),
      currency: 'USD',
    });

    await renderHome();

    await act(async () => {
      fireEvent.press(screen.getByTestId(`transaction-${tx.id}`));
    });
    await flush();

    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Amount'), '40');
    });
    await flush();

    await act(async () => {
      fireEvent.press(screen.getByText('Save changes'));
    });
    await flush();

    expect(await screen.findByText('-$40.00')).toBeOnTheScreen();
  });

  it('deletes a transaction and clears the list', async () => {
    const wallet = (await repos.wallets.list())[0]!;
    const category = (await repos.categories.list())[0]!;
    const tx = await repos.transactions.create({
      walletId: wallet.id,
      amount: 2500,
      kind: 'expense',
      categoryId: category.id,
      happenedAt: Date.now(),
      currency: 'USD',
    });

    await renderHome();
    expect(await screen.findByText('-$25.00')).toBeOnTheScreen();

    await act(async () => {
      fireEvent.press(screen.getByTestId(`transaction-${tx.id}`));
    });
    await flush();

    await act(async () => {
      fireEvent.press(screen.getByText('Delete'));
    });
    await flush();

    expect(await screen.findByText('No transactions')).toBeOnTheScreen();
  });
});
