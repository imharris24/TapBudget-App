import { fireEvent, render, screen } from '@testing-library/react-native';

import { CategoryPicker } from '@/components/feature/CategoryPicker';

const categories = [
  {
    id: 'c1',
    name: 'Food',
    icon: 'Utensils',
    color: '#00B549',
    kind: 'expense' as const,
    isDefault: true,
    sortOrder: 0,
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
  },
  {
    id: 'c2',
    name: 'Salary',
    icon: 'Banknote',
    color: '#00B549',
    kind: 'income' as const,
    isDefault: true,
    sortOrder: 100,
    createdAt: 0,
    updatedAt: 0,
    deletedAt: null,
  },
];

describe('CategoryPicker', () => {
  it('renders an All chip and each category', async () => {
    await render(
      <CategoryPicker categories={categories} value={null} onChange={() => {}} />,
    );
    expect(screen.getByText('All')).toBeOnTheScreen();
    expect(screen.getByText('Food')).toBeOnTheScreen();
    expect(screen.getByText('Salary')).toBeOnTheScreen();
  });

  it('calls onChange with the selected category id', async () => {
    const onChange = jest.fn();
    await render(<CategoryPicker categories={categories} value={null} onChange={onChange} />);
    fireEvent.press(screen.getByText('Food'));
    expect(onChange).toHaveBeenCalledWith('c1');
  });

  it('calls onChange with null when All is pressed', async () => {
    const onChange = jest.fn();
    await render(
      <CategoryPicker categories={categories} value="c1" onChange={onChange} />,
    );
    fireEvent.press(screen.getByText('All'));
    expect(onChange).toHaveBeenCalledWith(null);
  });
});
