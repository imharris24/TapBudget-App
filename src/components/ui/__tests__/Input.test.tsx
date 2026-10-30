import { fireEvent, render, screen } from '@testing-library/react-native';

import { Input } from '@/components/ui/Input';

describe('Input', () => {
  it('renders the label and accepts text', async () => {
    const onChangeText = jest.fn();
    await render(<Input label="Amount" onChangeText={onChangeText} />);
    const input = screen.getByLabelText('Amount');
    expect(input).toBeOnTheScreen();
    fireEvent.changeText(input, '42');
    expect(onChangeText).toHaveBeenCalledWith('42');
  });

  it('shows an error message and hides the helper', async () => {
    await render(<Input label="Amount" helper="Optional" error="Required" />);
    expect(screen.getByText('Required')).toBeOnTheScreen();
    expect(screen.queryByText('Optional')).toBeNull();
  });

  it('shows a helper message when there is no error', async () => {
    await render(<Input label="Amount" helper="Optional" />);
    expect(screen.getByText('Optional')).toBeOnTheScreen();
  });
});
