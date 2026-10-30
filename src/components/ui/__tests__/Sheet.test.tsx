import { Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { Sheet } from '@/components/ui/Sheet';

describe('Sheet', () => {
  it('renders title and content when visible', async () => {
    await render(
      <Sheet visible onClose={jest.fn()} title="Quick Add">
        <Text>Sheet body</Text>
      </Sheet>,
    );
    expect(screen.getByText('Quick Add')).toBeOnTheScreen();
    expect(screen.getByText('Sheet body')).toBeOnTheScreen();
  });

  it('renders nothing when not visible', async () => {
    await render(
      <Sheet visible={false} onClose={jest.fn()} title="Quick Add">
        <Text>Sheet body</Text>
      </Sheet>,
    );
    expect(screen.queryByText('Sheet body')).toBeNull();
  });

  it('calls onClose when the scrim is pressed', async () => {
    const onClose = jest.fn();
    await render(
      <Sheet visible onClose={onClose} title="Quick Add">
        <Text>Sheet body</Text>
      </Sheet>,
    );
    fireEvent.press(screen.getByLabelText('Close sheet'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
