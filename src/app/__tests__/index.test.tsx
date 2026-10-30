import { render, screen } from '@testing-library/react-native';

import HomeScreen from '@/app/index';

describe('HomeScreen', () => {
  it('renders the brand title and tagline', async () => {
    await render(<HomeScreen />);
    expect(screen.getByText('TapBudget')).toBeOnTheScreen();
    expect(screen.getByText('Money in a tap.')).toBeOnTheScreen();
  });
});
