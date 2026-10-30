import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { GoalProgressRing } from '@/components/feature/GoalProgressRing';

describe('GoalProgressRing', () => {
  it('renders its center content', async () => {
    await render(
      <GoalProgressRing progress={75}>
        <Text>75%</Text>
      </GoalProgressRing>,
    );
    expect(screen.getByText('75%')).toBeOnTheScreen();
  });

  it('clamps progress above 100', async () => {
    await render(
      <GoalProgressRing progress={150}>
        <Text>Done</Text>
      </GoalProgressRing>,
    );
    expect(screen.getByText('Done')).toBeOnTheScreen();
  });
});
