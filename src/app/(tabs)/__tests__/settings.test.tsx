import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';

import SettingsScreen from '@/app/(tabs)/settings';
import { settingsRepository } from '@/db/repositories';

function makeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
}

describe('Settings screen', () => {
  beforeEach(() => {
    jest.spyOn(settingsRepository, 'get').mockResolvedValue(null);
  });

  it('renders the recurring transactions entry', async () => {
    await render(
      <QueryClientProvider client={makeClient()}>
        <SettingsScreen />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('Settings')).toBeOnTheScreen();
    expect(screen.getByText('Recurring transactions')).toBeOnTheScreen();
    expect(screen.getByText('Export transactions (CSV)')).toBeOnTheScreen();
  });

  it('navigates to the recurring screen when pressed', async () => {
    const { router } = jest.requireMock('expo-router');
    await render(
      <QueryClientProvider client={makeClient()}>
        <SettingsScreen />
      </QueryClientProvider>,
    );
    await screen.findByText('Settings');
    fireEvent.press(screen.getByTestId('open-recurring'));
    expect(router.push).toHaveBeenCalledWith('/recurring');
  });
});
