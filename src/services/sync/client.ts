import type {
  BackupRequest,
  EntitlementState,
  PullResponse,
  PushRequest,
  PushResponse,
  RestoreResponse,
} from './protocol';

export type SyncFetch = (url: string, init: RequestInit) => Promise<Response>;

export class SyncApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'SyncApiError';
    this.status = status;
  }
}

export interface SyncApi {
  push(request: PushRequest): Promise<PushResponse>;
  pull(userId: string, since: number, limit?: number): Promise<PullResponse>;
  getEntitlement(userId: string): Promise<EntitlementState>;
  backup(request: BackupRequest): Promise<void>;
  restore(userId: string): Promise<RestoreResponse>;
}

async function fetchJson<T>(fetchImpl: SyncFetch, url: string, init: RequestInit): Promise<T> {
  const response = await fetchImpl(url, init);
  if (!response.ok) {
    let message = `Sync request failed (${response.status})`;
    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) {
        message = body.error;
      }
    } catch {
      // ignore parse errors
    }
    throw new SyncApiError(message, response.status);
  }
  return (await response.json()) as T;
}

function headers(token: string, json = false): Record<string, string> {
  const result: Record<string, string> = { Authorization: `Bearer ${token}` };
  if (json) {
    result['content-type'] = 'application/json';
  }
  return result;
}

export function createSyncApi(baseUrl: string, fetchImpl: SyncFetch = fetch): SyncApi {
  const base = baseUrl.replace(/\/$/, '');
  return {
    async push(request: PushRequest): Promise<PushResponse> {
      return fetchJson<PushResponse>(fetchImpl, `${base}/api/v1/sync/push`, {
        method: 'POST',
        headers: headers(request.userId, true),
        body: JSON.stringify(request),
      });
    },
    async pull(userId: string, since: number, limit = 500): Promise<PullResponse> {
      const query = `userId=${encodeURIComponent(userId)}&since=${encodeURIComponent(String(since))}&limit=${encodeURIComponent(String(limit))}`;
      return fetchJson<PullResponse>(fetchImpl, `${base}/api/v1/sync/pull?${query}`, {
        method: 'GET',
        headers: headers(userId),
      });
    },
    async getEntitlement(userId: string): Promise<EntitlementState> {
      const query = `userId=${encodeURIComponent(userId)}`;
      return fetchJson<EntitlementState>(fetchImpl, `${base}/api/v1/entitlement?${query}`, {
        method: 'GET',
        headers: headers(userId),
      });
    },
    async backup(request: BackupRequest): Promise<void> {
      await fetchJson<{ ok: boolean }>(fetchImpl, `${base}/api/v1/backup`, {
        method: 'POST',
        headers: headers(request.userId, true),
        body: JSON.stringify(request),
      });
    },
    async restore(userId: string): Promise<RestoreResponse> {
      const query = `userId=${encodeURIComponent(userId)}`;
      return fetchJson<RestoreResponse>(fetchImpl, `${base}/api/v1/restore?${query}`, {
        method: 'GET',
        headers: headers(userId),
      });
    },
  };
}
