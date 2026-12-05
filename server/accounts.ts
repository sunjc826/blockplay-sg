/**
 * Player accounts: a name, a password, and a copy of the browser's save so it
 * can be carried to another device. One SQLite Durable Object holds them all.
 *
 * There is no email, so there is no password reset. The game never needs an
 * account: signed out, everything stays in the browser's local storage.
 *
 * An account can also hold level-review access (docs/LEVEL-REVIEW.md). Only a
 * hash of the review key is kept; the Worker hands the key to the account's
 * browsers while that hash still matches the configured secret, so rotating the
 * secret withdraws it exactly as it withdraws an old private link.
 */
import { accountName, MAX_SAVE_VALUE, NAME_RULE, SAVE_KEYS, validPassword, MIN_PASSWORD, type RemoteEntry } from '../src/lib/account-save';
import { reviewKeyMatches } from './level-reviews';

interface Sql { exec<T extends Record<string, unknown>>(query: string, ...bindings: unknown[]): { toArray(): T[] } }
export interface AccountContext { storage: { sql: Sql; transactionSync<T>(work: () => T): T } }
interface AccountBinding { getByName(name: string): { fetch(request: Request): Promise<Response> } }
export interface AccountEnvironment { ACCOUNTS?: AccountBinding; LEVEL_REVIEW_TOKEN?: string }

const COOKIE = 'bp_session', SESSION_MS = 365 * 86400e3, MAX_SESSIONS = 20, MAX_BODY = 1_500_000;
/** The Workers runtime refuses PBKDF2 above 100 000 rounds. Stored per account so it can rise. */
const ROUNDS = 100_000;
const WINDOW_MS = 15 * 60e3, DAY_MS = 86400e3;
const LIMITS = { loginIp: 40, loginName: 10, registerIp: 5 };

const json = (data: unknown, status = 200, cookie?: string) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...(cookie ? { 'Set-Cookie': cookie } : {}) } });
const hex = (bytes: Uint8Array) => [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
const unhex = (text: string) => new Uint8Array(text.match(/../g)!.map(pair => parseInt(pair, 16)));
const sha256 = async (text: string) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));
const random = (bytes: number) => hex(crypto.getRandomValues(new Uint8Array(bytes)));
function same(a: string, b: string) {
  let difference = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1));
  return difference === 0;
}
async function derive(password: string, salt: string, rounds: number) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(salt), iterations: rounds }, key, 256)));
}
const cookie = (token: string, secure: boolean, age = SESSION_MS / 1000) => `${COOKIE}=${token}; Path=/api/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure ? '; Secure' : ''}`;

async function readBody(request: Request) {
  const reader = request.body?.getReader();
  let raw = '', size = 0; const decoder = new TextDecoder();
  if (reader) try {
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY) { await reader.cancel(); throw new Error('too large'); }
      raw += decoder.decode(value, { stream: true });
    }
  } finally { reader.releaseLock(); }
  return raw + decoder.decode();
}

/**
 * The Worker's side: origin and size checks, and everything that needs the
 * review secret. The Durable Object never sees that secret, only its hash.
 */
