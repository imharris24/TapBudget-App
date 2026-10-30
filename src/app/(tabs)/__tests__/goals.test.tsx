import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import GoalsScreen from '@/app/(tabs)/goals';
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

async function renderGoals() {
  await render(
    <QueryClientProvider client={queryClient}>
      <GoalsScreen />
    </QueryClientProvider>,
  );
  await flush();
}

beforeEach(async () => {
  repos = await installRealRepos();
  await repos.wallets.create({ name: 'Cash', type: 'cash', currency: 'USD', openingBalance: 0 });
  queryClient = makeClient();
});

afterEach(() => {
  queryClient.clear();
});

describe('Goals screen', () => {
  it('creates a goal and shows its progress', async () => {
    await renderGoals();
    expect(await screen.findByText('No goals yet. Create one to start saving.')).toBeOnTheScreen();

    await act(async () => {
      fireEvent.press(screen.getByText('New goal'));
    });
    await flush();

    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Name'), 'Trip');
    });
    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Target amount'), '500');
    });
    await flush();

    await act(async () => {
      fireEvent.press(screen.getByText('Create goal'));
    });
    await flush();

    expect(await screen.findByText('Trip')).toBeOnTheScreen();
    expect(screen.getAllByText('0%').length).toBeGreaterThan(0);
    expect(screen.getByText('$500.00 to go')).toBeOnTheScreen();
  });

  it('celebrates a goal once it reaches 100%', async () => {
    const goal = await repos.goals.create({ name: 'Phone', targetAmount: 10000 });

    await renderGoals();
    expect(await screen.findByText('Phone')).toBeOnTheScreen();

    await act(async () => {
      fireEvent.press(screen.getByText('Add'));
    });
    await flush();

    await act(async () => {
      fireEvent.changeText(screen.getByLabelText('Amount'), '100');
    });
    await flush();

    await act(async () => {
      fireEvent.press(screen.getByText('Contribute'));
    });
    await flush();

    expect(await screen.findByText('Goal reached! Nice work.')).toBeOnTheScreen();
    expect(screen.getByText('100%')).toBeOnTheScreen();
  });
});
