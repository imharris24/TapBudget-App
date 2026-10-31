import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';

import StatementImportScreen from '@/app/statement-import';
import { categoriesRepository, settingsRepository, walletsRepository } from '@/db/repositories';

let queryClient: QueryClient;

function makeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
}

function renderScreen() {
  return render(
    <QueryClientProvider client={queryClient}>
      <StatementImportScreen />
    </QueryClientProvider>,
  );
}

describe('StatementImportScreen', () => {
  beforeEach(() => {
    queryClient = makeClient();
    jest.spyOn(settingsRepository, 'get').mockResolvedValue(null);
    jest.spyOn(walletsRepository, 'list').mockResolvedValue([]);
    jest.spyOn(categoriesRepository, 'list').mockResolvedValue([]);
  });

  afterEach(() => {
    queryClient.clear();
  });

  it('shows a premium lock for non-pro users', async () => {
    await renderScreen();
    expect(await screen.findByText('Premium feature')).toBeOnTheScreen();
    expect(screen.queryByText('Choose CSV file')).toBeNull();
  });

  it('shows the file picker for pro users', async () => {
    jest.spyOn(settingsRepository, 'get').mockResolvedValue('active');
    await renderScreen();
    expect(await screen.findByText('Choose CSV file')).toBeOnTheScreen();
    expect(screen.getByText(/Map a CSV bank statement/)).toBeOnTheScreen();
  });
});