export async function handleAccounts(request: Request, env: AccountEnvironment): Promise<Response> {
  const url = new URL(request.url), op = url.pathname.slice('/api/account'.length) || '/';
  if (!['/', '/register', '/login', '/logout', '/save', '/password', '/delete', '/review-key'].includes(op)) return json({ error: 'Not found.' }, 404);
  if (!['GET', 'POST'].includes(request.method)) return json({ error: 'Use GET or POST.' }, 405);
  if (!env.ACCOUNTS) return json({ error: 'Accounts are unavailable here. Your progress is still saved in this browser.' }, 503);
  const bearer = request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  const origin = request.headers.get('Origin');
  // A browser always names its origin on a POST. Only the developer CLI, which
  // proves itself with the review key instead of a cookie, may omit it.
  if (origin ? origin !== url.origin : request.method === 'POST' && !(bearer && op === '/review-key')) return json({ error: 'Unexpected origin.' }, 403);
  let body: Record<string, unknown> = {};
  if (request.method === 'POST') {
    try { const parsed = JSON.parse(await readBody(request) || '{}'); if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('shape'); body = parsed; }
    catch (error) { return error instanceof Error && error.message === 'too large' ? json({ error: 'Request too large.' }, 413) : json({ error: 'Expected a JSON object.' }, 400); }
  }
  const secret = env.LEVEL_REVIEW_TOKEN ?? '';
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-client-ip': request.headers.get('CF-Connecting-IP') || 'local',
    'x-session': new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})(?:;|$)`).exec(request.headers.get('Cookie') ?? '')?.[1] ?? '',
    'x-review-hash': secret ? await sha256(secret) : '',
  };
  if (op === '/review-key') {
    if (request.method !== 'POST') return json({ error: 'Use POST.' }, 405);
    const key = bearer ?? body.key;
    if (key === null) headers['x-grant'] = 'clear';
    else {
      if (!secret || typeof key !== 'string' || !await reviewKeyMatches(key, secret)) return json({ error: 'That review link is not valid, or no longer is.' }, 403);
      headers['x-grant'] = headers['x-review-hash'];
      // With the key itself in hand, the CLI may name the account to grant.
      if (bearer) headers['x-grant-name'] = accountName(body.name);
    }
    body = {};
  }
  let response: Response;
  try { response = await env.ACCOUNTS.getByName('accounts-v1').fetch(new Request(url, { method: request.method, headers, ...(request.method === 'POST' ? { body: JSON.stringify(body) } : {}) })); }
  catch { return json({ error: 'Accounts are temporarily unavailable. Your progress is still saved in this browser.' }, 503); }
  const data = await response.json() as Record<string, unknown>;
  if ('review' in data) { data.reviewKey = data.review === true ? secret : null; delete data.review; }
  return json(data, response.status, response.headers.get('Set-Cookie') ?? undefined);
}

interface AccountRow extends Record<string, unknown> { name: string; display: string; salt: string; hash: string; rounds: number; review_grant: string | null }

export class Accounts {
  private sql: Sql;
  constructor(private ctx: AccountContext) {
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS accounts (name TEXT PRIMARY KEY, display TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, rounds INTEGER NOT NULL, created INTEGER NOT NULL, review_grant TEXT)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, name TEXT NOT NULL, expires INTEGER NOT NULL)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS session_name ON sessions(name)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS saves (name TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, rev INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (name, key))');
    this.sql.exec('CREATE TABLE IF NOT EXISTS attempts (id TEXT PRIMARY KEY, n INTEGER NOT NULL, reset INTEGER NOT NULL)');
  }
  private rows<T extends Record<string, unknown>>(query: string, ...bindings: unknown[]) { return this.sql.exec<T>(query, ...bindings).toArray(); }
  private account(name: string) { return this.rows<AccountRow>('SELECT name, display, salt, hash, rounds, review_grant FROM accounts WHERE name = ?', name)[0]; }
  private limited(id: string, max: number, now: number) {
    const row = this.rows<{ n: number; reset: number }>('SELECT n, reset FROM attempts WHERE id = ?', id)[0];
    return !!row && row.reset > now && row.n >= max;
  }
  private count(id: string, window: number, now: number) {
    this.sql.exec('DELETE FROM attempts WHERE reset <= ?', now);
    this.sql.exec('INSERT INTO attempts (id, n, reset) VALUES (?, 1, ?) ON CONFLICT(id) DO UPDATE SET n = n + 1', id, now + window);
  }
  private async open(name: string, now: number) {
    const token = random(32);
    this.sql.exec('DELETE FROM sessions WHERE expires <= ?', now);
    this.sql.exec('INSERT INTO sessions (token, name, expires) VALUES (?, ?, ?)', await sha256(token), name, now + SESSION_MS);
    // Keep the newest sessions; the oldest device signs in again.
    this.sql.exec('DELETE FROM sessions WHERE name = ? AND token NOT IN (SELECT token FROM sessions WHERE name = ? ORDER BY expires DESC LIMIT ?)', name, name, MAX_SESSIONS);
    return token;
  }
  private status(account: AccountRow, reviewHash: string) { return { name: account.display, review: !!reviewHash && account.review_grant === reviewHash }; }
  private saved(name: string) {
    const keys: Record<string, RemoteEntry> = {};
    for (const row of this.rows<{ key: string; value: string; rev: number; at: number }>('SELECT key, value, rev, at FROM saves WHERE name = ?', name)) keys[row.key] = { value: row.value, rev: row.rev, at: row.at };
    return keys;
  }

  async fetch(request: Request) {
    const url = new URL(request.url), op = url.pathname.slice('/api/account'.length) || '/', now = Date.now(), post = request.method === 'POST';
    const body = post ? await request.json() as Record<string, unknown> : {};
    const ip = request.headers.get('x-client-ip') || 'local', reviewHash = request.headers.get('x-review-hash') ?? '', secure = url.protocol === 'https:';
    const presented = request.headers.get('x-session') ?? '', sessionId = presented ? await sha256(presented) : '';

    if (op === '/register' && post) {
      const name = accountName(body.name);
      if (!name) return json({ error: `Choose a name of ${NAME_RULE}.` }, 400);
      if (!validPassword(body.password)) return json({ error: `Choose a password of at least ${MIN_PASSWORD} characters.` }, 400);
      if (this.limited(`register:${ip}`, LIMITS.registerIp, now)) return json({ error: 'Too many new accounts from this network today. Try again tomorrow.' }, 429);
      if (this.account(name)) return json({ error: 'That name is taken.' }, 409);
      const salt = random(16), hash = await derive(body.password, salt, ROUNDS);
      try { this.sql.exec('INSERT INTO accounts (name, display, salt, hash, rounds, created, review_grant) VALUES (?, ?, ?, ?, ?, ?, NULL)', name, String(body.name).trim(), salt, hash, ROUNDS, now); }
      catch { return json({ error: 'That name is taken.' }, 409); }
      this.count(`register:${ip}`, DAY_MS, now);
      return json(this.status(this.account(name)!, reviewHash), 200, cookie(await this.open(name, now), secure));
    }
    if (op === '/login' && post) {
      const name = accountName(body.name), password = typeof body.password === 'string' ? body.password.slice(0, 1024) : '';
      if (this.limited(`login:${ip}`, LIMITS.loginIp, now) || name && this.limited(`login-name:${name}`, LIMITS.loginName, now)) return json({ error: 'Too many attempts. Wait fifteen minutes and try again.' }, 429);
      const account = name ? this.account(name) : undefined;
      // An unknown name costs the same work as a wrong password.
      const hash = await derive(password, account?.salt ?? '00'.repeat(16), account?.rounds ?? ROUNDS);
      if (!account || !same(hash, account.hash)) {
        this.count(`login:${ip}`, WINDOW_MS, now); if (name) this.count(`login-name:${name}`, WINDOW_MS, now);
        return json({ error: 'Wrong name or password.' }, 401);
      }
      return json(this.status(account, reviewHash), 200, cookie(await this.open(account.name, now), secure));
    }
    if (op === '/logout' && post) {
      if (sessionId) this.sql.exec('DELETE FROM sessions WHERE token = ?', sessionId);
      return json({ ok: true }, 200, cookie('', secure, 0));
    }

    const grant = request.headers.get('x-grant'), grantName = request.headers.get('x-grant-name');
    if (op === '/review-key' && post && grant && grantName !== null) {
      const target = grantName ? this.account(grantName) : undefined;
      if (!target) return json({ error: 'No account has that name. Create it in the game first.' }, 404);
      this.sql.exec('UPDATE accounts SET review_grant = ? WHERE name = ?', grant, target.name);
      return json({ name: target.display, review: grant === reviewHash });
    }

    const session = sessionId ? this.rows<{ name: string }>('SELECT name FROM sessions WHERE token = ? AND expires > ?', sessionId, now)[0] : undefined;
    const account = session ? this.account(session.name) : undefined;
    if (!account) return json({ error: 'Sign in first.' }, 401, presented ? cookie('', secure, 0) : undefined);

    if (op === '/' && !post) return json(this.status(account, reviewHash));
    if (op === '/save' && !post) return json({ ...this.status(account, reviewHash), keys: this.saved(account.name) });
    if (op === '/save' && post) {
      const changes = body.changes && typeof body.changes === 'object' && !Array.isArray(body.changes) ? body.changes as Record<string, unknown> : {};
      const saved: Record<string, { rev: number; at: number }> = {}, conflicts: Record<string, RemoteEntry> = {};
      this.ctx.storage.transactionSync(() => {
        const current = this.saved(account.name);
        for (const key of SAVE_KEYS) {
          const change = changes[key] as { value?: unknown; base?: unknown } | undefined;
          if (!change || typeof change.value !== 'string' || change.value.length > MAX_SAVE_VALUE) continue;
          const held = current[key];
          // Compare-and-set: a browser that has not seen the newest value does not get to replace it.
          if ((held?.rev ?? 0) !== change.base) { if (held) conflicts[key] = held; continue; }
          if (held?.value === change.value) { saved[key] = { rev: held.rev, at: held.at }; continue; }
          const rev = (held?.rev ?? 0) + 1;
          this.sql.exec('INSERT INTO saves (name, key, value, rev, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(name, key) DO UPDATE SET value = excluded.value, rev = excluded.rev, at = excluded.at', account.name, key, change.value, rev, now);
          saved[key] = { rev, at: now };
        }
      });
      return json({ saved, conflicts });
    }
    if (op === '/review-key' && post && grant) {
      this.sql.exec('UPDATE accounts SET review_grant = ? WHERE name = ?', grant === 'clear' ? null : grant, account.name);
      return json({ name: account.display, review: grant !== 'clear' && grant === reviewHash });
    }
    if ((op === '/password' || op === '/delete') && post) {
      const password = typeof body.password === 'string' ? body.password.slice(0, 1024) : '';
      if (this.limited(`login-name:${account.name}`, LIMITS.loginName, now)) return json({ error: 'Too many attempts. Wait fifteen minutes and try again.' }, 429);
      if (!same(await derive(password, account.salt, account.rounds), account.hash)) { this.count(`login-name:${account.name}`, WINDOW_MS, now); return json({ error: 'That is not the current password.' }, 403); }
      if (op === '/delete') {
        this.ctx.storage.transactionSync(() => { for (const table of ['saves', 'sessions', 'accounts']) this.sql.exec(`DELETE FROM ${table} WHERE name = ?`, account.name); });
        return json({ ok: true }, 200, cookie('', secure, 0));
      }
      if (!validPassword(body.next)) return json({ error: `Choose a password of at least ${MIN_PASSWORD} characters.` }, 400);
      const salt = random(16), hash = await derive(body.next, salt, ROUNDS);
      this.sql.exec('UPDATE accounts SET salt = ?, hash = ?, rounds = ? WHERE name = ?', salt, hash, ROUNDS, account.name);
      // Every other device signs in again with the new password.
      this.sql.exec('DELETE FROM sessions WHERE name = ? AND token <> ?', account.name, sessionId);
      return json({ ok: true });
    }
    return json({ error: 'Not found.' }, 404);
  }
}
