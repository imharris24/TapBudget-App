import { setupRepos } from '../../test-utils/helpers';

describe('outbox repository', () => {
  it('enqueues and drains pending rows oldest first', async () => {
    const { outbox } = await setupRepos();
    await outbox.enqueue({ tableName: 'transactions', operation: 'upsert', recordId: 't1' });
    await outbox.enqueue({ tableName: 'transactions', operation: 'upsert', recordId: 't2' });

    expect(await outbox.pendingCount()).toBe(2);
    const pending = await outbox.drain();
    expect(pending.length).toBe(2);
    expect(pending[0]?.recordId).toBe('t1');
    expect(pending[1]?.recordId).toBe('t2');
  });

  it('acks a row and removes it from pending', async () => {
    const { outbox } = await setupRepos();
    const row = await outbox.enqueue({ tableName: 'wallets', operation: 'upsert', recordId: 'w1' });
    await outbox.ack(row.id);
    expect(await outbox.pendingCount()).toBe(0);
  });

  it('fails a row (synced_at = -1) and excludes from drain', async () => {
    const { outbox } = await setupRepos();
    const row = await outbox.enqueue({ tableName: 'wallets', operation: 'delete', recordId: 'w2' });
    await outbox.fail(row.id);
    expect(await outbox.pendingCount()).toBe(0);
    expect(await outbox.drain()).toHaveLength(0);
  });

  it('respects drain limit', async () => {
    const { outbox } = await setupRepos();
    for (let i = 0; i < 5; i += 1) {
      await outbox.enqueue({ tableName: 'transactions', operation: 'upsert', recordId: `t${i}` });
    }
    expect((await outbox.drain(2)).length).toBe(2);
  });
});
