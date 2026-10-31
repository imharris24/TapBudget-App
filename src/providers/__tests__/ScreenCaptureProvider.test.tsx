import {
  allowScreenCaptureAsync,
  preventScreenCaptureAsync,
} from 'expo-screen-capture';
import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ScreenCaptureProvider } from '@/providers/ScreenCaptureProvider';
import { usePreferencesStore } from '@/store';

jest.mock('expo-screen-capture');

async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe('ScreenCaptureProvider', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    usePreferencesStore.setState({ screenshotBlocked: false });
  });

  it('prevents screen capture when the setting is enabled', async () => {
    await render(
      <ScreenCaptureProvider>
        <Text>child</Text>
      </ScreenCaptureProvider>,
    );
    expect(preventScreenCaptureAsync).not.toHaveBeenCalled();

    await act(async () => {
      usePreferencesStore.setState({ screenshotBlocked: true });
    });
    await flush();

    expect(preventScreenCaptureAsync).toHaveBeenCalled();
    expect(screen.getByText('child')).toBeOnTheScreen();
  });

  it('re-allows screen capture when the setting is disabled', async () => {
    await render(
      <ScreenCaptureProvider>
        <Text>child</Text>
      </ScreenCaptureProvider>,
    );
    await act(async () => {
      usePreferencesStore.setState({ screenshotBlocked: true });
    });
    await flush();
    expect(preventScreenCaptureAsync).toHaveBeenCalled();

    await act(async () => {
      usePreferencesStore.setState({ screenshotBlocked: false });
    });
    await flush();

    expect(allowScreenCaptureAsync).toHaveBeenCalled();
  });
});
