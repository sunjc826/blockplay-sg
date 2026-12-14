import { afterEach, describe, expect, it } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { handleLevelReviews, LevelReviews, type ReviewContext } from './level-reviews';
import { MAX_BOARD_PLANS } from '../src/game/level-plan-data';

const databases: DatabaseSync[] = [];
afterEach(() => { for (const db of databases.splice(0)) db.close(); });
function context(): ReviewContext {
  const db = new DatabaseSync(':memory:'); databases.push(db);
  return { storage: {
    sql: { exec: <T extends Record<string, unknown>>(query: string, ...bindings: unknown[]) => {
      const statement = db.prepare(query);
      if (query.startsWith('SELECT')) return { toArray: () => statement.all(...bindings as never[]) as T[] };
      statement.run(...bindings as never[]); return { toArray: () => [] as T[] };
    } },
    transactionSync: <T>(work: () => T) => { db.exec('BEGIN'); try { const result = work(); db.exec('COMMIT'); return result; } catch (error) { db.exec('ROLLBACK'); throw error; } },
  } };
}
const token = 'a'.repeat(64);
function board() {
  const objects = new Map<string, LevelReviews>();
  const env = { LEVEL_REVIEW_TOKEN: token, LEVEL_REVIEWS: { getByName: (name: string) => { if (!objects.has(name)) objects.set(name, new LevelReviews(context())); return objects.get(name)!; } } };
  return (body?: unknown, options: { key?: string; path?: string } = {}) => handleLevelReviews(new Request(`https://example.com/api/level-plans${options.path ?? ''}`, { method: body === undefined ? 'GET' : 'POST', headers: { Authorization: `Bearer ${options.key ?? token}`, 'Content-Type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }), env);
}
const plan = (id = 'test', title = 'Test') => ({ id, district: 'orchard', title, summary: 'A test plan.', drawn: '2026-12-14',
  sketch: { places: [{ id: 'a', name: 'A', at: [-50, 0], radius: 10, role: 'spawn' }, { id: 'b', name: 'B', at: [50, 0], radius: 10, role: 'objective' }], links: [{ from: 'a', to: 'b', kind: 'main' }] } });
const titles = async (response: Response) => ((await response.json()).plans as { plan: { id: string; title: string } }[]).map(p => `${p.plan.id}:${p.plan.title}`);

describe('plan drawings on the review board', () => {
  it('needs the board key to read or write', async () => {
    const call = board();
    expect((await call(undefined, { key: 'b'.repeat(64) })).status).toBe(401);
    expect((await call({ plan: plan() }, { key: 'b'.repeat(64) })).status).toBe(401);
    expect(await titles(await call())).toEqual([]);
  });
  it('stores a pushed plan, replaces it on the next push and removes it when asked', async () => {
    const call = board();
    expect(await titles(await call({ plan: plan() }))).toEqual(['test:Test']);
    expect(await titles(await call({ plan: plan('test', 'Redrawn') }))).toEqual(['test:Redrawn']);
    expect(await titles(await call({ plan: plan('second') }))).toEqual(['second:Test', 'test:Redrawn']);
    expect(await titles(await call())).toEqual(['second:Test', 'test:Redrawn']);
    expect(await titles(await call({ remove: { district: 'orchard', id: 'test' } }))).toEqual(['second:Test']);
  });
  it('keeps the verification board apart and the threads untouched', async () => {
    const call = board();
    await call({ plan: plan() }, { path: '/verification' });
    expect(await titles(await call())).toEqual([]);
    expect(await titles(await call(undefined, { path: '/verification' }))).toEqual(['test:Test']);
  });
  it('refuses what is not a plan, and a plan past the limit', async () => {
    const call = board();
    for (const body of [{}, { plan: null }, { plan: { ...plan(), district: 'atlantis' } }, { plan: { ...plan(), sketch: { places: [], links: [] } } }]) expect((await call(body)).status).toBe(400);
    for (let i = 0; i < MAX_BOARD_PLANS; i++) expect((await call({ plan: plan(`p${i}`) })).status).toBe(200);
    expect((await call({ plan: plan('one-more') })).status).toBe(409);
    expect((await call({ plan: plan('p0', 'Redrawn') })).status).toBe(200);
  });
});
