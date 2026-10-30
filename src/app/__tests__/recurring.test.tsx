import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import RecurringScreen from '@/app/recurring';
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

async function renderRecurring() {
  await render(
    <QueryClientProvider client={queryClient}>
      <RecurringScreen />
    </QueryClientProvider>,
  );
  await flush();
}

beforeEach(async () => {
  repos = await installRealRepos();
  await repos.wallets.create({ name: 'Cash', type: 'cash', currency: 'USD', openingBalance: 0 });
  await repos.categories.create({
    name: 'Rent',
    kind: 'expense',
    icon: 'Home',
    color: '#00B549',
  });
  queryClient = makeClient();
});

afterEach(() => {
  queryClient.clear();
});

describe('Recurring screen', () => {
  it('shows an empty state and creates a rule', async () => {
    await renderRecurring();
    expect(
      await screen.findByText('No recurring rules yet. Add one to automate a bill or income.'),
    ).toBeOnTheScreen();

    await act(async () => {
      fireEvent.press(screen.getByText('Add rule'));
    });
    await flush();

    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Amount'), '1200');
    });
    await flush();

    await act(async () => {
      fireEvent.press(screen.getByText('Create rule'));
    });
    await flush();

    expect(await screen.findByText('-$1,200.00')).toBeOnTheScreen();
    const rules = await repos.recurring.list();
    expect(rules).toHaveLength(1);
    expect(rules[0]?.amount).toBe(120000);
  });

  it('skips an occurrence by advancing the next run', async () => {
    const wallet = (await repos.wallets.list())[0]!;
    const category = (await repos.categories.list())[0]!;
    const rule = await repos.recurring.create({
      walletId: wallet.id,
      categoryId: category.id,
      amount: 50000,
      kind: 'expense',
      frequency: 'monthly',
      startOn: Date.now(),
      reminderDays: 0,
    });

    await renderRecurring();

    const before = (await repos.recurring.get(rule.id))?.nextRunAt ?? 0;
    await act(async () => {
      fireEvent.press(await screen.findByTestId(`skip-recurring-${rule.id}`));
    });
    await flush();

    const after = (await repos.recurring.get(rule.id))?.nextRunAt ?? 0;
    expect(after).toBeGreaterThan(before);
  });

  it('deletes a rule', async () => {
    const wallet = (await repos.wallets.list())[0]!;
    const rule = await repos.recurring.create({
      walletId: wallet.id,
      amount: 2500,
      kind: 'expense',
      frequency: 'weekly',
      startOn: Date.now(),
      reminderDays: 0,
    });

    await renderRecurring();

    await act(async () => {
      fireEvent.press(await screen.findByTestId(`delete-recurring-${rule.id}`));
    });
    await flush();

    expect(await repos.recurring.get(rule.id)).toBeNull();
  });
});
