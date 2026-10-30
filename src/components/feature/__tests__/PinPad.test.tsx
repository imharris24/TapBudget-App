import { fireEvent, render, screen } from '@testing-library/react-native';

import { PinPad } from '../PinPad';

describe('PinPad', () => {
  it('renders digit keys and backspace', async () => {
    await render(<PinPad value="" onChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Digit 1' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Digit 9' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Digit 0' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Delete digit' })).toBeOnTheScreen();
  });

  it('appends a digit on press', async () => {
    const onChange = jest.fn();
    await render(<PinPad value="" onChange={onChange} />);
    fireEvent.press(screen.getByRole('button', { name: 'Digit 4' }));
    expect(onChange).toHaveBeenCalledWith('4');
  });

  it('removes the last digit on backspace', async () => {
    const onChange = jest.fn();
    await render(<PinPad value="123" onChange={onChange} />);
    fireEvent.press(screen.getByRole('button', { name: 'Delete digit' }));
    expect(onChange).toHaveBeenCalledWith('12');
  });

  it('does not exceed the configured length', async () => {
    const onChange = jest.fn();
    await render(<PinPad value="123456" onChange={onChange} length={6} />);
    fireEvent.press(screen.getByRole('button', { name: 'Digit 7' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('disables input when disabled', async () => {
    const onChange = jest.fn();
    await render(<PinPad value="" onChange={onChange} disabled />);
    fireEvent.press(screen.getByRole('button', { name: 'Digit 1' }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
