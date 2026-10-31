export interface OutboxWrite {
  tableName: string;
  operation: 'upsert' | 'delete';
  recordId: string;
  payload: string;
}

export type OutboxWriter = (op: OutboxWrite) => Promise<void>;

let writer: OutboxWriter | null = null;

export function setOutboxWriter(next: OutboxWriter | null): void {
  writer = next;
}

export function getOutboxWriter(): OutboxWriter | null {
  return writer;
}

export async function enqueueSyncWrite(op: OutboxWrite): Promise<void> {
  if (writer) {
    await writer(op);
  }
}
