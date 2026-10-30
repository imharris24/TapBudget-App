import { render, screen } from '@testing-library/react-native';

import { EmptyState } from '@/components/feature/EmptyState';

describe('EmptyState', () => {
  it('renders title and caption', async () => {
    await render(
      <EmptyState icon="Receipt" title="No transactions" caption="Add one to get started" />,
    );
    expect(screen.getByText('No transactions')).toBeOnTheScreen();
    expect(screen.getByText('Add one to get started')).toBeOnTheScreen();
  });
});
