import { afterEach, beforeEach, expect, it } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { adminCookie } from '../server/ai-admin.ts';
import { handleBots, handleTelemetry, NAMED_BOTS, sanitize, sanitizeBots, summaryPage, Telemetry } from './telemetry.js';
import { BOT_TALENTS } from '../src/game/bot-talent.ts';

let db, env;
beforeEach(() => {
  db = new DatabaseSync(':memory:');
  const ctx = { storage: { sql: { exec(query, ...params) {
    const rows = db.prepare(query).all(...params);
    return { toArray: () => rows };
  } }, transactionSync(fn) {
    db.exec('BEGIN'); try { const result = fn(); db.exec('COMMIT'); return result; } catch (e) { db.exec('ROLLBACK'); throw e; }
  } } };
  const store = new Telemetry(ctx);
  env = { AI_ADMIN_TOKEN: 'secret', TELEMETRY: { getByName: () => ({ fetch: (url, init) => store.fetch(new Request(url, init)) }) } };
});
afterEach(() => db.close());

const origin = 'https://game.test', id = '0123456789abcdef0123456789abcdef';
const post = (body, headers = {}) => handleTelemetry(new Request(`${origin}/api/telemetry`, { method: 'POST', headers: { Origin: origin, 'CF-IPCountry': 'SG', ...headers }, body: JSON.stringify(body) }), env);
const read = async (query = '') => (await handleTelemetry(new Request(`${origin}/api/telemetry${query}`, { headers: { Authorization: 'Bearer secret' } }), env)).json();

it('adds a visit\'s reports into one visit and totals its games', async () => {
  const play = { mode: 'tdm', map: 'bishan', online: false, start: true, seconds: 100, weapons: { 'sar21-inspired': [80, 1], 'p30-inspired': [20, 1] } };
  expect((await post({ id, page: 120, plays: [play] })).status).toBe(204);
  await post({ id, page: 60, plays: [{ ...play, start: false, seconds: 50, weapons: { 'sar21-inspired': [50, 0] } }] });
  await post({ id: id.replace('0', 'f'), page: 30, plays: [] }, { 'CF-IPCountry': 'MY' });
  const summary = await read();
  expect(summary.visits).toMatchObject({ count: 2, seconds: 210, median: 30, mean: 105 });
  expect(summary.visits.lengths.map(bucket => bucket.n)).toEqual([1, 1, 0, 0, 0]);
  expect(summary.modes).toEqual([{ name: 'tdm', n: 1, seconds: 150 }]);
  expect(summary.maps).toEqual([{ name: 'bishan', n: 1, seconds: 150 }]);
  expect(summary.plays).toEqual([{ name: 'solo', n: 1, seconds: 150 }]);
  expect(summary.weapons).toEqual([{ name: 'sar21-inspired', n: 1, seconds: 130 }, { name: 'p30-inspired', n: 1, seconds: 20 }]);
  expect(summary.countries.map(row => [row.name, row.n])).toEqual(expect.arrayContaining([['sg', 1], ['my', 1]]));
  expect(summaryPage(summary)).toContain('<td>sar21-inspired</td><td>1</td><td>2 min</td>');
});

it('drops what is not a report', async () => {
  expect(sanitize({ id: 'not an id' })).toBeNull();
  expect(sanitize({ id, page: -5, plays: [{ mode: '<script>', map: 'bishan' }, { mode: 'ffa', map: 'bishan', seconds: 1e9, weapons: { 'Bad Name': [1, 1] } }] }))
    .toEqual({ id, page: 0, plays: [{ mode: 'ffa', map: 'bishan', online: false, start: false, seconds: 21600, weapons: [] }] });
  expect((await post({ nonsense: true })).status).toBe(400);
  expect((await post({ id, page: 1 }, { Origin: 'https://elsewhere.test' })).status).toBe(403);
  expect((await handleTelemetry(new Request(`${origin}/api/telemetry`, { method: 'POST', headers: { Origin: origin }, body: 'x'.repeat(5000) }), env)).status).toBe(413);
});

it('caps the names one day can hold', async () => {
  for (let batch = 0; batch < 40; batch++) await post({ id, page: 0, plays: Array.from({ length: 6 }, (_, index) => ({ mode: `invented-${batch}-${index}`, map: 'bishan', start: true, seconds: 1 })) });
  expect((await read()).modes).toHaveLength(200);
});

it('shows the totals only to the admin', async () => {
  const get = headers => handleTelemetry(new Request(`${origin}/api/telemetry`, { headers }), env);
  expect((await get({})).status).toBe(401);
  expect((await get({ Authorization: 'Bearer wrong' })).status).toBe(401);
  const page = await get({ Cookie: adminCookie('secret', false).split(';')[0], Accept: 'text/html' });
  expect(page.status).toBe(200); expect(await page.text()).toContain('blockplaySG usage');
  expect((await handleTelemetry(new Request(`${origin}/api/telemetry`), { ...env, AI_ADMIN_TOKEN: undefined })).status).toBe(401);
});

it('adds finished matches into the named bots\' careers, for anybody to read', async () => {
  const send = (body, headers = {}) => handleBots(new Request(`${origin}/api/bots`, { method: 'POST', headers: { Origin: origin, ...headers }, body: JSON.stringify(body) }), env);
  const match = { bots: { Kancil: { matches: 5, wins: 1, kills: 7, deaths: 3, slew: 2, fell: 1 }, Sotong: { wins: 0, kills: 1, deaths: 9, slew: 4, fell: 1e9 }, Hacker: { kills: 99 } } };
  expect((await send(match)).status).toBe(204); expect((await send(match)).status).toBe(204);
  const read = await handleBots(new Request(`${origin}/api/bots`), env);
  expect(read.status).toBe(200); expect(read.headers.get('Cache-Control')).toContain('max-age');
  // One report is one match; players killed cannot pass kills, nor deaths to players pass deaths.
  expect(await read.json()).toEqual({ bots: {
    Kancil: { matches: 2, wins: 2, kills: 14, deaths: 6, slew: 4, fell: 2 },
    Sotong: { matches: 2, wins: 0, kills: 2, deaths: 18, slew: 2, fell: 18 },
  } });
  expect((await send({ bots: { Hacker: { kills: 1 } } })).status).toBe(400);
  expect((await send(match, { Origin: 'https://elsewhere.test' })).status).toBe(403);
  expect(sanitizeBots(null)).toBeNull();
});

it('knows the same named bots the game does', () => {
  expect([...NAMED_BOTS].sort()).toEqual(BOT_TALENTS.flatMap(talent => talent.names).sort());
});
