import { enqueueSyncWrite } from './outbox-hook';

export async function syncUpsert(
  tableName: string,
  record: Record<string, unknown>,
): Promise<void> {
  if (typeof record.id !== 'string') {
    return;
  }
  try {
    await enqueueSyncWrite({
      tableName,
      operation: 'upsert',
      recordId: record.id,
      payload: JSON.stringify(record),
    });
  } catch (error) {
    console.warn('[sync] failed to enqueue upsert', error);
  }
}

export async function syncDelete(
  tableName: string,
  id: string,
  deletedAt: number,
  updatedAt: number,
): Promise<void> {
  try {
    await enqueueSyncWrite({
      tableName,
      operation: 'delete',
      recordId: id,
      payload: JSON.stringify({ id, deletedAt, updatedAt }),
    });
  } catch (error) {
    console.warn('[sync] failed to enqueue delete', error);
  }
}
