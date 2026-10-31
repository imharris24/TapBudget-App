import type { EntitlementState, Env } from '../types';

const RATE_LIMIT_MAX = 120;
const RATE_LIMIT_WINDOW_MS = 60_000;

export class SyncDo {
  private state: DurableObjectState;
  private env: Env;
  private rateBuckets = new Map<string, { count: number; windowStart: number }>();

  constructor(state: DurableObjectState, env: Env) {
    this.state = state;
    this.env = env;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const route = url.pathname.replace(/\/$/, '');
    const userId = url.searchParams.get('userId') ?? '';

    switch (route) {
      case '/entitlement':
        if (request.method === 'GET') {
          return this.getEntitlement(userId);
        }
        if (request.method === 'POST') {
          return this.putEntitlement(userId, request);
        }
        break;
      case '/rate-check':
        return this.checkRate(userId);
      default:
        break;
    }
    return new Response('Not found', { status: 404 });
  }

  private async getEntitlement(userId: string): Promise<Response> {
    if (!userId) {
      return new Response('userId required', { status: 400 });
    }
    const cached = await this.state.storage.get<EntitlementState>(`entitlement:${userId}`);
    if (!cached) {
      return new Response(JSON.stringify({ isPro: false, productId: null, expiresAt: null, updatedAt: 0 }), {
        headers: { 'content-type': 'application/json' },
      });
    }
    return new Response(JSON.stringify(cached), { headers: { 'content-type': 'application/json' } });
  }

  private async putEntitlement(userId: string, request: Request): Promise<Response> {
    if (!userId) {
      return new Response('userId required', { status: 400 });
    }
    let body: Partial<EntitlementState>;
    try {
      body = (await request.json()) as Partial<EntitlementState>;
    } catch {
      return new Response('Invalid JSON', { status: 400 });
    }
    const record: EntitlementState = {
      isPro: body.isPro === true,
      productId: typeof body.productId === 'string' ? body.productId : null,
      expiresAt: typeof body.expiresAt === 'number' ? body.expiresAt : null,
      updatedAt: typeof body.updatedAt === 'number' ? body.updatedAt : Date.now(),
    };
    await this.state.storage.put(`entitlement:${userId}`, record);
    return new Response(JSON.stringify(record), { headers: { 'content-type': 'application/json' } });
  }

  private async checkRate(userId: string): Promise<Response> {
    if (!userId) {
      return new Response('userId required', { status: 400 });
    }
    const now = Date.now();
    const bucket = this.rateBuckets.get(userId);
    if (!bucket || now - bucket.windowStart > RATE_LIMIT_WINDOW_MS) {
      this.rateBuckets.set(userId, { count: 1, windowStart: now });
      return new Response(JSON.stringify({ allowed: true }));
    }
    bucket.count += 1;
    if (bucket.count > RATE_LIMIT_MAX) {
      return new Response(JSON.stringify({ allowed: false }), { status: 429 });
    }
    return new Response(JSON.stringify({ allowed: true }));
  }
}
