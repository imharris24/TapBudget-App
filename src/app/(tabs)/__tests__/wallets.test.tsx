import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import WalletsScreen from '@/app/(tabs)/wallets';
import { settingsRepository, transactionsRepository, walletsRepository } from '@/db/repositories';

let queryClient: QueryClient;

function makeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
}

const wallet = {
  id: 'w1',
  name: 'Cash',
  type: 'cash' as const,
  icon: 'Banknote',
  color: '#00B549',
  currency: 'USD',
  openingBalance: 10000,
  isArchived: false,
  sortOrder: 0,
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
  balance: 10000,
};

describe('WalletsScreen', () => {
  beforeEach(() => {
    queryClient = makeClient();
    jest.spyOn(settingsRepository, 'get').mockResolvedValue(null);
    jest.spyOn(walletsRepository, 'list').mockResolvedValue([wallet]);
    jest.spyOn(walletsRepository, 'totalBalance').mockResolvedValue(10000);
    jest.spyOn(walletsRepository, 'create').mockResolvedValue(wallet);
    jest.spyOn(walletsRepository, 'update').mockResolvedValue(wallet);
    jest.spyOn(walletsRepository, 'setArchived').mockResolvedValue(undefined);
    jest.spyOn(transactionsRepository, 'createTransfer').mockResolvedValue({
      transfer: { ...wallet },
    } as never);
  });

  afterEach(() => {
    queryClient.clear();
  });

  it('renders wallets with their total balance', async () => {
    await render(
      <QueryClientProvider client={queryClient}>
        <WalletsScreen />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('Cash')).toBeOnTheScreen();
    expect(screen.getAllByText('$100.00').length).toBeGreaterThan(0);
    expect(screen.getByText('Add wallet')).toBeOnTheScreen();
  });

  it('archives a wallet when its archive button is pressed', async () => {
    await render(
      <QueryClientProvider client={queryClient}>
        <WalletsScreen />
      </QueryClientProvider>,
    );
    const archive = await screen.findByLabelText('Archive Cash');
    await act(async () => {
      fireEvent.press(archive);
      await waitFor(() =>
        expect(walletsRepository.setArchived).toHaveBeenCalledWith('w1', true),
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  });

  it('opens the premium upsell when the free wallet limit is reached', async () => {
    const atLimit = [
      { ...wallet, id: 'w1' },
      { ...wallet, id: 'w2', name: 'Bank' },
      { ...wallet, id: 'w3', name: 'UPI' },
    ];
    walletsRepository.list = jest.fn().mockResolvedValue(atLimit);
    await render(
      <QueryClientProvider client={queryClient}>
        <WalletsScreen />
      </QueryClientProvider>,
    );
    await screen.findByText('UPI');
    await act(async () => {
      fireEvent.press(screen.getByText('Add wallet'));
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(await screen.findByText('TapBudget Premium')).toBeOnTheScreen();
  });
});
