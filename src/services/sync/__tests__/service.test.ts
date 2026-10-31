import { setupRepos, type TestRepos } from '@/db/test-utils/helpers';
import { setOutboxWriter } from '@/db/outbox-hook';
import { createSyncService, type SyncService, type SyncServiceDeps } from '../service';
import type { PullResponse, PushRequest, PushResponse, SyncTable } from '../protocol';

class FakeServer {
  records = new Map<
    string,
    {
      table: SyncTable;
      recordId: string;
      updatedAt: number;
      deletedAt: number | null;
      ciphertext: string;
      seq: number;
    }
  >();
  seq = 0;

  push = async (req: PushRequest): Promise<PushResponse> => {
    let applied = 0;
    for (const op of req.ops) {
      const key = `${op.table}:${op.recordId}`;
      const existing = this.records.get(key);
      if (!existing || op.updatedAt > existing.updatedAt) {
        this.seq += 1;
        this.records.set(key, {
          table: op.table,
          recordId: op.recordId,
          updatedAt: op.updatedAt,
          deletedAt: op.deletedAt,
          ciphertext: op.ciphertext,
          seq: this.seq,
        });
        applied += 1;
      }
    }
    return { applied };
  };

  pull = async (userId: string, since: number, limit = 500): Promise<PullResponse> => {
    const rows = [...this.records.values()]
      .filter((row) => row.seq > since)
      .sort((a, b) => a.seq - b.seq)
      .slice(0, limit);
    const last = rows[rows.length - 1];
    return {
      records: rows.map((row) => ({
        table: row.table,
        recordId: row.recordId,
        updatedAt: row.updatedAt,
        deletedAt: row.deletedAt,
        ciphertext: row.ciphertext,
      })),
      nextCursor: last ? last.seq : since,
    };
  };

  getEntitlement = async () => ({ isPro: false, productId: null, expiresAt: null, updatedAt: 0 });
  backup = async () => undefined;
  restore = async () => {
    throw new Error('no backup');
  };
}

function makeDeps(
  repos: TestRepos,
  api: FakeServer,
  opts?: Partial<SyncServiceDeps>,
): SyncServiceDeps {
  return {
    outbox: repos.outbox,
    syncState: repos.syncState,
    syncApply: repos.syncApply,
    settings: repos.settings,
    api,
    getUserId: async () => 'user-1',
    getEnabledFlag: async () => true,
    setEnabledFlag: jest.fn(),
    getUrl: () => 'https://sync.example.com',
    encrypt: async (plaintext) => `enc:${plaintext}`,
    decrypt: async (ciphertext) =>
      ciphertext.startsWith('enc:') ? ciphertext.slice(4) : ciphertext,
    snapshot: async () => [],
    buildBackup: async () => '{}',
    importBackup: async () => 0,
    applyEntitlement: jest.fn(),
    ...opts,
  };
}

