import { SyncDo } from './do/sync-do';
import type {
  BackupRequest,
  Env,
  EntitlementRequest,
  EntitlementState,
  PullResponse,
  PushRequest,
  RestoreResponse,
  SyncOp,
} from './types';

export { SyncDo };

const JSON_HEADERS = { 'content-type': 'application/json' };

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function bearerToken(request: Request): string | null {
  const header = request.headers.get('Authorization');
  if (!header) {
    return null;
  }
  return header.replace(/^Bearer\s+/i, '').trim() || null;
}

function authorize(request: Request, env: Env, userId: string): boolean {
  const token = bearerToken(request);
  if (!token) {
    return false;
  }
  if (env.SYNC_API_TOKEN) {
    return token === env.SYNC_API_TOKEN;
  }
  return token === userId;
}

async function nextSeq(db: D1Database, userId: string): Promise<number> {
  await db.prepare('INSERT OR IGNORE INTO sync_seq (user_id, last_seq) VALUES (?, 0)').bind(userId).run();
  await db.prepare('UPDATE sync_seq SET last_seq = last_seq + 1 WHERE user_id = ?').bind(userId).run();
  const row = await db
    .prepare('SELECT last_seq FROM sync_seq WHERE user_id = ?')
    .bind(userId)
    .first<{ last_seq: number }>();
  return row?.last_seq ?? 0;
}

async function applyOp(db: D1Database, userId: string, op: SyncOp): Promise<boolean> {
  const seq = await nextSeq(db, userId);
  const result = await db
    .prepare(
      `INSERT INTO records (user_id, table_name, record_id, payload_ciphertext, updated_at, deleted_at, seq)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(user_id, table_name, record_id) DO UPDATE SET
         payload_ciphertext = excluded.payload_ciphertext,
         updated_at = excluded.updated_at,
         deleted_at = excluded.deleted_at,
         seq = excluded.seq
       WHERE excluded.updated_at > records.updated_at`,
    )
    .bind(userId, op.table, op.recordId, op.ciphertext, op.updatedAt, op.deletedAt, seq)
    .run();
  return (result.meta?.changes ?? 0) > 0;
}

async function pullRecords(
  db: D1Database,
  userId: string,
  since: number,
  limit: number,
): Promise<PullResponse> {
  const rows = await db
    .prepare(
      `SELECT table_name, record_id, updated_at, deleted_at, payload_ciphertext, seq
       FROM records WHERE user_id = ? AND seq > ? ORDER BY seq ASC LIMIT ?`,
    )
    .bind(userId, since, limit)
    .all<{
      table_name: string;
      record_id: string;
      updated_at: number;
      deleted_at: number | null;
      payload_ciphertext: string;
      seq: number;
    }>();
  const results = rows.results ?? [];
  const records = results.map((row) => ({
    table: row.table_name as PullResponse['records'][number]['table'],
    recordId: row.record_id,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
    ciphertext: row.payload_ciphertext,
  }));
  const last = results[results.length - 1];
  return { records, nextCursor: last ? last.seq : since };
}

async function handlePush(request: Request, env: Env): Promise<Response> {
  const body = (await request.json()) as PushRequest;
  if (!body.userId || !Array.isArray(body.ops)) {
    return json({ error: 'userId and ops are required' }, 400);
  }
  if (!authorize(request, env, body.userId)) {
    return json({ error: 'Unauthorized' }, 401);
  }
  const rateError = await checkRate(env, body.userId);
  if (rateError) {
    return rateError;
  }
  const userId = body.userId;
  await env.DB.prepare('INSERT OR IGNORE INTO users (id, created_at) VALUES (?, ?)')
    .bind(userId, Date.now())
    .run();
  let applied = 0;
  for (const op of body.ops) {
    if (await applyOp(env.DB, userId, op)) {
      applied += 1;
    }
  }
  return json({ applied });
}

async function checkRate(env: Env, userId: string): Promise<Response | null> {
  const stub = env.SYNC.get(env.SYNC.idFromName(userId));
  const rate = await stub.fetch(`/rate-check?userId=${encodeURIComponent(userId)}`);
  if (rate.status === 429) {
    return json({ error: 'Rate limit exceeded' }, 429);
  }
  return null;
}

async function handlePull(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const userId = url.searchParams.get('userId') ?? '';
  const since = Number(url.searchParams.get('since') ?? 0);
  const limit = Math.min(Number(url.searchParams.get('limit') ?? 500), 1000);
  if (!userId) {
    return json({ error: 'userId is required' }, 400);
  }
  if (!authorize(request, env, userId)) {
    return json({ error: 'Unauthorized' }, 401);
  }
  const rateError = await checkRate(env, userId);
  if (rateError) {
    return rateError;
  }
  const result = await pullRecords(env.DB, userId, Number.isFinite(since) ? since : 0, limit);
  return json(result);
}

