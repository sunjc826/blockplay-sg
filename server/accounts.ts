/**
 * Player accounts: a name, a password, and a copy of the browser's save so it
 * can be carried to another device. One SQLite Durable Object holds them all.
 *
 * The game never needs an account: signed out, everything stays in the
 * browser's local storage.
 *
 * A recovery address is optional. The Worker sees it only long enough to send
 * a mail; what is kept is its hash and a hint (`s•••@example.com`). A forgotten
 * password is reset by typing the address again, and only a confirmed address
 * is ever mailed a reset link.
 *
 * An account can also hold level-review access (docs/LEVEL-REVIEW.md). Only a
 * hash of the review key is kept; the Worker hands the key to the account's
 * browsers while that hash still matches the configured secret, so rotating the
 * secret withdraws it exactly as it withdraws an old private link.
 */
import { accountEmail, accountName, emailHint, PROFILE_KEY, MAX_SAVE_VALUE, NAME_RULE, SAVE_KEYS, validPassword, MIN_PASSWORD, type RemoteEntry } from '../src/lib/account-save';
import { reviewKeyMatches } from './level-reviews';

interface Sql { exec<T extends Record<string, unknown>>(query: string, ...bindings: unknown[]): { toArray(): T[] } }
export interface AccountContext { storage: { sql: Sql; transactionSync<T>(work: () => T): T } }
interface AccountBinding { getByName(name: string): { fetch(request: Request): Promise<Response> } }
interface Mailer { send(message: { from: string | { email: string; name: string }; to: string; subject: string; text: string }): Promise<unknown> }
export interface AccountEnvironment { ACCOUNTS?: AccountBinding; LEVEL_REVIEW_TOKEN?: string; EMAIL?: Mailer; ACCOUNT_MAIL_FROM?: string }
/** What the Durable Object asks the Worker to send. It never leaves the Worker. */
interface Outgoing { kind: 'confirm' | 'reset'; name: string; token: string }

const COOKIE = 'bp_session', SESSION_MS = 365 * 86400e3, MAX_SESSIONS = 20, MAX_BODY = 1_500_000;
/** The Workers runtime refuses PBKDF2 above 100 000 rounds. Stored per account so it can rise. */
const ROUNDS = 100_000;
const WINDOW_MS = 15 * 60e3, DAY_MS = 86400e3;
const MAX_FRIENDS = 100, MAX_PENDING = 50, MAX_BLOCKED = 200;
const LIMITS = { friendAdds: 40, loginIp: 40, loginName: 10, loginNameAll: 100, profileIp: 60, registerIp: 5, emailName: 3, forgotIp: 5, forgotEmail: 3 };
const CONFIRM_MS = DAY_MS, RESET_MS = 60 * 60e3;
const OPS = ['/', '/register', '/login', '/logout', '/save', '/password', '/delete', '/review-key', '/email', '/email/confirm', '/forgot', '/reset', '/profile', '/friends'];

function letter(mail: Outgoing, origin: string) {
  const confirm = mail.kind === 'confirm', link = `${origin}/#account-${confirm ? 'email' : 'reset'}=${mail.token}`;
  return confirm
    ? { subject: 'Confirm your Blockplay SG recovery address', text: `This address was given as the recovery address for the Blockplay SG account "${mail.name}".\n\nConfirm it within a day:\n${link}\n\nIf that was not you, ignore this mail: nothing is kept unless the link is opened.\n` }
    : { subject: 'Reset your Blockplay SG password', text: `A password reset was asked for the Blockplay SG account "${mail.name}".\n\nChoose a new password within an hour:\n${link}\n\nIf that was not you, ignore this mail: the password stays as it is.\n` };
}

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

