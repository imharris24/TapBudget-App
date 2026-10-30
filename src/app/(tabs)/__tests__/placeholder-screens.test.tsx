import { render, screen } from '@testing-library/react-native';
import type { ComponentType } from 'react';

import SettingsScreen from '@/app/(tabs)/settings';

const SCREENS: readonly [string, ComponentType][] = [['Settings', SettingsScreen]];

describe('tab placeholder screens', () => {
  it.each(SCREENS)('renders the %s placeholder', async (title, Screen) => {
    await render(<Screen />);
    expect(screen.getByText(title)).toBeOnTheScreen();
  });
});
