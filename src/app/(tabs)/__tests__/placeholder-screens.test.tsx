import { render, screen } from '@testing-library/react-native';
import type { ComponentType } from 'react';

import BudgetsScreen from '@/app/(tabs)/budgets';
import GoalsScreen from '@/app/(tabs)/goals';
import SettingsScreen from '@/app/(tabs)/settings';
import StatsScreen from '@/app/(tabs)/stats';
import WalletsScreen from '@/app/(tabs)/wallets';

const SCREENS: readonly [string, ComponentType][] = [
  ['Stats', StatsScreen],
  ['Wallets', WalletsScreen],
  ['Budgets', BudgetsScreen],
  ['Goals', GoalsScreen],
  ['Settings', SettingsScreen],
];

describe('tab placeholder screens', () => {
  it.each(SCREENS)('renders the %s placeholder', async (title, Screen) => {
    await render(<Screen />);
    expect(screen.getByText(title)).toBeOnTheScreen();
  });
});
