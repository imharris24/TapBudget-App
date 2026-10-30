import { act, render, screen } from '@testing-library/react-native';

import { Toast } from '@/components/ui/Toast';

describe('Toast', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders the message when visible', async () => {
    await render(<Toast visible message="Saved" />);
    expect(screen.getByText('Saved')).toBeOnTheScreen();
    expect(screen.getByRole('alert')).toBeOnTheScreen();
  });

  it('renders nothing when not visible', async () => {
    await render(<Toast visible={false} message="Saved" />);
    expect(screen.queryByText('Saved')).toBeNull();
  });

  it('auto-dismisses after the duration', async () => {
    jest.useFakeTimers();
    const onDismiss = jest.fn();
    await render(<Toast visible message="Saved" duration={3000} onDismiss={onDismiss} />);
    expect(onDismiss).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
