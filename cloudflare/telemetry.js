/**
 * Anonymous usage counts: which modes, districts and weapons get played, and
 * how long a visit lasts. One SQLite Durable Object holds daily totals.
 *
 * Nothing here identifies a person. A report carries a random id made for one
 * page load (never stored in the browser), so a visit's reports add up to one
 * duration; no IP address, user agent or cookie is recorded. The country of a
 * visit is kept as a daily count only.
 */
import { caller, matches } from '../server/ai-admin.ts';
import { readRoomBody, roomOriginAllowed } from '../server/public-rooms.js';

const NAME = /^[a-z0-9][a-z0-9-]{0,39}$/, VISIT = /^[a-f0-9-]{16,36}$/;
const MAX_REPORT_SECONDS = 6 * 3600, MAX_VISIT_SECONDS = 24 * 3600, MAX_NAMES_PER_DAY = 200, KEEP_VISIT_DAYS = 180;
/** Days are Singapore's: the game's players mostly are. */
export const dayOf = now => new Date(now + 8 * 3600e3).toISOString().slice(0, 10);
const seconds = value => typeof value === 'number' && Number.isFinite(value) ? Math.min(MAX_REPORT_SECONDS, Math.max(0, Math.round(value))) : 0;

/** A browser's report with everything unexpected dropped, or null if it is not a report. */
export function sanitize(body) {
  if (!body || typeof body !== 'object' || typeof body.id !== 'string' || !VISIT.test(body.id)) return null;
  const plays = (Array.isArray(body.plays) ? body.plays.slice(0, 6) : []).flatMap(play => {
    if (!play || typeof play !== 'object' || !NAME.test(play.mode) || !NAME.test(play.map)) return [];
    const weapons = Object.entries(play.weapons && typeof play.weapons === 'object' ? play.weapons : {}).slice(0, 24).flatMap(([id, used]) =>
      NAME.test(id) && Array.isArray(used) ? [{ id, seconds: seconds(used[0]), first: used[1] === 1 }] : []);
    return [{ mode: play.mode, map: play.map, online: play.online === true, start: play.start === true, seconds: seconds(play.seconds), weapons }];
  });
  return { id: body.id, page: seconds(body.page), plays };
}

/** The named bots (src/game/bot-talent.ts). A report about anybody else is dropped. */
export const NAMED_BOTS = ['Sotong', 'Blur', 'Kancil', 'Helang', 'Harimau', 'Buaya', 'Garuda', 'Naga', 'Rajawali', 'Singa', 'Badang', 'Mahaguru'];
const MAX_MATCH_KILLS = 200;
/**
 * One finished match as a browser reports it: each named bot in it, its score, whether its side won, and the players
 * it killed and was killed by. Null if it is not such a report. A match is one match and one win at most, whatever
 * the report says.
 */
export function sanitizeBots(body) {
  if (!body || typeof body !== 'object' || !body.bots || typeof body.bots !== 'object') return null;
  const n = value => typeof value === 'number' && Number.isFinite(value) ? Math.min(MAX_MATCH_KILLS, Math.max(0, Math.floor(value))) : 0;
  const bots = {};
  for (const name of NAMED_BOTS) {
    const b = body.bots[name];
    if (!b || typeof b !== 'object') continue;
    const kills = n(b.kills), deaths = n(b.deaths);
    // It cannot have killed more players than it killed, or been killed by players more often than it died.
    bots[name] = { matches: 1, wins: b.wins ? 1 : 0, kills, deaths, slew: Math.min(kills, n(b.slew)), fell: Math.min(deaths, n(b.fell)) };
  }
  return Object.keys(bots).length ? bots : null;
}

const BUCKETS = [['under 1 min', 60], ['1–5 min', 300], ['5–15 min', 900], ['15–60 min', 3600], ['over 1 hour', Infinity]];

