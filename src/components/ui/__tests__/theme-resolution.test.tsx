import { render, screen } from '@testing-library/react-native';

import { Button } from '@/components/ui/Button';
import { usePreferencesStore } from '@/store/preferences';
import { ThemeProvider } from '@/theme';

describe('theme token resolution (light/dark)', () => {
  beforeEach(() => {
    usePreferencesStore.getState().setThemeMode('system');
  });

  it('resolves the light brand color', async () => {
    usePreferencesStore.getState().setThemeMode('light');
    await render(
      <ThemeProvider>
        <Button>Save</Button>
      </ThemeProvider>,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toHaveStyle({
      backgroundColor: '#00B549',
    });
  });

  it('resolves the dark brand color', async () => {
    usePreferencesStore.getState().setThemeMode('dark');
    await render(
      <ThemeProvider>
        <Button>Save</Button>
      </ThemeProvider>,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toHaveStyle({
      backgroundColor: '#25D366',
    });
  });
});
