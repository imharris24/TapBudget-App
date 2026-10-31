import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { SyncSettingsCard } from '@/components/feature/SyncSettingsCard';
import { installRealRepos } from '@/db/test-utils/install-repos';
import { settingsRepository } from '@/db/repositories';

function makeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
}

describe('SyncSettingsCard', () => {
  const originalUrl = process.env.EXPO_PUBLIC_SYNC_URL;

  beforeAll(() => {
    process.env.EXPO_PUBLIC_SYNC_URL = 'https://sync.example.com';
  });

  afterAll(() => {
    if (originalUrl === undefined) {
      delete process.env.EXPO_PUBLIC_SYNC_URL;
    } else {
      process.env.EXPO_PUBLIC_SYNC_URL = originalUrl;
    }
  });

  beforeEach(async () => {
    await installRealRepos();
  });

  it('renders the cloud sync toggle, disabled by default', async () => {
    await render(
      <QueryClientProvider client={makeClient()}>
        <SyncSettingsCard />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('Cloud sync')).toBeOnTheScreen();
    expect(screen.queryByText('Sync now')).not.toBeOnTheScreen();
  });

  it('shows sync controls when enabled with a configured URL', async () => {
    await settingsRepository.set('sync_enabled', 'true');
    await render(
      <QueryClientProvider client={makeClient()}>
        <SyncSettingsCard />
      </QueryClientProvider>,
    );
    expect(await screen.findByText('Sync now')).toBeOnTheScreen();
  });

  it('persists the enabled flag when toggled on', async () => {
    await render(
      <QueryClientProvider client={makeClient()}>
        <SyncSettingsCard />
      </QueryClientProvider>,
    );
    const toggle = await screen.findByLabelText('Cloud sync');
    await act(async () => {
      fireEvent(toggle, 'valueChange', true);
      await new Promise((resolve) => setTimeout(resolve, 100));
    });
    expect(await settingsRepository.get('sync_enabled')).toBe('true');
  });
});