export class Telemetry {
  constructor(ctx) {
    this.storage = ctx.storage;
    const sql = this.storage.sql;
    sql.exec('CREATE TABLE IF NOT EXISTS counts (day TEXT NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, seconds INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, kind, name))');
    sql.exec('CREATE TABLE IF NOT EXISTS visits (id TEXT PRIMARY KEY, day TEXT NOT NULL, seconds INTEGER NOT NULL DEFAULT 0)');
    sql.exec('CREATE INDEX IF NOT EXISTS visit_day ON visits(day)');
    sql.exec('CREATE TABLE IF NOT EXISTS bots (name TEXT PRIMARY KEY, matches INTEGER NOT NULL DEFAULT 0, wins INTEGER NOT NULL DEFAULT 0, kills INTEGER NOT NULL DEFAULT 0, deaths INTEGER NOT NULL DEFAULT 0, slew INTEGER NOT NULL DEFAULT 0, fell INTEGER NOT NULL DEFAULT 0)');
  }
  rows(query, ...params) { return this.storage.sql.exec(query, ...params).toArray(); }
  add(day, kind, name, n, secs) {
    // A cap on distinct names keeps a hostile client from filling the table with invented ones.
    if (!this.rows('SELECT 1 FROM counts WHERE day=? AND kind=? AND name=?', day, kind, name).length
      && this.rows('SELECT COUNT(*) AS c FROM counts WHERE day=? AND kind=?', day, kind)[0].c >= MAX_NAMES_PER_DAY) return;
    this.rows('INSERT INTO counts VALUES(?,?,?,?,?) ON CONFLICT(day, kind, name) DO UPDATE SET n=n+excluded.n, seconds=seconds+excluded.seconds', day, kind, name, n, secs);
  }
  record(report, country, now) {
    const day = dayOf(now);
    this.storage.transactionSync(() => {
      const visit = this.rows('SELECT seconds FROM visits WHERE id=?', report.id)[0];
      if (!visit) {
        this.rows('DELETE FROM visits WHERE day<?', dayOf(now - KEEP_VISIT_DAYS * 86400e3));
        this.rows('INSERT INTO visits VALUES(?,?,?)', report.id, day, Math.min(MAX_VISIT_SECONDS, report.page));
        this.add(day, 'country', NAME.test(country) ? country : 'unknown', 1, 0);
      } else this.rows('UPDATE visits SET seconds=? WHERE id=?', Math.min(MAX_VISIT_SECONDS, visit.seconds + report.page), report.id);
      for (const play of report.plays) {
        const n = play.start ? 1 : 0;
        this.add(day, 'mode', play.mode, n, play.seconds);
        this.add(day, 'map', play.map, n, play.seconds);
        this.add(day, 'play', play.online ? 'online' : 'solo', n, play.seconds);
        for (const weapon of play.weapons) this.add(day, 'weapon', weapon.id, weapon.first ? 1 : 0, weapon.seconds);
      }
    });
  }
  summary(days, now) {
    const since = dayOf(now - (days - 1) * 86400e3);
    const of = kind => this.rows('SELECT name, SUM(n) AS n, SUM(seconds) AS seconds FROM counts WHERE day>=? AND kind=? GROUP BY name ORDER BY seconds DESC, n DESC', since, kind);
    const visits = this.rows('SELECT seconds FROM visits WHERE day>=? ORDER BY seconds', since).map(row => row.seconds);
    const total = visits.reduce((sum, value) => sum + value, 0);
    return {
      days, since, until: dayOf(now),
      visits: {
        count: visits.length, seconds: total, mean: visits.length ? Math.round(total / visits.length) : 0, median: visits.length ? visits[Math.floor((visits.length - 1) / 2)] : 0,
        lengths: BUCKETS.map(([name, limit], index) => ({ name, n: visits.filter(value => value < limit && value >= (BUCKETS[index - 1]?.[1] ?? 0)).length })),
        byDay: this.rows('SELECT day, COUNT(*) AS n, SUM(seconds) AS seconds FROM visits WHERE day>=? GROUP BY day ORDER BY day', since),
      },
      modes: of('mode'), maps: of('map'), weapons: of('weapon'), plays: of('play'), countries: of('country'),
    };
  }
  /** One finished match added to each named bot's career. */
  recordBots(bots) {
    this.storage.transactionSync(() => {
      for (const [name, b] of Object.entries(bots)) this.rows('INSERT INTO bots VALUES(?,?,?,?,?,?,?) ON CONFLICT(name) DO UPDATE SET matches=matches+excluded.matches, wins=wins+excluded.wins, kills=kills+excluded.kills, deaths=deaths+excluded.deaths, slew=slew+excluded.slew, fell=fell+excluded.fell',
        name, b.matches, b.wins, b.kills, b.deaths, b.slew, b.fell);
    });
  }
  botCareers() { return Object.fromEntries(this.rows('SELECT * FROM bots').map(({ name, ...career }) => [name, career])); }
  async fetch(request) {
    const url = new URL(request.url), now = Date.now();
    if (url.pathname === '/bots') {
      if (request.method !== 'POST') return Response.json({ bots: this.botCareers() });
      const bots = sanitizeBots(await request.json().catch(() => null));
      if (!bots) return Response.json({ error: 'Invalid report.' }, { status: 400 });
      this.recordBots(bots);
      return new Response(null, { status: 204 });
    }
    if (request.method === 'POST') {
      const report = sanitize(await request.json().catch(() => null));
      if (!report) return Response.json({ error: 'Invalid report.' }, { status: 400 });
      this.record(report, url.searchParams.get('country') ?? '', now);
      return new Response(null, { status: 204 });
    }
    return Response.json(this.summary(Math.min(365, Math.max(1, Math.floor(Number(url.searchParams.get('days')) || 30))), now));
  }
}

