import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { useRecurringLifecycle } from '@/hooks/useRecurring';
import { NotificationsProvider } from '@/providers/NotificationsProvider';
import { usePreferencesStore } from '@/store';

jest.mock('expo-notifications');
jest.mock('@/hooks/useRecurring', () => ({
  useRecurringLifecycle: jest.fn(),
}));

const mockedLifecycle = useRecurringLifecycle as jest.Mock;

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

describe('NotificationsProvider', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    usePreferencesStore.setState({ onboardingCompleted: false });
    mockedLifecycle.mockReset();
  });

  it('requests notification permission once onboarding completes', async () => {
    jest
      .mocked(Notifications.getPermissionsAsync)
      .mockResolvedValue({ granted: false, canAskAgain: true } as never);
    jest
      .mocked(Notifications.requestPermissionsAsync)
      .mockResolvedValue({ granted: true } as never);

    await render(
      <QueryClientProvider client={makeClient()}>
        <NotificationsProvider>
          <Text>child</Text>
        </NotificationsProvider>
      </QueryClientProvider>,
    );
    await flush();

    expect(mockedLifecycle).toHaveBeenCalled();
    expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();

    await act(async () => {
      usePreferencesStore.setState({ onboardingCompleted: true });
    });
    await flush();

    expect(Notifications.getPermissionsAsync).toHaveBeenCalled();
    expect(screen.getByText('child')).toBeOnTheScreen();
  });

  it('does not request permission before onboarding completes', async () => {
    await render(
      <QueryClientProvider client={makeClient()}>
        <NotificationsProvider>
          <Text>child</Text>
        </NotificationsProvider>
      </QueryClientProvider>,
    );
    await flush();

    expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
  });
});
