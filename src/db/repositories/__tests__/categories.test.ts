import { setupRepos } from '../../test-utils/helpers';
import { defaultCategories } from '@/features/categories/defaults';

describe('categories repository', () => {
  it('creates and lists categories by kind', async () => {
    const { categories } = await setupRepos();
    await categories.create({ name: 'Food', kind: 'expense', icon: 'Utensils' });
    await categories.create({ name: 'Salary', kind: 'income' });

    const expenses = await categories.list('expense');
    expect(expenses.length).toBe(1);
    expect(expenses[0]?.name).toBe('Food');

    const all = await categories.list();
    expect(all.length).toBe(2);
  });

  it('updates and reorders categories', async () => {
    const { categories } = await setupRepos();
    const a = await categories.create({ name: 'A', kind: 'expense' });
    const b = await categories.create({ name: 'B', kind: 'expense' });

    await categories.update({ id: a.id, name: 'Renamed' });
    expect((await categories.get(a.id))?.name).toBe('Renamed');

    await categories.reorder([b.id, a.id]);
    const list = await categories.list('expense');
    expect(list[0]?.id).toBe(b.id);
    expect(list[1]?.id).toBe(a.id);
  });

  it('soft deletes a category', async () => {
    const { categories } = await setupRepos();
    const cat = await categories.create({ name: 'Food', kind: 'expense' });
    await categories.softDelete(cat.id);
    expect(await categories.get(cat.id)).toBeNull();
    expect(await categories.list()).toHaveLength(0);
  });

  it('seeds default categories idempotently', async () => {
    const { categories } = await setupRepos();
    const seeds = defaultCategories('en');
    const first = await categories.seedDefaults(seeds);
    const second = await categories.seedDefaults(seeds);
    expect(first).toBe(seeds.length);
    expect(second).toBe(0);

    const all = await categories.list();
    expect(all.length).toBe(seeds.length);
    const defaultExpense = all.filter((c) => c.kind === 'expense' && c.isDefault);
    expect(defaultExpense.length).toBeGreaterThan(0);
  });
});
