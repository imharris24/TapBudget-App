import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { installRealRepos } from '@/db/test-utils/install-repos';
import { WidgetProvider } from '@/providers/WidgetProvider';
import { readWidgetData } from '@/services/widget/service';

let queryClient: QueryClient;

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

describe('WidgetProvider', () => {
  beforeEach(() => {
    queryClient = makeClient();
  });

  afterEach(() => {
    queryClient.clear();
  });

  it('renders children and refreshes the widget payload from real data', async () => {
    const repos = await installRealRepos();
    await repos.wallets.create({
      name: 'Cash',
      type: 'cash',
      currency: 'USD',
      openingBalance: 12000,
    });

    await render(
      <QueryClientProvider client={queryClient}>
        <WidgetProvider>
          <Text>child</Text>
        </WidgetProvider>
      </QueryClientProvider>,
    );
    await flush();

    expect(screen.getByText('child')).toBeOnTheScreen();
    const payload = await readWidgetData();
    expect(payload?.balance).toBe(12000);
  });
});
