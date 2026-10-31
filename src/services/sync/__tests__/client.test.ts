import { createSyncApi, SyncApiError } from '../client';
import type { SyncFetch } from '../client';

function okResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

function errorResponse(status: number, error: string): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('sync api client', () => {
  it('sends the bearer token and JSON body on push', async () => {
    const fetchImpl = jest.fn().mockResolvedValue(okResponse({ applied: 2 }));
    const api = createSyncApi('https://sync.example.com', fetchImpl as SyncFetch);
    await api.push({ userId: 'u1', ops: [] });

    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://sync.example.com/api/v1/sync/push');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer u1');
    expect(init.method).toBe('POST');
  });

  it('surfaces server error messages', async () => {
    const fetchImpl = jest.fn().mockResolvedValue(errorResponse(401, 'Unauthorized'));
    const api = createSyncApi('https://sync.example.com', fetchImpl as SyncFetch);
    await expect(api.pull('u1', 0)).rejects.toMatchObject({ status: 401, message: 'Unauthorized' });
  });

  it('throws a typed error for non-JSON failures', async () => {
    const fetchImpl = jest.fn().mockResolvedValue(new Response('gateway timeout', { status: 502 }));
    const api = createSyncApi('https://sync.example.com', fetchImpl as SyncFetch);
    await expect(api.restore('u1')).rejects.toBeInstanceOf(SyncApiError);
  });
});
