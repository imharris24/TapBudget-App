import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { WidgetSettingsCard } from '@/components/feature/WidgetSettingsCard';
import { usePreferencesStore } from '@/store';

jest.mock('@/hooks/useWidgetData', () => ({
  useWidgetData: jest.fn(),
}));

jest.mock('@/hooks/usePremium', () => ({
  useIsPro: jest.fn(),
  useProducts: jest.fn(() => ({ data: [] })),
  usePurchase: jest.fn(() => ({ mutateAsync: jest.fn() })),
  useRestore: jest.fn(() => ({ mutateAsync: jest.fn() })),
  usePremiumUpsell: () => ({
    visible: false,
    context: null,
    show: jest.fn(),
    hide: jest.fn(),
  }),
}));

const mockUseWidgetData = jest.requireMock('@/hooks/useWidgetData').useWidgetData as jest.Mock;
const mockUseIsPro = jest.requireMock('@/hooks/usePremium').useIsPro as jest.Mock;

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
}

describe('WidgetSettingsCard', () => {
  beforeEach(() => {
    usePreferencesStore.setState({ onboardingCompleted: true });
    mockUseWidgetData.mockReturnValue({ data: null });
    mockUseIsPro.mockReturnValue({ data: false });
  });

  it('shows a locked state with an unlock button when the user is not Pro', async () => {
    await render(<WidgetSettingsCard />, { wrapper });
    expect(screen.getByText('Unlock with Pro')).toBeOnTheScreen();
    expect(screen.getByText('Home screen widget')).toBeOnTheScreen();
  });

  it('shows the cached balance preview when the user is Pro', async () => {
    mockUseIsPro.mockReturnValue({ data: true });
    mockUseWidgetData.mockReturnValue({
      data: { balance: 12345, currency: 'USD', updatedAt: 0, recent: [] },
    });
    await render(<WidgetSettingsCard />, { wrapper });
    expect(screen.getByText(/Balance \$123\.45/)).toBeOnTheScreen();
  });
});
