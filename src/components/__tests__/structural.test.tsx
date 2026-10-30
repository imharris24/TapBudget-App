import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { ErrorBoundary } from '@/components/ErrorBoundary';
import { PlaceholderScreen } from '@/components/PlaceholderScreen';
import { Splash } from '@/components/Splash';
import { AppProviders } from '@/providers/AppProviders';

describe('structural components', () => {
  it('Splash renders the brand title', async () => {
    await render(<Splash />);
    expect(screen.getByText('TapBudget')).toBeOnTheScreen();
    expect(screen.getByText('Money in a tap.')).toBeOnTheScreen();
  });

  it('PlaceholderScreen renders title and caption', async () => {
    await render(<PlaceholderScreen title="Wallets" caption="Coming soon" />);
    expect(screen.getByText('Wallets')).toBeOnTheScreen();
    expect(screen.getByText('Coming soon')).toBeOnTheScreen();
  });

  it('AppProviders renders its children', async () => {
    await render(
      <AppProviders>
        <Text>provider child</Text>
      </AppProviders>,
    );
    expect(screen.getByText('provider child')).toBeOnTheScreen();
  });

  it('ErrorBoundary renders children when there is no error', async () => {
    await render(
      <ErrorBoundary>
        <Text>safe content</Text>
      </ErrorBoundary>,
    );
    expect(screen.getByText('safe content')).toBeOnTheScreen();
  });

  it('ErrorBoundary renders a fallback when a child throws', async () => {
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    await render(
      <ErrorBoundary>
        <Throwing />
      </ErrorBoundary>,
    );
    expect(screen.getByText('Something went wrong')).toBeOnTheScreen();
    expect(screen.getByText('Reload')).toBeOnTheScreen();
    errorSpy.mockRestore();
  });
});

function Throwing(): ReactNode {
  throw new Error('boom');
}
