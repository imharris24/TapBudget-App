import { Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { Card } from '@/components/ui/Card';

describe('Card', () => {
  it('renders its children', async () => {
    await render(
      <Card>
        <Text>Hello</Text>
      </Card>,
    );
    expect(screen.getByText('Hello')).toBeOnTheScreen();
  });

  it('calls onPress when pressed if pressable', async () => {
    const onPress = jest.fn();
    await render(
      <Card onPress={onPress}>
        <Text>Hello</Text>
      </Card>,
    );
    fireEvent.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
