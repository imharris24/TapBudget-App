import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';

import HomeScreen from '@/app/(tabs)/index';
import {
  categoriesRepository,
  transactionsRepository,
  walletsRepository,
} from '@/db/repositories';

let queryClient: QueryClient;

function makeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
}

describe('HomeScreen', () => {
  beforeEach(() => {
    queryClient = makeClient();
    jest.spyOn(walletsRepository, 'list').mockResolvedValue([]);
    jest.spyOn(walletsRepository, 'totalBalance').mockResolvedValue(0);
    jest.spyOn(categoriesRepository, 'list').mockResolvedValue([]);
    jest.spyOn(categoriesRepository, 'seedDefaults').mockResolvedValue(0);
    jest.spyOn(transactionsRepository, 'list').mockResolvedValue([]);
    jest.spyOn(transactionsRepository, 'create').mockResolvedValue({} as never);
    jest.spyOn(transactionsRepository, 'update').mockResolvedValue({} as never);
    jest.spyOn(transactionsRepository, 'softDelete').mockResolvedValue(undefined);
    jest.spyOn(transactionsRepository, 'createTransfer').mockResolvedValue({} as never);
  });

  afterEach(() => {
    queryClient.clear();
  });

  it('renders the brand title and tagline', async () => {
    await render(
      <QueryClientProvider client={queryClient}>
        <HomeScreen />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('TapBudget')).toBeOnTheScreen();
    expect(screen.getByText('Money in a tap.')).toBeOnTheScreen();
  });

  it('renders the quick action buttons', async () => {
    await render(
      <QueryClientProvider client={queryClient}>
        <HomeScreen />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('Add Expense')).toBeOnTheScreen();
    expect(screen.getByText('Add Income')).toBeOnTheScreen();
    expect(screen.getByText('Transfer')).toBeOnTheScreen();
  });

  it('shows an empty state when there are no transactions', async () => {
    await render(
      <QueryClientProvider client={queryClient}>
        <HomeScreen />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('No transactions')).toBeOnTheScreen();
  });
});
