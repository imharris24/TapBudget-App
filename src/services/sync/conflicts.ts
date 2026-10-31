export type ConflictResolution = 'remote' | 'local' | 'equal';

export function resolveConflict(
  remoteUpdatedAt: number,
  localUpdatedAt: number | null,
): ConflictResolution {
  if (localUpdatedAt === null) {
    return 'remote';
  }
  if (remoteUpdatedAt > localUpdatedAt) {
    return 'remote';
  }
  if (remoteUpdatedAt < localUpdatedAt) {
    return 'local';
  }
  return 'equal';
}

export function shouldApplyRemote(remoteUpdatedAt: number, localUpdatedAt: number | null): boolean {
  return resolveConflict(remoteUpdatedAt, localUpdatedAt) === 'remote';
}
