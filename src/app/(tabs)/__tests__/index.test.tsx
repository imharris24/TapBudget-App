import { render, screen } from '@testing-library/react-native';

import HomeScreen from '@/app/(tabs)/index';

describe('HomeScreen', () => {
  it('renders the brand title and tagline', async () => {
    await render(<HomeScreen />);
    expect(screen.getByText('TapBudget')).toBeOnTheScreen();
    expect(screen.getByText('Money in a tap.')).toBeOnTheScreen();
  });

  it('renders the quick action buttons', async () => {
    await render(<HomeScreen />);
    expect(screen.getByText('Add Expense')).toBeOnTheScreen();
    expect(screen.getByText('Add Income')).toBeOnTheScreen();
    expect(screen.getByText('Transfer')).toBeOnTheScreen();
  });
});
