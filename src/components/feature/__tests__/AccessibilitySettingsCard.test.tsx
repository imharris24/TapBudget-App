import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { AccessibilitySettingsCard } from '@/components/feature/AccessibilitySettingsCard';
import { usePreferencesStore } from '@/store';

function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
  );
}

describe('AccessibilitySettingsCard', () => {
  beforeEach(() => {
    usePreferencesStore.setState({
      reduceMotionOverride: null,
      hapticsEnabled: true,
      screenshotBlocked: false,
    });
  });

  it('toggles reduce motion between system and on', async () => {
    await render(<AccessibilitySettingsCard />, { wrapper });
    const reduceMotion = screen.getByLabelText('Reduce motion');
    expect(reduceMotion.props.value).toBe(false);

    await fireEvent(reduceMotion, 'valueChange', true);
    expect(usePreferencesStore.getState().reduceMotionOverride).toBe(true);

    await fireEvent(reduceMotion, 'valueChange', false);
    expect(usePreferencesStore.getState().reduceMotionOverride).toBeNull();
  });

  it('toggles haptic feedback', async () => {
    await render(<AccessibilitySettingsCard />, { wrapper });
    const haptics = screen.getByLabelText('Haptic feedback');
    expect(haptics.props.value).toBe(true);

    await fireEvent(haptics, 'valueChange', false);
    expect(usePreferencesStore.getState().hapticsEnabled).toBe(false);
  });

  it('toggles screenshot blocking', async () => {
    await render(<AccessibilitySettingsCard />, { wrapper });
    const block = screen.getByLabelText('Block screenshots');
    expect(block.props.value).toBe(false);

    await fireEvent(block, 'valueChange', true);
    expect(usePreferencesStore.getState().screenshotBlocked).toBe(true);
  });
});
