import { fireEvent, render, screen } from '@testing-library/react-native';

import { Switch } from '@/components/ui/Switch';

describe('Switch', () => {
  it('renders with an accessibility label and reflects value', async () => {
    await render(<Switch label="Enable" value={true} />);
    expect(screen.getByRole('switch', { name: 'Enable' })).toBeChecked();
  });

  it('fires onValueChange when toggled', async () => {
    const onValueChange = jest.fn();
    await render(<Switch label="Enable" value={false} onValueChange={onValueChange} />);
    fireEvent(screen.getByRole('switch', { name: 'Enable' }), 'valueChange', true);
    expect(onValueChange).toHaveBeenCalledWith(true);
  });
});
