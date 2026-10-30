import { fireEvent, render, screen } from '@testing-library/react-native';

import SettingsScreen from '@/app/(tabs)/settings';

describe('Settings screen', () => {
  it('renders the recurring transactions entry', async () => {
    await render(<SettingsScreen />);
    expect(screen.getByText('Settings')).toBeOnTheScreen();
    expect(screen.getByText('Recurring transactions')).toBeOnTheScreen();
  });

  it('navigates to the recurring screen when pressed', async () => {
    const { router } = jest.requireMock('expo-router');
    await render(<SettingsScreen />);
    fireEvent.press(screen.getByTestId('open-recurring'));
    expect(router.push).toHaveBeenCalledWith('/recurring');
  });
});