async function handleGetEntitlement(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const userId = url.searchParams.get('userId') ?? '';
  if (!userId) {
    return json({ error: 'userId is required' }, 400);
  }
  if (!authorize(request, env, userId)) {
    return json({ error: 'Unauthorized' }, 401);
  }
  const rateError = await checkRate(env, userId);
  if (rateError) {
    return rateError;
  }
  const stub = env.SYNC.get(env.SYNC.idFromName(userId));
  const cached = await stub.fetch(`/entitlement?userId=${encodeURIComponent(userId)}`);
  const cachedBody = (await cached.json()) as EntitlementState;
  if (cachedBody.updatedAt > 0) {
    return json(cachedBody);
  }
  const row = await env.DB.prepare(
    'SELECT is_pro, product_id, expires_at, updated_at FROM entitlement WHERE user_id = ?',
  )
    .bind(userId)
    .first<{ is_pro: number; product_id: string | null; expires_at: number | null; updated_at: number }>();
  if (!row) {
    return json({ isPro: false, productId: null, expiresAt: null, updatedAt: 0 });
  }
  const state: EntitlementState = {
    isPro: row.is_pro === 1,
    productId: row.product_id,
    expiresAt: row.expires_at,
    updatedAt: row.updated_at,
  };
  await stub.fetch('/entitlement', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(state),
  });
  return json(state);
}

async function handleEntitlementWebhook(request: Request, env: Env): Promise<Response> {
  const body = (await request.json()) as EntitlementRequest;
  if (!body.userId) {
    return json({ error: 'userId is required' }, 400);
  }
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO entitlement (user_id, is_pro, product_id, expires_at, source, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       is_pro = excluded.is_pro,
       product_id = excluded.product_id,
       expires_at = excluded.expires_at,
       source = excluded.source,
       updated_at = excluded.updated_at`,
  )
    .bind(
      body.userId,
      body.isPro ? 1 : 0,
      body.productId ?? null,
      body.expiresAt ?? null,
      body.source ?? 'revenuecat',
      now,
    )
    .run();
  const stub = env.SYNC.get(env.SYNC.idFromName(body.userId));
  const state: EntitlementState = {
    isPro: body.isPro === true,
    productId: body.productId ?? null,
    expiresAt: body.expiresAt ?? null,
    updatedAt: now,
  };
  await stub.fetch('/entitlement', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(state),
  });
  return json({ ok: true });
}

async function handleBackup(request: Request, env: Env): Promise<Response> {
  const body = (await request.json()) as BackupRequest;
  if (!body.userId || !body.ciphertext) {
    return json({ error: 'userId and ciphertext are required' }, 400);
  }
  if (!authorize(request, env, body.userId)) {
    return json({ error: 'Unauthorized' }, 401);
  }
  const rateError = await checkRate(env, body.userId);
  if (rateError) {
    return rateError;
  }
  await env.DB.prepare(
    `INSERT INTO blobs (user_id, kind, ciphertext, updated_at) VALUES (?, 'backup', ?, ?)
     ON CONFLICT(user_id, kind) DO UPDATE SET ciphertext = excluded.ciphertext, updated_at = excluded.updated_at`,
  )
    .bind(body.userId, body.ciphertext, Date.now())
    .run();
  return json({ ok: true });
}

async function handleRestore(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const userId = url.searchParams.get('userId') ?? '';
  if (!userId) {
    return json({ error: 'userId is required' }, 400);
  }
  if (!authorize(request, env, userId)) {
    return json({ error: 'Unauthorized' }, 401);
  }
  const rateError = await checkRate(env, userId);
  if (rateError) {
    return rateError;
  }
  const row = await env.DB.prepare("SELECT ciphertext FROM blobs WHERE user_id = ? AND kind = 'backup'")
    .bind(userId)
    .first<{ ciphertext: string }>();
  if (!row) {
    return json({ error: 'No backup found' }, 404);
  }
  const response: RestoreResponse = { ciphertext: row.ciphertext };
  return json(response);
}

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, '');

  if (path === '/api/v1/webhook/revenuecat') {
    const secret = request.headers.get('x-webhook-secret');
    if (!env.WEBHOOK_SECRET || secret !== env.WEBHOOK_SECRET) {
      return json({ error: 'Unauthorized' }, 401);
    }
    return handleEntitlementWebhook(request, env);
  }

  switch (`${request.method} ${path}`) {
    case 'POST /api/v1/sync/push':
      return handlePush(request, env);
    case 'GET /api/v1/sync/pull':
      return handlePull(request, env);
    case 'GET /api/v1/entitlement':
      return handleGetEntitlement(request, env);
    case 'POST /api/v1/backup':
      return handleBackup(request, env);
    case 'GET /api/v1/restore':
      return handleRestore(request, env);
    default:
      return json({ error: 'Not found' }, 404);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return await route(request, env);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Internal error';
      return json({ error: message }, 500);
    }
  },
};