const sessionOf = (request: Request) => new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})(?:;|$)`).exec(request.headers.get('Cookie') ?? '')?.[1] ?? '';
/** The account a request is signed in to, by its display name, for other parts of the Worker (rooms). */
export async function sessionAccount(request: Request, env: AccountEnvironment): Promise<string | null> {
  const session = sessionOf(request);
  if (!session || !env.ACCOUNTS) return null;
  try {
    const response = await env.ACCOUNTS.getByName('accounts-v1').fetch(new Request(new URL('/api/account', request.url), { headers: { 'x-session': session } }));
    const data = response.ok ? await response.json() as { name?: unknown } : {};
    return typeof data.name === 'string' && accountName(data.name) ? data.name : null;
  } catch { return null; }
}

/**
 * The Worker's side: origin and size checks, and everything that needs the
 * review secret. The Durable Object never sees that secret, only its hash.
 */
export async function handleAccounts(request: Request, env: AccountEnvironment, ctx?: { waitUntil(work: Promise<unknown>): void }): Promise<Response> {
  const url = new URL(request.url), op = url.pathname.slice('/api/account'.length) || '/';
  if (!OPS.includes(op)) return json({ error: 'Not found.' }, 404);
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
  // The address stops here: the Durable Object is given its hash and a hint.
  let address = '';
  const mailer = env.EMAIL, from = env.ACCOUNT_MAIL_FROM;
  if (['/register', '/email', '/forgot'].includes(op) && request.method === 'POST' && body.email !== undefined && body.email !== null && body.email !== '') {
    address = accountEmail(body.email);
    if (!address) return json({ error: 'That does not look like an email address.' }, 400);
    if (!mailer || !from) return json({ error: op === '/register' ? 'This server cannot send mail. Create the account without an email address.' : 'This server cannot send mail.' }, 503);
    body = { ...body, emailHash: await sha256(`blockplay-email:${address}`), emailHint: emailHint(address) };
  } else if (op === '/forgot') return json({ error: 'Enter the recovery address of your account.' }, 400);
  delete body.email;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-client-ip': request.headers.get('CF-Connecting-IP') || 'local',
    'x-session': sessionOf(request),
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
  const outgoing = Array.isArray(data.mail) ? data.mail as Outgoing[] : []; delete data.mail;
  if (outgoing.length && address && mailer && from) {
    const sending = Promise.all(outgoing.map(mail => mailer.send({ from: { email: from, name: 'Blockplay SG' }, to: address, ...letter(mail, url.origin) })))
      .then(() => true, error => { console.error('account mail failed', (error as { code?: string })?.code, error instanceof Error ? error.message : ''); return false; });
    // A reset answers the same whether or not anything was sent, and as quickly.
    if (op === '/forgot' && ctx) ctx.waitUntil(sending);
    else if (!await sending && op !== '/forgot') data.mailProblem = 'The confirmation mail could not be sent. Add the address again later, in Settings → Account.';
  }
  if ('review' in data) { data.reviewKey = data.review === true ? secret : null; delete data.review; }
  return json(data, response.status, response.headers.get('Set-Cookie') ?? undefined);
}

interface AccountRow extends Record<string, unknown> { name: string; display: string; salt: string; hash: string; rounds: number; review_grant: string | null; email_hash: string | null; email_hint: string | null; created: number; profile_public: number }

export class Accounts {
  private sql: Sql;
  constructor(private ctx: AccountContext) {
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS accounts (name TEXT PRIMARY KEY, display TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, rounds INTEGER NOT NULL, created INTEGER NOT NULL, review_grant TEXT)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, name TEXT NOT NULL, expires INTEGER NOT NULL)');
    this.sql.exec('CREATE INDEX IF NOT EXISTS session_name ON sessions(name)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS saves (name TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, rev INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (name, key))');
    this.sql.exec('CREATE TABLE IF NOT EXISTS attempts (id TEXT PRIMARY KEY, n INTEGER NOT NULL, reset INTEGER NOT NULL)');
    // Accounts made before recovery addresses existed gain the columns here.
    for (const column of ['email_hash TEXT', 'email_hint TEXT', 'profile_public INTEGER NOT NULL DEFAULT 1']) try { this.sql.exec(`ALTER TABLE accounts ADD COLUMN ${column}`); } catch { /* Already there. */ }
    this.sql.exec('CREATE INDEX IF NOT EXISTS account_email ON accounts(email_hash)');
    // `friend` is held as two rows; `request` runs from the asker; `block` from the blocker.
    this.sql.exec('CREATE TABLE IF NOT EXISTS relations (name TEXT NOT NULL, other TEXT NOT NULL, kind TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (name, other))');
    this.sql.exec('CREATE INDEX IF NOT EXISTS relation_other ON relations(other, kind)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS tokens (token TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, email_hash TEXT, email_hint TEXT, expires INTEGER NOT NULL)');
  }
  private rows<T extends Record<string, unknown>>(query: string, ...bindings: unknown[]) { return this.sql.exec<T>(query, ...bindings).toArray(); }
  private account(name: string) { return this.rows<AccountRow>('SELECT name, display, salt, hash, rounds, review_grant, email_hash, email_hint, created, profile_public FROM accounts WHERE name = ?', name)[0]; }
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
  private status(account: AccountRow, reviewHash: string) {
    const pending = this.rows<{ email_hint: string }>("SELECT email_hint FROM tokens WHERE name = ? AND kind = 'confirm' AND expires > ?", account.name, Date.now())[0];
    return { name: account.display, review: !!reviewHash && account.review_grant === reviewHash, email: account.email_hint, emailPending: pending?.email_hint ?? null, profilePublic: !!account.profile_public, friendRequests: this.related(account.name, 'request', true).length };
  }
  private kind(name: string, other: string) { return this.rows<{ kind: string }>('SELECT kind FROM relations WHERE name = ? AND other = ?', name, other)[0]?.kind; }
  /** Display names on the far side of this account's relations; `inbound` reads the rows pointing at it. */
  private related(name: string, kind: string, inbound = false) {
    const [mine, theirs] = inbound ? ['other', 'name'] : ['name', 'other'];
    return this.rows<{ display: string }>(`SELECT a.display FROM relations r JOIN accounts a ON a.name = r.${theirs} WHERE r.${mine} = ? AND r.kind = ? ORDER BY r.at DESC`, name, kind).map(row => row.display);
  }
  private friendLists(name: string) {
    return { friends: this.related(name, 'friend').sort((a, b) => a.localeCompare(b)), incoming: this.related(name, 'request', true), outgoing: this.related(name, 'request'), blocked: this.related(name, 'block') };
  }
  /** How the viewer stands to another player, as the viewer may know it: being blocked reads as nothing. */
  private relation(viewer: string | undefined, other: string) {
    if (!viewer) return 'none';
    if (viewer === other) return 'self';
    const mine = this.kind(viewer, other);
    if (mine === 'friend' || mine === 'block') return mine === 'block' ? 'blocked' : 'friend';
    if (mine === 'request') return 'outgoing';
    return this.kind(other, viewer) === 'request' ? 'incoming' : 'none';
  }
  /**
   * What anyone may see of an account. Progress is read from the save the
   * player's own browser sent, so it is what they claim, not what was earned.
   */
  private card(account: AccountRow, own: boolean) {
    let xp = 0, rankSet = '';
    try {
      const profile = JSON.parse(this.rows<{ value: string }>('SELECT value FROM saves WHERE name = ? AND key = ?', account.name, PROFILE_KEY)[0]?.value ?? '{}');
      if (Number.isFinite(profile.xp)) xp = Math.max(0, Math.min(1e9, Math.floor(profile.xp)));
      if (typeof profile.rankSet === 'string') rankSet = profile.rankSet.slice(0, 40);
    } catch { /* No readable save: a new recruit. */ }
    return { name: account.display, joined: account.created, xp, rankSet, own, hidden: !account.profile_public };
  }
  /** A single-use link for one account. Only the token's hash is kept, like a session's. */
  private async issue(account: { name: string; display: string }, kind: Outgoing['kind'], now: number, emailHash: string | null = null, hint: string | null = null): Promise<Outgoing> {
    const token = random(32);
    this.sql.exec('DELETE FROM tokens WHERE expires <= ? OR name = ? AND kind = ?', now, account.name, kind);
    this.sql.exec('INSERT INTO tokens (token, name, kind, email_hash, email_hint, expires) VALUES (?, ?, ?, ?, ?, ?)', await sha256(token), account.name, kind, emailHash, hint, now + (kind === 'confirm' ? CONFIRM_MS : RESET_MS));
    return { kind, name: account.display, token };
  }
  private async redeem(token: unknown, kind: Outgoing['kind'], now: number) {
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return undefined;
    return this.rows<{ token: string; name: string; email_hash: string | null; email_hint: string | null }>('SELECT token, name, email_hash, email_hint FROM tokens WHERE token = ? AND kind = ? AND expires > ?', await sha256(token), kind, now)[0];
  }
  private saved(name: string) {
    const keys: Record<string, RemoteEntry> = {};
    for (const row of this.rows<{ key: string; value: string; rev: number; at: number }>('SELECT key, value, rev, at FROM saves WHERE name = ?', name)) keys[row.key] = { value: row.value, rev: row.rev, at: row.at };
    return keys;
  }

  async fetch(request: Request) {
    const url = new URL(request.url), op = url.pathname.slice('/api/account'.length) || '/', now = Date.now(), post = request.method === 'POST';
    const body = post ? await request.json() as Record<string, unknown> : {};
    const emailHash = typeof body.emailHash === 'string' ? body.emailHash : '', hint = typeof body.emailHint === 'string' ? body.emailHint : '';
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
      const created = this.account(name)!, mail = emailHash ? [await this.issue(created, 'confirm', now, emailHash, hint)] : [];
      return json({ ...this.status(created, reviewHash), mail }, 200, cookie(await this.open(name, now), secure));
    }
    if (op === '/login' && post) {
      const name = accountName(body.name), password = typeof body.password === 'string' ? body.password.slice(0, 1024) : '';
      if (this.limited(`login:${ip}`, LIMITS.loginIp, now) || name && (this.limited(`login-name:${name}:${ip}`, LIMITS.loginName, now) || this.limited(`login-name:${name}`, LIMITS.loginNameAll, now))) return json({ error: 'Too many attempts. Wait fifteen minutes and try again.' }, 429);
      const account = name ? this.account(name) : undefined;
      // An unknown name costs the same work as a wrong password.
      const hash = await derive(password, account?.salt ?? '00'.repeat(16), account?.rounds ?? ROUNDS);
      if (!account || !same(hash, account.hash)) {
        this.count(`login:${ip}`, WINDOW_MS, now); if (name) { this.count(`login-name:${name}:${ip}`, WINDOW_MS, now); this.count(`login-name:${name}`, WINDOW_MS, now); }
        return json({ error: 'Wrong name or password.' }, 401);
      }
      return json(this.status(account, reviewHash), 200, cookie(await this.open(account.name, now), secure));
    }
    if (op === '/logout' && post) {
      if (sessionId) this.sql.exec('DELETE FROM sessions WHERE token = ?', sessionId);
      return json({ ok: true }, 200, cookie('', secure, 0));
    }
    if (op === '/email/confirm' && post) {
      const held = await this.redeem(body.token, 'confirm', now), target = held ? this.account(held.name) : undefined;
      if (!held || !target) return json({ error: 'That confirmation link has expired or was already used. Add the address again in Settings → Account.' }, 410);
      this.sql.exec('UPDATE accounts SET email_hash = ?, email_hint = ? WHERE name = ?', held.email_hash, held.email_hint, target.name);
      this.sql.exec('DELETE FROM tokens WHERE token = ?', held.token);
      return json({ name: target.display, email: held.email_hint });
    }
    if (op === '/forgot' && post) {
      if (this.limited(`forgot:${ip}`, LIMITS.forgotIp, now)) return json({ error: 'Too many attempts. Wait fifteen minutes and try again.' }, 429);
      this.count(`forgot:${ip}`, WINDOW_MS, now);
      const mail: Outgoing[] = [];
      // Three mails a day to one address, whoever asks.
      if (emailHash && !this.limited(`forgot-mail:${emailHash}`, LIMITS.forgotEmail, now)) {
        const owned = this.rows<{ name: string; display: string }>('SELECT name, display FROM accounts WHERE email_hash = ? LIMIT 5', emailHash);
        if (owned.length) this.count(`forgot-mail:${emailHash}`, DAY_MS, now);
        for (const account of owned) mail.push(await this.issue(account, 'reset', now));
      }
      return json({ ok: true, mail });
    }
    if (op === '/reset' && post) {
      if (!validPassword(body.password)) return json({ error: `Choose a password of at least ${MIN_PASSWORD} characters.` }, 400);
      const held = await this.redeem(body.token, 'reset', now), target = held ? this.account(held.name) : undefined;
      if (!held || !target) return json({ error: 'That reset link has expired or was already used. Ask for a new one.' }, 410);
      const salt = random(16), hash = await derive(body.password, salt, ROUNDS);
      this.sql.exec('UPDATE accounts SET salt = ?, hash = ?, rounds = ? WHERE name = ?', salt, hash, ROUNDS, target.name);
      // Every device signs in again, and the lock from wrong guesses lifts.
      this.sql.exec('DELETE FROM sessions WHERE name = ?', target.name);
      this.sql.exec("DELETE FROM tokens WHERE name = ? AND kind = 'reset'", target.name);
      this.sql.exec('DELETE FROM attempts WHERE id = ? OR id LIKE ?', `login-name:${target.name}`, `login-name:${target.name}:%`);
      return json(this.status(target, reviewHash), 200, cookie(await this.open(target.name, now), secure));
    }

    const grant = request.headers.get('x-grant'), grantName = request.headers.get('x-grant-name');
    if (op === '/review-key' && post && grant && grantName !== null) {
      const target = grantName ? this.account(grantName) : undefined;
      if (!target) return json({ error: 'No account has that name. Create it in the game first.' }, 404);
      this.sql.exec('UPDATE accounts SET review_grant = ? WHERE name = ?', grant, target.name);
      return json({ name: target.display, review: grant === reviewHash });
    }

    if (op === '/profile' && !post) {
      if (this.limited(`profile:${ip}`, LIMITS.profileIp, now)) return json({ error: 'Too many profile lookups. Try again in a minute.' }, 429);
      this.count(`profile:${ip}`, 60e3, now);
      const wanted = accountName(url.searchParams.get('name')), target = wanted ? this.account(wanted) : undefined;
      const viewer = sessionId ? this.rows<{ name: string }>('SELECT name FROM sessions WHERE token = ? AND expires > ?', sessionId, now)[0]?.name : undefined;
      // A hidden profile and a name nobody has answer alike.
      // Friends see each other's profile even when it is hidden from everyone else; someone blocked sees nothing.
      const friend = !!viewer && !!target && this.kind(target.name, viewer) === 'friend', blocked = !!viewer && !!target && this.kind(target.name, viewer) === 'block';
      if (!target || blocked || !target.profile_public && viewer !== target.name && !friend) return json({ error: 'No player has that name, or their profile is hidden.' }, 404);
      return json({ ...this.card(target, viewer === target.name), signedIn: !!viewer, relation: this.relation(viewer, target.name) });
    }

    const session = sessionId ? this.rows<{ name: string }>('SELECT name FROM sessions WHERE token = ? AND expires > ?', sessionId, now)[0] : undefined;
    const account = session ? this.account(session.name) : undefined;
    if (!account) return json({ error: 'Sign in first.' }, 401, presented ? cookie('', secure, 0) : undefined);

    if (op === '/' && !post) return json(this.status(account, reviewHash));
    if (op === '/friends' && !post) return json(this.friendLists(account.name));
    if (op === '/friends' && post) {
      const me = account.name, wanted = accountName(body.name), target = wanted && wanted !== me ? this.account(wanted) : undefined;
      if (!target) return json({ error: wanted === me ? 'That is your own name.' : 'No player has that name.' }, 404);
      const them = target.name, drop = (a: string, b: string, kind?: string) => this.sql.exec(`DELETE FROM relations WHERE name = ? AND other = ?${kind ? ' AND kind = ?' : ''}`, ...(kind ? [a, b, kind] : [a, b]));
      const put = (a: string, b: string, kind: string) => this.sql.exec('INSERT INTO relations (name, other, kind, at) VALUES (?, ?, ?, ?) ON CONFLICT(name, other) DO UPDATE SET kind = excluded.kind, at = excluded.at', a, b, kind, now);
      const total = (kind: string) => this.rows<{ n: number }>('SELECT COUNT(*) AS n FROM relations WHERE name = ? AND kind = ?', me, kind)[0].n;
      const mine = this.kind(me, them), theirs = this.kind(them, me);
      let problem = '';
      if (body.action === 'add') {
        if (mine === 'block') problem = 'You have blocked this player. Unblock them first.';
        else if (mine !== 'friend' && total('friend') >= MAX_FRIENDS) problem = `A friends list holds ${MAX_FRIENDS} players.`;
        else if (theirs === 'request') this.ctx.storage.transactionSync(() => { put(me, them, 'friend'); put(them, me, 'friend'); });
        else if (!mine) {
          if (total('request') >= MAX_PENDING) problem = 'Too many requests are waiting for an answer. Cancel some first.';
          else if (this.limited(`friend:${me}`, LIMITS.friendAdds, now)) problem = 'Too many friend requests today. Try again tomorrow.';
          else {
            this.count(`friend:${me}`, DAY_MS, now);
            // A request to someone who blocked you looks sent, and is never delivered.
            if (theirs !== 'block') put(me, them, 'request');
            else return json({ ...this.friendLists(me), outgoing: [target.display, ...this.related(me, 'request')] });
          }
        }
      } else if (body.action === 'remove') {
        // Unfriend, cancel my request, or decline theirs.
        this.ctx.storage.transactionSync(() => { if (mine !== 'block') drop(me, them); if (theirs !== 'block') drop(them, me); });
      } else if (body.action === 'block') {
        if (mine !== 'block' && total('block') >= MAX_BLOCKED) problem = `A block list holds ${MAX_BLOCKED} players.`;
        else this.ctx.storage.transactionSync(() => { if (theirs !== 'block') drop(them, me); put(me, them, 'block'); });
      } else if (body.action === 'unblock') drop(me, them, 'block');
      else problem = 'Unknown action.';
      return problem ? json({ error: problem }, 409) : json(this.friendLists(me));
    }
    if (op === '/profile' && post) {
      this.sql.exec('UPDATE accounts SET profile_public = ? WHERE name = ?', body.public === false ? 0 : 1, account.name);
      return json(this.status(this.account(account.name)!, reviewHash));
    }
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
    if ((op === '/password' || op === '/delete' || op === '/email') && post) {
      const password = typeof body.password === 'string' ? body.password.slice(0, 1024) : '';
      if (this.limited(`login-name:${account.name}:${ip}`, LIMITS.loginName, now)) return json({ error: 'Too many attempts. Wait fifteen minutes and try again.' }, 429);
      if (!same(await derive(password, account.salt, account.rounds), account.hash)) { this.count(`login-name:${account.name}:${ip}`, WINDOW_MS, now); return json({ error: 'That is not the current password.' }, 403); }
      if (op === '/delete') {
        this.ctx.storage.transactionSync(() => { for (const table of ['saves', 'sessions', 'tokens', 'relations', 'accounts']) this.sql.exec(`DELETE FROM ${table} WHERE name = ?`, account.name); this.sql.exec('DELETE FROM relations WHERE other = ?', account.name); });
        return json({ ok: true }, 200, cookie('', secure, 0));
      }
      if (op === '/email') {
        if (!emailHash) {
          this.sql.exec('UPDATE accounts SET email_hash = NULL, email_hint = NULL WHERE name = ?', account.name);
          this.sql.exec("DELETE FROM tokens WHERE name = ? AND kind = 'confirm'", account.name);
          return json(this.status(this.account(account.name)!, reviewHash));
        }
        if (emailHash === account.email_hash) return json(this.status(account, reviewHash));
        if (this.limited(`email:${account.name}`, LIMITS.emailName, now)) return json({ error: 'Too many confirmation mails today. Try again tomorrow.' }, 429);
        this.count(`email:${account.name}`, DAY_MS, now);
        const mail = [await this.issue(account, 'confirm', now, emailHash, hint)];
        return json({ ...this.status(account, reviewHash), mail });
      }
      if (!validPassword(body.next)) return json({ error: `Choose a password of at least ${MIN_PASSWORD} characters.` }, 400);
      const salt = random(16), hash = await derive(body.next, salt, ROUNDS);
      this.sql.exec('UPDATE accounts SET salt = ?, hash = ?, rounds = ? WHERE name = ?', salt, hash, ROUNDS, account.name);
      // Every other device signs in again with the new password.
      this.sql.exec('DELETE FROM sessions WHERE name = ? AND token <> ?', account.name, sessionId);
      this.sql.exec("DELETE FROM tokens WHERE name = ? AND kind = 'reset'", account.name);
      return json({ ok: true });
    }
    return json({ error: 'Not found.' }, 404);
  }
}