describe('sync service', () => {
  let repos: TestRepos;
  let server: FakeServer;
  let service: SyncService;

  beforeEach(async () => {
    repos = await setupRepos();
    server = new FakeServer();
    service = createSyncService(makeDeps(repos, server));
    setOutboxWriter(async (op) => {
      await repos.outbox.enqueue(op);
    });
  });

  afterEach(() => {
    setOutboxWriter(null);
  });

  it('pushes pending outbox rows and acks them', async () => {
    const wallet = await repos.wallets.create({ name: 'Cash', type: 'cash' });
    await service.syncNow();

    const pending = await repos.outbox.pendingCount();
    expect(pending).toBe(0);
    expect(server.records.has(`wallets:${wallet.id}`)).toBe(true);
  });

  it('two devices converge after a sync', async () => {
    const wallet = await repos.wallets.create({ name: 'Cash', type: 'cash' });
    const tx = await repos.transactions.create({
      walletId: wallet.id,
      amount: 1200,
      kind: 'expense',
      happenedAt: Date.now(),
    });
    await service.syncNow();

    const reposB = await setupRepos();
    const serviceB = createSyncService(makeDeps(reposB, server));
    await serviceB.syncNow();

    const walletsB = await reposB.wallets.list({ includeArchived: true });
    const txsB = await reposB.transactions.list();
    expect(walletsB.some((item) => item.id === wallet.id)).toBe(true);
    expect(txsB.some((item) => item.id === tx.id && item.amount === 1200)).toBe(true);
  });

  it('keeps offline edits queued and syncs on reconnect', async () => {
    const wallet = await repos.wallets.create({ name: 'Cash', type: 'cash' });
    const offlinePush = jest.fn().mockRejectedValue(new Error('network down'));
    const offlineService = createSyncService(makeDeps(repos, { ...server, push: offlinePush }));

    await expect(offlineService.syncNow()).rejects.toThrow('network down');
    expect(await repos.outbox.pendingCount()).toBeGreaterThan(0);

    await service.syncNow();
    expect(await repos.outbox.pendingCount()).toBe(0);
    expect(server.records.has(`wallets:${wallet.id}`)).toBe(true);
  });

  it('is idempotent: replaying the same op does not advance the server', async () => {
    const wallet = await repos.wallets.create({ name: 'Cash', type: 'cash' });
    await service.syncNow();
    const first = server.records.get(`wallets:${wallet.id}`);

    const again = await server.push({
      userId: 'user-1',
      ops: [
        {
          table: 'wallets',
          operation: 'upsert',
          recordId: wallet.id,
          updatedAt: wallet.updatedAt,
          deletedAt: null,
          ciphertext: 'enc:{}',
        },
      ],
    });
    expect(again.applied).toBe(0);
    expect(server.records.get(`wallets:${wallet.id}`)?.seq).toBe(first?.seq);
  });

  it('applies LWW on pull and skips stale remote records', async () => {
    await server.push({
      userId: 'user-1',
      ops: [
        {
          table: 'wallets',
          operation: 'upsert',
          recordId: 'w1',
          updatedAt: 100,
          deletedAt: null,
          ciphertext:
            'enc:{"id":"w1","name":"Stale","type":"cash","currency":"USD","openingBalance":0,"isArchived":false,"sortOrder":0,"updatedAt":100,"createdAt":50,"deletedAt":null}',
        },
      ],
    });
    await service.syncNow();
    expect((await repos.wallets.get('w1'))?.name).toBe('Stale');

    const newer = await repos.syncApply.applyUpsert('wallets', {
      id: 'w1',
      name: 'LocalNewer',
      type: 'cash',
      currency: 'USD',
      openingBalance: 0,
      isArchived: false,
      sortOrder: 0,
      updatedAt: 200,
      createdAt: 50,
    });
    expect(newer).toBe(true);

    const stale = await repos.syncApply.applyUpsert('wallets', {
      id: 'w1',
      name: 'RemoteOlder',
      type: 'cash',
      currency: 'USD',
      openingBalance: 0,
      isArchived: false,
      sortOrder: 0,
      updatedAt: 99,
      createdAt: 50,
    });
    expect(stale).toBe(false);
    expect((await repos.wallets.get('w1'))?.name).toBe('LocalNewer');
  });

  it('enqueues a snapshot when enabling sync', async () => {
    await repos.wallets.create({ name: 'Cash', type: 'cash' });
    const snapshot = jest
      .fn()
      .mockResolvedValue([
        { tableName: 'wallets', operation: 'upsert', recordId: 'w1', payload: '{}' },
      ]);
    const enabling = createSyncService(
      makeDeps(repos, server, { snapshot, setEnabledFlag: jest.fn() }),
    );
    await enabling.setEnabled(true);
    expect(snapshot).toHaveBeenCalled();
    expect(await repos.outbox.pendingCount()).toBeGreaterThan(0);
  });

  it('applies a server entitlement on sync and skips an empty cache', async () => {
    const serverWithEntitlement = new FakeServer();
    serverWithEntitlement.records.clear();
    (serverWithEntitlement as unknown as { getEntitlement: () => unknown }).getEntitlement =
      async () => ({
        isPro: true,
        productId: 'premium_monthly',
        expiresAt: Date.now() + 1_000_000,
        updatedAt: Date.now(),
      });
    const applyEntitlement = jest.fn();
    const serviceWithEntitlement = createSyncService(
      makeDeps(repos, serverWithEntitlement, { applyEntitlement }),
    );
    await serviceWithEntitlement.syncEntitlementFromCloud(
      serverWithEntitlement as unknown as Parameters<
        typeof serviceWithEntitlement.syncEntitlementFromCloud
      >[0],
    );
    expect(applyEntitlement).toHaveBeenCalledWith(expect.objectContaining({ isPro: true }));
  });
});
