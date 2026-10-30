import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { CategoryManagerSheet } from '@/components/feature/CategoryManagerSheet';
import { categoriesRepository } from '@/db/repositories';

let queryClient: QueryClient;

function makeClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });
}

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

function renderManager() {
  return render(
    <QueryClientProvider client={queryClient}>
      <CategoryManagerSheet visible onClose={() => {}} />
    </QueryClientProvider>,
  );
}

describe('CategoryManagerSheet', () => {
  beforeEach(() => {
    queryClient = makeClient();
    jest.spyOn(categoriesRepository, 'list').mockResolvedValue(categories);
    jest.spyOn(categoriesRepository, 'create').mockResolvedValue(categories[0]!);
    jest.spyOn(categoriesRepository, 'update').mockResolvedValue(categories[0]!);
    jest.spyOn(categoriesRepository, 'softDelete').mockResolvedValue(undefined);
    jest.spyOn(categoriesRepository, 'reorder').mockResolvedValue(undefined);
  });

  afterEach(() => {
    queryClient.clear();
  });

  it('lists categories grouped by kind', async () => {
    await renderManager();
    expect(await screen.findByText('Food')).toBeOnTheScreen();
    expect(screen.getByText('Salary')).toBeOnTheScreen();
    expect(screen.getByText('Expense')).toBeOnTheScreen();
    expect(screen.getByText('Income')).toBeOnTheScreen();
  });

  it('deletes a category', async () => {
    await renderManager();
    const remove = await screen.findByLabelText('Delete Food');
    await act(async () => {
      fireEvent.press(remove);
      await waitFor(() => expect(categoriesRepository.softDelete).toHaveBeenCalledWith('c1'));
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  });

  it('reorders a category within its kind', async () => {
    const list = [
      ...categories,
      {
        id: 'c3',
        name: 'Transport',
        icon: 'Bus',
        color: '#06B6D4',
        kind: 'expense' as const,
        isDefault: true,
        sortOrder: 1,
        createdAt: 0,
        updatedAt: 0,
        deletedAt: null,
      },
    ];
    jest.spyOn(categoriesRepository, 'list').mockResolvedValue(list);
    await renderManager();
    const moveDown = await screen.findByLabelText('Move Food down');
    await act(async () => {
      fireEvent.press(moveDown);
      await waitFor(() => expect(categoriesRepository.reorder).toHaveBeenCalled());
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(categoriesRepository.reorder).toHaveBeenCalledWith(['c3', 'c1', 'c2']);
  });
});
