import { render, screen } from '@testing-library/react-native';

import DesignSystemScreen from '@/app/dev/design-system';
import { ThemeProvider } from '@/theme';

describe('DesignSystemScreen', () => {
  it('renders the design-system catalog', async () => {
    await render(
      <ThemeProvider>
        <DesignSystemScreen />
      </ThemeProvider>,
    );
    expect(screen.getByText('Design System')).toBeOnTheScreen();
    expect(screen.getByText('Buttons')).toBeOnTheScreen();
  });
});
