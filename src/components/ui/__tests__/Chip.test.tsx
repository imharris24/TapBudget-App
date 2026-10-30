import { fireEvent, render, screen } from '@testing-library/react-native';

import { Chip } from '@/components/ui/Chip';

describe('Chip', () => {
  it('renders its label and toggles selection', async () => {
    const onPress = jest.fn();
    await render(<Chip label="Food" selected onPress={onPress} />);
    const chip = screen.getByRole('button', { name: 'Food', selected: true });
    expect(chip).toBeOnTheScreen();
    fireEvent.press(chip);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is disabled when disabled is set', async () => {
    await render(<Chip label="Food" disabled />);
    expect(screen.getByRole('button', { name: 'Food' })).toBeDisabled();
  });
});
