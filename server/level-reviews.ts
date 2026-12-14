import { emptyReview, MAX_REVIEW_BYTES, mergeReviews, parseReview, type ReviewDocument } from '../src/game/level-review';
import { MAX_BOARD_PLANS, MAX_PLAN_BYTES, parsePlanData, planKey, type PlanData } from '../src/game/level-plan-data';
import notes from '../docs/level-reviews/developer-notes.json';
import modelNotes from '../docs/level-reviews/asset-notes.json';

export interface ReviewSnapshot { document: ReviewDocument; revision: number; updatedAt: string }
interface Sql { exec<T extends Record<string, unknown>>(query: string, ...bindings: unknown[]): { toArray(): T[] } }
export interface ReviewContext { storage: { sql: Sql; transactionSync<T>(work: () => T): T } }
interface ReviewBinding { getByName(name: string): { fetch(request: Request): Promise<Response> } }
export interface ReviewEnvironment { LEVEL_REVIEWS?: ReviewBinding; LEVEL_REVIEW_TOKEN?: string }
const seeds = parseReview(JSON.stringify(notes)), assetSeeds = parseReview(JSON.stringify(modelNotes));
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

export async function readReviewBody(request: Request) {
  const reader = request.body?.getReader();
  let raw = '', size = 0; const decoder = new TextDecoder();
  if (reader) try {
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      size += value.byteLength;
      if (size > MAX_REVIEW_BYTES) { await reader.cancel(); throw new Error('Review request exceeds 2 MB.'); }
      raw += decoder.decode(value, { stream: true });
    }
  } finally { reader.releaseLock(); }
  return raw + decoder.decode();
}
/** Whether a presented key is the board's current secret, compared without an early exit. */
export async function reviewKeyMatches(token: string, secret: string) {
  if (!/^[a-f0-9]{64}$/.test(token)) return false;
  const digest = (text: string) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  const [a, b] = await Promise.all([digest(token), digest(secret)]);
  const left = new Uint8Array(a), right = new Uint8Array(b);
  let difference = 0; for (let i = 0; i < left.length; i++) difference |= left[i] ^ right[i];
  return difference === 0;
}
const authorized = (request: Request, secret: string) => reviewKeyMatches(request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1] ?? '', secret);
/** One private project. Authorization happens before touching storage or reading bodies. */
export async function handleLevelReviews(request: Request, env: ReviewEnvironment): Promise<Response> {
  const path = new URL(request.url).pathname;
  if (!['/api/level-review', '/api/level-review/verification', '/api/asset-review', '/api/asset-review/verification', '/api/level-plans', '/api/level-plans/verification'].includes(path)) return json({ error: 'Not found.' }, 404);
  if (!['GET', 'POST'].includes(request.method)) return json({ error: 'Use GET to read or POST to append.' }, 405);
  if (!env.LEVEL_REVIEWS || !env.LEVEL_REVIEW_TOKEN) return json({ error: 'Cloud review is not configured. Your browser copy is still available.' }, 503);
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return json({ error: 'Unexpected origin.' }, 403);
  if (!await authorized(request, env.LEVEL_REVIEW_TOKEN)) return json({ error: 'Private review access required. Open your collaboration link to connect.' }, 401);
  let body: string | undefined;
  if (request.method === 'POST') {
    if (!request.headers.get('Content-Type')?.startsWith('application/json')) return json({ error: 'Expected application/json.' }, 415);
    try { body = await readReviewBody(request); }
    catch { return json({ error: 'Review request exceeds 2 MB.' }, 413); }
  }
  try {
    // Strip credentials before the internal request. The verification board is isolated
    // from real discussions and only accessible with the same private credential.
    return await env.LEVEL_REVIEWS.getByName(path.startsWith('/api/asset-review') ? (path.endsWith('/verification') ? 'assets-verification-v1' : 'assets-v1') : (path.endsWith('/verification') ? 'verification-v1' : 'design-v1')).fetch(new Request(request.url, {
      method: request.method, headers: { 'Content-Type': 'application/json' }, ...(body === undefined ? {} : { body }),
    }));
  } catch { return json({ error: 'Cloud review is temporarily unavailable. Keep working locally and retry sync.' }, 503); }
}

