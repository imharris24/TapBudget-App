import { render, screen, userEvent } from '@testing-library/react-native';

import { SecurityLock } from '../SecurityLock';

jest.mock('@/services/security/pin', () => ({
  pinService: {
    verifyPin: jest.fn(async (pin: string) =>
      pin === '1234' ? { success: true } : { success: false, reason: 'invalid' },
    ),
  },
  PIN_MIN_LENGTH: 4,
}));

jest.mock('@/services/security/biometrics', () => ({
  canUseBiometric: jest.fn(async () => false),
  authenticateBiometric: jest.fn(async () => false),
}));

async function enterPin(user: ReturnType<typeof userEvent.setup>, digits: string[]) {
  for (const d of digits) {
    await user.press(screen.getByLabelText(`Digit ${d}`));
  }
  await user.press(screen.getByRole('button', { name: 'Unlock' }));
}

describe('SecurityLock', () => {
  it('calls onUnlocked after entering the correct PIN', async () => {
    const user = userEvent.setup();
    const onUnlocked = jest.fn();
    await render(<SecurityLock onUnlocked={onUnlocked} />);
    await enterPin(user, ['1', '2', '3', '4']);
    expect(onUnlocked).toHaveBeenCalled();
  });

  it('shows an error for an incorrect PIN', async () => {
    const user = userEvent.setup();
    const onUnlocked = jest.fn();
    await render(<SecurityLock onUnlocked={onUnlocked} />);
    await enterPin(user, ['9', '9', '9', '9']);
    await screen.findByText(/Incorrect PIN/);
    expect(onUnlocked).not.toHaveBeenCalled();
  });
});
