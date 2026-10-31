import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import TransactionDetailScreen from '../[id]';
import { installRealRepos } from '@/db/test-utils/install-repos';
import type { TestRepos } from '@/db/test-utils/helpers';

let mockTxId = 'tx-1';

jest.mock('expo-router', () => {
  const Stub = ({ children }: { children?: ReactNode }) => children ?? null;
  return {
    useRouter: () => ({
      push: jest.fn(),
      back: jest.fn(),
      replace: jest.fn(),
      navigate: jest.fn(),
      dismiss: jest.fn(),
    }),
    useLocalSearchParams: () => ({ id: mockTxId }),
    usePathname: () => '/',
    useSegments: () => [],
    Stack: Stub,
    Tabs: Stub,
    Slot: Stub,
    Link: Stub,
    Redirect: Stub,
  };
});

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

async function renderDetail() {
  await render(
    <QueryClientProvider client={queryClient}>
      <TransactionDetailScreen />
    </QueryClientProvider>,
  );
  await flush();
}

beforeEach(async () => {
  repos = await installRealRepos();
  const wallet = await repos.wallets.create({
    name: 'Cash',
    type: 'cash',
    currency: 'USD',
    openingBalance: 10000,
  });
  const category = await repos.categories.create({
    name: 'Food',
    kind: 'expense',
    icon: 'Utensils',
    color: '#00B549',
  });
  const tx = await repos.transactions.create({
    walletId: wallet.id,
    categoryId: category.id,
    amount: 2500,
    kind: 'expense',
    happenedAt: Date.now(),
    currency: 'USD',
    note: 'Lunch',
  });
  mockTxId = tx.id;
  queryClient = makeClient();
});
afterEach(() => {
  queryClient.clear();
});

describe('TransactionDetailScreen', () => {
  it('shows the transaction details loaded from the repository', async () => {
    await renderDetail();

    expect(await screen.findByText('-$25.00')).toBeOnTheScreen();
    expect(screen.getByText('Food')).toBeOnTheScreen();
    expect(screen.getByText('Lunch')).toBeOnTheScreen();
    expect(screen.getByText('Cash')).toBeOnTheScreen();
  });

  it('opens the edit sheet and saves changes', async () => {
    await renderDetail();
    expect(await screen.findByText('-$25.00')).toBeOnTheScreen();

    await act(async () => {
      fireEvent.press(screen.getByText('Edit'));
    });
    await flush();

    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Amount'), '30');
    });
    await flush();

    await act(async () => {
      fireEvent.press(screen.getByText('Save changes'));
    });
    await flush();

    expect(await screen.findByText('-$30.00')).toBeOnTheScreen();
  });
});