/** SQL TEXT avoids the smaller per-value limit of the key/value API for a 2 MB board. */
export class LevelReviews {
  constructor(private ctx: ReviewContext) {
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS review_state (id INTEGER PRIMARY KEY CHECK (id = 1), document TEXT NOT NULL, revision INTEGER NOT NULL, updated_at TEXT NOT NULL)');
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS plans (key TEXT PRIMARY KEY, plan TEXT NOT NULL, updated_at TEXT NOT NULL)');
  }
  private merge(incoming: ReviewDocument, assets: boolean): ReviewSnapshot {
    return this.ctx.storage.transactionSync(() => {
      const previous = this.ctx.storage.sql.exec<{ document: string; revision: number; updated_at: string }>('SELECT document, revision, updated_at FROM review_state WHERE id = 1').toArray()[0];
      const document = mergeReviews(previous ? parseReview(previous.document) : emptyReview(assets ? 'asset' : 'level'), assets ? assetSeeds : seeds, incoming);
      const raw = JSON.stringify(document), changed = raw !== previous?.document;
      const revision = (previous?.revision ?? 0) + (changed ? 1 : 0);
      const updatedAt = changed ? new Date().toISOString() : previous.updated_at;
      if (changed) this.ctx.storage.sql.exec('INSERT INTO review_state (id, document, revision, updated_at) VALUES (1, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET document=excluded.document, revision=excluded.revision, updated_at=excluded.updated_at', raw, revision, updatedAt);
      return { document, revision, updatedAt };
    });
  }
  /** Plan drawings pushed ahead of a deploy (docs/LEVEL-PLANS.md). A push replaces the drawing of the same district and id. */
  private async plans(request: Request) {
    const sql = this.ctx.storage.sql;
    const all = () => json({ plans: sql.exec<{ plan: string; updated_at: string }>('SELECT plan, updated_at FROM plans ORDER BY key').toArray().map(row => ({ plan: JSON.parse(row.plan) as PlanData, updatedAt: row.updated_at })) });
    if (request.method === 'GET') return all();
    let body: unknown;
    try { body = JSON.parse(await readReviewBody(request)); } catch { return json({ error: 'Invalid plan request.' }, 400); }
    const data = body && typeof body === 'object' ? body as { plan?: unknown; remove?: { district?: unknown; id?: unknown } } : {};
    if (data.remove && typeof data.remove.district === 'string' && typeof data.remove.id === 'string') {
      sql.exec('DELETE FROM plans WHERE key = ?', `${data.remove.district}/${data.remove.id}`);
      return all();
    }
    let plan: PlanData;
    try { plan = parsePlanData(data.plan); } catch (error) { return json({ error: error instanceof Error ? error.message : 'Invalid plan.' }, 400); }
    const raw = JSON.stringify(plan), key = planKey(plan);
    if (raw.length > MAX_PLAN_BYTES) return json({ error: 'Plan is too large for the board.' }, 413);
    const known = sql.exec<{ key: string }>('SELECT key FROM plans').toArray().map(row => row.key);
    if (!known.includes(key) && known.length >= MAX_BOARD_PLANS) return json({ error: `The board holds at most ${MAX_BOARD_PLANS} plans. Remove one first.` }, 409);
    sql.exec('INSERT INTO plans (key, plan, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET plan=excluded.plan, updated_at=excluded.updated_at', key, raw, new Date().toISOString());
    return all();
  }
  async fetch(request: Request) {
    if (new URL(request.url).pathname.startsWith('/api/level-plans')) return request.method === 'GET' || request.method === 'POST' ? this.plans(request) : json({ error: 'Method not allowed.' }, 405);
    const assets = new URL(request.url).pathname.startsWith('/api/asset-review');
    let incoming = emptyReview(assets ? 'asset' : 'level');
    if (request.method === 'POST') {
      try { incoming = parseReview(await readReviewBody(request)); }
      catch { return json({ error: 'Invalid review document. Check the version, IDs, comments and 2 MB limit.' }, 400); }
    } else if (request.method !== 'GET') return json({ error: 'Method not allowed.' }, 405);
    if ((incoming.format === 'blockplay-asset-review') !== assets) return json({ error: 'Use the matching map or model review endpoint.' }, 400);
    try { return json(this.merge(incoming, assets)); }
    catch (error) {
      // Schema/merge errors are safe, bounded messages; unexpected storage errors escape
      // to the Worker and become a retryable 503, never a successful acknowledgement.
      if (error instanceof Error && /conflicting locations|was edited|Invalid or duplicate|too large|at most 500/.test(error.message)) return json({ error: error.message }, 409);
      throw error;
    }
  }
}