const escape = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const clock = total => total >= 3600 ? `${(total / 3600).toFixed(1)} h` : total >= 60 ? `${Math.round(total / 60)} min` : `${total} s`;
/** The summary as a page to read, for the owner opening the address in a browser. */
export function summaryPage(summary) {
  const table = (title, rows, count) => `<h2>${title}</h2>${rows.length ? `<table><tr><th>Name</th><th>${count}</th><th>Time</th></tr>${rows.map(row =>
    `<tr><td>${escape(row.name ?? row.day)}</td><td>${row.n}</td><td>${row.seconds === undefined ? '' : clock(row.seconds)}</td></tr>`).join('')}</table>` : '<p>Nothing recorded yet.</p>'}`;
  const { visits } = summary;
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>blockplaySG usage</title>
<style>body{font:15px/1.5 system-ui,sans-serif;max-width:46rem;margin:2rem auto;padding:0 1rem;color:#1b1f24;background:#fafaf7}h1{font-size:1.4rem}h2{font-size:1.05rem;margin-top:2rem}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:.25rem .6rem;border-bottom:1px solid #ddd}td:nth-child(n+2),th:nth-child(n+2){text-align:right;font-variant-numeric:tabular-nums}a{color:inherit}@media(prefers-color-scheme:dark){body{background:#15181c;color:#e8e8e3}th,td{border-color:#333}}</style>
<h1>blockplaySG usage, ${escape(summary.since)} to ${escape(summary.until)}</h1>
<p>${[7, 30, 90, 365].map(days => `<a href="?days=${days}">${days} days</a>`).join(' · ')} · <a href="?days=${summary.days}&amp;format=json">JSON</a></p>
<p><strong>${visits.count}</strong> visits, <strong>${clock(visits.seconds)}</strong> on the page in all. A visit lasts <strong>${clock(visits.median)}</strong> at the median and ${clock(visits.mean)} on average.</p>
${table('Visit length', visits.lengths, 'Visits')}${table('Modes', summary.modes, 'Games')}${table('Districts', summary.maps, 'Games')}${table('Weapons, by time in hand', summary.weapons, 'Games')}${table('Solo and online', summary.plays, 'Games')}${table('Countries', summary.countries, 'Visits')}${table('Visits by day (Singapore time)', visits.byDay, 'Visits')}`;
}

const json = (data, status) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
/** `POST /api/telemetry` takes a browser's report; `GET` shows the totals to a signed-in admin. */
export async function handleTelemetry(request, env) {
  if (!env.TELEMETRY) return json({ error: 'Telemetry is unavailable.' }, 503);
  const store = env.TELEMETRY.getByName('global');
  if (request.method === 'POST') {
    if (!roomOriginAllowed(request)) return json({ error: 'Unexpected origin.' }, 403);
    let body;
    try { body = await readRoomBody(request); } catch { return json({ error: 'Report too large.' }, 413); }
    const country = (request.headers.get('CF-IPCountry') ?? '').toLowerCase();
    return store.fetch(`https://telemetry/?country=${encodeURIComponent(country)}`, { method: 'POST', body });
  }
  if (request.method !== 'GET') return json({ error: 'GET or POST required.' }, 405);
  const secret = env.AI_ADMIN_TOKEN || env.AI_ADMIN_KEY, bearer = /^Bearer (.+)$/.exec(request.headers.get('Authorization') ?? '')?.[1];
  const admin = !!secret && (caller({ headers: { cookie: request.headers.get('Cookie') ?? '' } }, true, secret).admin || !!bearer && matches(bearer, secret));
  if (!admin) return json({ error: secret ? 'Sign in as the admin first (Settings, commentary), or send the admin token as a Bearer token.' : 'Set the AI_ADMIN_TOKEN secret to read usage.' }, 401);
  const url = new URL(request.url);
  const summary = await (await store.fetch(`https://telemetry/?days=${encodeURIComponent(url.searchParams.get('days') ?? '')}`)).json();
  if (url.searchParams.get('format') === 'json' || !request.headers.get('Accept')?.includes('text/html')) return json(summary, 200);
  return new Response(summaryPage(summary), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

/** `POST /api/bots` adds a finished match to the named bots' careers; `GET` reads them, for anybody: the roster screen shows them. */
export async function handleBots(request, env) {
  if (!env.TELEMETRY) return json({ error: 'Bot records are unavailable.' }, 503);
  const store = env.TELEMETRY.getByName('global');
  if (request.method === 'POST') {
    if (!roomOriginAllowed(request)) return json({ error: 'Unexpected origin.' }, 403);
    let body;
    try { body = await readRoomBody(request); } catch { return json({ error: 'Report too large.' }, 413); }
    return store.fetch('https://telemetry/bots', { method: 'POST', body });
  }
  if (request.method !== 'GET') return json({ error: 'GET or POST required.' }, 405);
  const careers = await (await store.fetch('https://telemetry/bots')).json();
  return Response.json(careers, { headers: { 'Cache-Control': 'public, max-age=60' } });
}
