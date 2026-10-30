import { fireEvent, render, screen } from '@testing-library/react-native';

import { SegmentedControl } from '@/components/ui/SegmentedControl';

const OPTIONS = [
  { label: 'Expense', value: 'expense' },
  { label: 'Income', value: 'income' },
] as const;

describe('SegmentedControl', () => {
  it('renders all options and marks the selected one', async () => {
    await render(<SegmentedControl options={OPTIONS} value="expense" onChange={jest.fn()} />);
    expect(screen.getByRole('tab', { name: 'Expense', selected: true })).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Income', selected: false })).toBeOnTheScreen();
  });

  it('calls onChange with the pressed value', async () => {
    const onChange = jest.fn();
    await render(<SegmentedControl options={OPTIONS} value="expense" onChange={onChange} />);
    fireEvent.press(screen.getByRole('tab', { name: 'Income' }));
    expect(onChange).toHaveBeenCalledWith('income');
  });
});
