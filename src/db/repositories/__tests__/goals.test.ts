import { setupRepos } from '../../test-utils/helpers';

describe('goals repository', () => {
  it('creates and lists goals', async () => {
    const { goals } = await setupRepos();
    const goal = await goals.create({ name: 'Emergency', targetAmount: 100000 });
    expect(goal.savedAmount).toBe(0);
    expect((await goals.list()).length).toBe(1);
  });

  it('contributes and withdraws', async () => {
    const { goals } = await setupRepos();
    const goal = await goals.create({ name: 'Phone', targetAmount: 50000 });
    const afterContribute = await goals.contribute(goal.id, 20000);
    expect(afterContribute.savedAmount).toBe(20000);

    const afterWithdraw = await goals.withdraw(goal.id, 5000);
    expect(afterWithdraw.savedAmount).toBe(15000);

    const clamped = await goals.withdraw(goal.id, 999999);
    expect(clamped.savedAmount).toBe(0);
  });

  it('computes progress and marks achieved', async () => {
    const { goals } = await setupRepos();
    const goal = await goals.create({ name: 'Phone', targetAmount: 10000 });
    await goals.contribute(goal.id, 10000);

    const progress = await goals.progress(goal.id);
    expect(progress?.percent).toBe(100);
    expect(progress?.isAchieved).toBe(true);
    expect(progress?.remaining).toBe(0);

    const goal2 = await goals.create({ name: 'Car', targetAmount: 20000 });
    await goals.contribute(goal2.id, 5000);
    const p2 = await goals.progress(goal2.id);
    expect(p2?.percent).toBe(25);
    expect(p2?.isAchieved).toBe(false);
  });

  it('soft deletes a goal', async () => {
    const { goals } = await setupRepos();
    const goal = await goals.create({ name: 'G', targetAmount: 1000 });
    await goals.softDelete(goal.id);
    expect(await goals.get(goal.id)).toBeNull();
  });
});
