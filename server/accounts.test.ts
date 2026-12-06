import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DatabaseSync } from 'node:sqlite';
import { Accounts, handleAccounts, sessionAccount, type AccountContext, type AccountEnvironment } from './accounts';
import { PROFILE_KEY } from '../src/lib/account-save';

const origin = 'https://game.test', reviewKey = 'a'.repeat(64);
let db: DatabaseSync, env: AccountEnvironment, sent: { to: string; subject: string; text: string }[];
const linkToken = (mail = sent.at(-1)!) => /#account-(?:email|reset)=([a-f0-9]{64})/.exec(mail.text)![1];
function context(): AccountContext {
  return { storage: {
    sql: { exec: <T extends Record<string, unknown>>(query: string, ...bindings: unknown[]) => { const rows = db.prepare(query).all(...bindings as never[]) as T[]; return { toArray: () => rows }; } },
    transactionSync: <T>(work: () => T) => { db.exec('BEGIN'); try { const result = work(); db.exec('COMMIT'); return result; } catch (error) { db.exec('ROLLBACK'); throw error; } },
  } };
}
beforeEach(() => {
  db = new DatabaseSync(':memory:');
  const store = new Accounts(context());
  sent = [];
  env = { LEVEL_REVIEW_TOKEN: reviewKey, ACCOUNTS: { getByName: () => store }, ACCOUNT_MAIL_FROM: 'noreply@game.test', EMAIL: { send: async message => { sent.push(message); } } };
});
afterEach(() => db.close());

/** A browser: keeps the cookie it is given, and names its origin. */
function browser(ip = '1.1.1.1') {
  let cookie = '';
  return async (path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const response = await handleAccounts(new Request(`${origin}/api/account${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'CF-Connecting-IP': ip, ...(body === undefined ? {} : { Origin: origin, 'Content-Type': 'application/json' }), ...(cookie ? { Cookie: cookie } : {}), ...headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }), env);
    const set = response.headers.get('Set-Cookie');
    if (set) { expect(set).toMatch(/HttpOnly; SameSite=Lax; Max-Age=\d+; Secure$/); cookie = set.split(';')[0].endsWith('=') ? '' : set.split(';')[0]; }
    return { status: response.status, data: await response.json() };
  };
}
const password = 'correct horse';

describe('accounts', () => {
  it('registers, signs in on a second device and refuses a wrong password', async () => {
    const first = browser(), second = browser('2.2.2.2');
    expect((await first('/')).status).toBe(401);
    expect((await first('/register', { name: 'Ah_Beng', password })).data).toEqual({ name: 'Ah_Beng', reviewKey: null, email: null, emailPending: null, profilePublic: true, friendRequests: 0 });
    expect((await first('/')).data.name).toBe('Ah_Beng');
    expect((await second('/register', { name: 'ah_beng', password })).status).toBe(409);
    expect((await second('/register', { name: 'x', password })).status).toBe(400);
    expect((await second('/register', { name: 'other', password: 'short' })).status).toBe(400);
    expect((await second('/login', { name: 'AH_BENG', password: 'wrong horse' })).status).toBe(401);
    expect((await second('/login', { name: 'nobody', password })).status).toBe(401);
    expect((await second('/login', { name: 'AH_BENG', password })).data.name).toBe('Ah_Beng');
    expect((await second('/logout', {})).status).toBe(200);
    expect((await second('/')).status).toBe(401);
    expect((await first('/')).status).toBe(200);
  });

  it('stores no password and no session token as given', async () => {
    const me = browser(); await me('/register', { name: 'beng', password });
    const dump = JSON.stringify([db.prepare('SELECT * FROM accounts').all(), db.prepare('SELECT * FROM sessions').all()]);
    expect(dump).not.toContain(password);
    let cookie = ''; const probe = await handleAccounts(new Request(`${origin}/api/account/login`, { method: 'POST', headers: { Origin: origin }, body: JSON.stringify({ name: 'beng', password }) }), env);
    cookie = probe.headers.get('Set-Cookie')!.split(';')[0].split('=')[1];
    expect(cookie).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(db.prepare('SELECT * FROM sessions').all())).not.toContain(cookie);
  });

  it('carries a save between devices and lets only the browser that saw the newest value replace it', async () => {
    const home = browser(), work = browser();
    await home('/register', { name: 'beng', password }); await work('/login', { name: 'beng', password });
    expect((await home('/save')).data.keys).toEqual({});
    const saved = (await home('/save', { changes: { [PROFILE_KEY]: { value: '{"xp":10}', base: 0 }, 'not-a-save-key': { value: 'x', base: 0 } } })).data;
    expect(saved.saved[PROFILE_KEY].rev).toBe(1); expect(Object.keys(saved.saved)).toEqual([PROFILE_KEY]);
    expect((await work('/save')).data.keys[PROFILE_KEY]).toMatchObject({ value: '{"xp":10}', rev: 1 });
    expect((await work('/save', { changes: { [PROFILE_KEY]: { value: '{"xp":20}', base: 1 } } })).data.saved[PROFILE_KEY].rev).toBe(2);
    const stale = (await home('/save', { changes: { [PROFILE_KEY]: { value: '{"xp":11}', base: 1 } } })).data;
    expect(stale.saved).toEqual({}); expect(stale.conflicts[PROFILE_KEY]).toMatchObject({ value: '{"xp":20}', rev: 2 });
    // Sending the value already held is not a new revision.
    expect((await home('/save', { changes: { [PROFILE_KEY]: { value: '{"xp":20}', base: 2 } } })).data.saved[PROFILE_KEY].rev).toBe(2);
    expect((await home('/save', { changes: { [PROFILE_KEY]: { value: 'x'.repeat(200_000), base: 2 } } })).data.saved).toEqual({});
  });

  it('rejects another site, and a browser post without an origin', async () => {
    const post = (headers: Record<string, string>) => handleAccounts(new Request(`${origin}/api/account/login`, { method: 'POST', headers, body: JSON.stringify({ name: 'beng', password }) }), env);
    expect((await post({ Origin: 'https://evil.test' })).status).toBe(403);
    expect((await post({})).status).toBe(403);
    expect((await handleAccounts(new Request(`${origin}/api/account/nothing`), env)).status).toBe(404);
    expect((await handleAccounts(new Request(`${origin}/api/account`), {})).status).toBe(503);
  });

  it('slows down password guessing against one name', async () => {
    await browser()('/register', { name: 'beng', password });
    const guesser = browser('9.9.9.9');
    for (let i = 0; i < 10; i++) expect((await guesser('/login', { name: 'beng', password: `guess ${i}` })).status).toBe(401);
    expect((await guesser('/login', { name: 'beng', password })).status).toBe(429);
    // A stranger's guesses do not lock the owner out from their own network.
    expect((await browser('8.8.8.8')('/login', { name: 'beng', password })).status).toBe(200);
  });

  it('changes the password, signing other devices out, and deletes the account with its save', async () => {
    const home = browser(), work = browser();
    await home('/register', { name: 'beng', password }); await work('/login', { name: 'beng', password });
    await home('/save', { changes: { [PROFILE_KEY]: { value: '{}', base: 0 } } });
    expect((await home('/password', { password: 'wrong horse', next: 'battery staple' })).status).toBe(403);
    expect((await home('/password', { password, next: 'short' })).status).toBe(400);
    expect((await home('/password', { password, next: 'battery staple' })).status).toBe(200);
    expect((await work('/')).status).toBe(401); expect((await home('/')).status).toBe(200);
    expect((await work('/login', { name: 'beng', password })).status).toBe(401);
    expect((await home('/delete', { password: 'battery staple' })).status).toBe(200);
    expect((await home('/')).status).toBe(401);
    expect(db.prepare('SELECT COUNT(*) AS n FROM saves').get()).toEqual({ n: 0 });
    expect((await work('/register', { name: 'beng', password })).status).toBe(200);
  });

  it('keeps review access on an account while the review secret stands', async () => {
    const home = browser(), work = browser();
    await home('/register', { name: 'owner', password });
    expect((await home('/review-key', { key: 'b'.repeat(64) })).status).toBe(403);
    expect((await browser()('/review-key', { key: reviewKey })).status).toBe(401);
    expect((await home('/review-key', { key: reviewKey })).data).toMatchObject({ name: 'owner', reviewKey });
    expect((await work('/login', { name: 'owner', password })).data.reviewKey).toBe(reviewKey);
    expect((await work('/save')).data.reviewKey).toBe(reviewKey);
    // The stored grant is a hash, and a rotated secret withdraws it.
    expect(JSON.stringify(db.prepare('SELECT * FROM accounts').all())).not.toContain(reviewKey);
    env.LEVEL_REVIEW_TOKEN = 'c'.repeat(64);
    expect((await work('/')).data.reviewKey).toBeNull();
    env.LEVEL_REVIEW_TOKEN = reviewKey;
    expect((await work('/review-key', { key: null })).data.reviewKey).toBeNull();
    expect((await home('/')).data.reviewKey).toBeNull();
  });

  it('lets the developer CLI grant review access to a named account with the key alone', async () => {
    await browser()('/register', { name: 'owner', password });
    const grant = (name: string, key = reviewKey) => handleAccounts(new Request(`${origin}/api/account/review-key`, { method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: JSON.stringify({ name }) }), env);
    expect((await grant('owner', 'b'.repeat(64))).status).toBe(403);
    expect((await grant('nobody')).status).toBe(404);
    expect(await (await grant('Owner')).json()).toEqual({ name: 'owner', reviewKey });
    expect((await browser()('/login', { name: 'owner', password })).data.reviewKey).toBe(reviewKey);
  });

  it('resets a forgotten password through a confirmed recovery address, and keeps no address', async () => {
    const home = browser(), lost = browser('3.3.3.3'), address = 'Beng@Example.com';
    expect((await home('/register', { name: 'beng', password, email: 'not an address' })).status).toBe(400);
    const made = (await home('/register', { name: 'beng', password, email: address })).data;
    expect(made).toEqual({ name: 'beng', reviewKey: null, email: null, emailPending: 'b•••@example.com', profilePublic: true, friendRequests: 0 });
    expect(sent).toHaveLength(1); expect(sent[0]).toMatchObject({ to: 'beng@example.com', subject: expect.stringContaining('Confirm') });
    // Until the link is opened the address resets nothing.
    expect((await lost('/forgot', { email: address })).data).toEqual({ ok: true });
    expect(sent).toHaveLength(1);
    expect((await lost('/email/confirm', { token: 'f'.repeat(64) })).status).toBe(410);
    expect((await lost('/email/confirm', { token: linkToken() })).data).toEqual({ name: 'beng', email: 'b•••@example.com' });
    expect((await lost('/email/confirm', { token: linkToken() })).status).toBe(410);
    expect((await home('/')).data).toMatchObject({ email: 'b•••@example.com', emailPending: null });
    expect(JSON.stringify([db.prepare('SELECT * FROM accounts').all(), db.prepare('SELECT * FROM tokens').all()]).toLowerCase()).not.toContain('beng@example.com');

    expect((await lost('/forgot', { email: 'nobody@example.com' })).data).toEqual({ ok: true });
    expect(sent).toHaveLength(1);
    expect((await lost('/forgot', {})).status).toBe(400);
    expect((await lost('/forgot', { email: address })).data).toEqual({ ok: true });
    expect(sent).toHaveLength(2); expect(sent[1].text).toContain('"beng"');
    const token = linkToken();
    expect(JSON.stringify(db.prepare('SELECT * FROM tokens').all())).not.toContain(token);
    expect((await lost('/reset', { token, password: 'short' })).status).toBe(400);
    expect((await lost('/reset', { token, password: 'battery staple' })).data).toMatchObject({ name: 'beng', email: 'b•••@example.com' });
    expect((await lost('/reset', { token, password: 'another staple' })).status).toBe(410);
    expect((await lost('/')).status).toBe(200); expect((await home('/')).status).toBe(401);
    expect((await home('/login', { name: 'beng', password })).status).toBe(401);
    expect((await home('/login', { name: 'beng', password: 'battery staple' })).status).toBe(200);
  });

  it('changes and removes the recovery address only with the password, and limits the mail it sends', async () => {
    const me = browser();
    await me('/register', { name: 'beng', password });
    expect((await me('/email', { email: 'a@example.com', password: 'wrong horse' })).status).toBe(403);
    expect((await browser()('/email', { email: 'a@example.com', password })).status).toBe(401);
    expect((await me('/email', { email: 'a@example.com', password })).data).toMatchObject({ email: null, emailPending: 'a•••@example.com' });
    const first = linkToken();
    // A second address replaces the first link.
    expect((await me('/email', { email: 'b@example.com', password })).data.emailPending).toBe('b•••@example.com');
    expect((await me('/email/confirm', { token: first })).status).toBe(410);
    expect((await me('/email/confirm', { token: linkToken() })).status).toBe(200);
    expect((await me('/email', { email: 'b@example.com', password })).data).toMatchObject({ email: 'b•••@example.com', emailPending: null });
    expect(sent).toHaveLength(2);
    expect((await me('/email', { email: 'c@example.com', password })).status).toBe(200);
    expect((await me('/email', { email: 'd@example.com', password })).status).toBe(429);
    for (let i = 0; i < 3; i++) await browser(`4.4.4.${i}`)('/forgot', { email: 'b@example.com' });
    expect(sent).toHaveLength(6);
    await browser('4.4.4.9')('/forgot', { email: 'b@example.com' });
    expect(sent).toHaveLength(6);
    expect((await me('/email', { email: null, password })).data).toMatchObject({ email: null, emailPending: null });
    await browser('5.5.5.5')('/forgot', { email: 'b@example.com' });
    expect(sent).toHaveLength(6);
  });

  it('says so when it cannot send mail, and still creates the account when a send fails', async () => {
    env.EMAIL = { send: async () => { throw Object.assign(new Error('not onboarded'), { code: 'E_SENDER_DOMAIN_NOT_AVAILABLE' }); } };
    const me = browser();
    const made = (await me('/register', { name: 'beng', password, email: 'a@example.com' })).data;
    expect(made.name).toBe('beng'); expect(made.mailProblem).toMatch(/could not be sent/); expect(made.mail).toBeUndefined();
    expect((await browser()('/forgot', { email: 'a@example.com' })).data).toEqual({ ok: true });
    delete env.EMAIL;
    expect((await me('/email', { email: 'a@example.com', password })).status).toBe(503);
    expect((await browser()('/forgot', { email: 'a@example.com' })).status).toBe(503);
    expect((await browser()('/register', { name: 'other', password })).status).toBe(200);
  });

  it('shows a public profile to anyone, and a hidden one only to its owner', async () => {
    const me = browser(), stranger = browser('6.6.6.6');
    await me('/register', { name: 'Beng', password });
    await me('/save', { changes: { [PROFILE_KEY]: { value: JSON.stringify({ xp: 800.7, rankSet: 'field', credits: 99, owned: ['secret'] }), base: 0 } } });
    const card = (await stranger('/profile?name=BENG')).data;
    expect(card).toEqual({ name: 'Beng', joined: expect.any(Number), xp: 800, rankSet: 'field', own: false, hidden: false, signedIn: false, relation: 'none' });
    expect((await stranger('/profile?name=nobody')).status).toBe(404);
    expect((await stranger('/profile', { public: false })).status).toBe(401);
    expect((await me('/profile', { public: false })).data.profilePublic).toBe(false);
    expect((await stranger('/profile?name=beng')).data).toEqual((await stranger('/profile?name=nobody')).data);
    expect((await me('/profile?name=beng')).data).toMatchObject({ own: true, hidden: true, xp: 800 });
    expect((await me('/profile', { public: true })).data.profilePublic).toBe(true);
    expect((await stranger('/profile?name=beng')).status).toBe(200);
  });

  it('tells the rest of the Worker which account a request is signed in to', async () => {
    let cookie = '';
    const made = await handleAccounts(new Request(`${origin}/api/account/register`, { method: 'POST', headers: { Origin: origin }, body: JSON.stringify({ name: 'Beng', password }) }), env);
    cookie = made.headers.get('Set-Cookie')!.split(';')[0];
    expect(await sessionAccount(new Request(`${origin}/api/rooms`, { headers: { Cookie: cookie } }), env)).toBe('Beng');
    expect(await sessionAccount(new Request(`${origin}/api/rooms`, { headers: { Cookie: `bp_session=${'0'.repeat(64)}` } }), env)).toBeNull();
    expect(await sessionAccount(new Request(`${origin}/api/rooms`), env)).toBeNull();
  });

  it('makes friends by request and answer, and undoes it from either side', async () => {
    const a = browser(), b = browser('2.2.2.2'), lists = { friends: [], incoming: [], outgoing: [], blocked: [] };
    await a('/register', { name: 'Ah_Beng', password }); await b('/register', { name: 'Mei', password });
    expect((await browser()('/friends')).status).toBe(401);
    expect((await a('/friends')).data).toEqual(lists);
    expect((await a('/friends', { name: 'nobody', action: 'add' })).status).toBe(404);
    expect((await a('/friends', { name: 'ah_beng', action: 'add' })).status).toBe(404);
    expect((await a('/friends', { name: 'mei', action: 'dance' })).status).toBe(409);
    expect((await a('/friends', { name: 'MEI', action: 'add' })).data).toEqual({ ...lists, outgoing: ['Mei'] });
    expect((await a('/friends', { name: 'mei', action: 'add' })).data.outgoing).toEqual(['Mei']);
    expect((await b('/')).data.friendRequests).toBe(1);
    expect((await b('/friends')).data).toEqual({ ...lists, incoming: ['Ah_Beng'] });
    expect((await b('/profile?name=ah_beng')).data).toMatchObject({ signedIn: true, relation: 'incoming' });
    expect((await a('/profile?name=mei')).data.relation).toBe('outgoing');
    // Asking back is the answer.
    expect((await b('/friends', { name: 'ah_beng', action: 'add' })).data).toEqual({ ...lists, friends: ['Ah_Beng'] });
    expect((await a('/friends')).data).toEqual({ ...lists, friends: ['Mei'] });
    expect((await b('/')).data.friendRequests).toBe(0);
    // A friend sees a profile hidden from everyone else.
    await a('/profile', { public: false });
    expect((await b('/profile?name=ah_beng')).data).toMatchObject({ relation: 'friend', hidden: true });
    expect((await browser('7.7.7.7')('/profile?name=ah_beng')).status).toBe(404);
    expect((await b('/friends', { name: 'ah_beng', action: 'remove' })).data).toEqual(lists);
    expect((await a('/friends')).data).toEqual(lists);
    expect((await b('/profile?name=ah_beng')).status).toBe(404);
    // Declining, and cancelling.
    await a('/friends', { name: 'mei', action: 'add' });
    expect((await b('/friends', { name: 'ah_beng', action: 'remove' })).data).toEqual(lists);
    await a('/friends', { name: 'mei', action: 'add' });
    expect((await a('/friends', { name: 'mei', action: 'remove' })).data).toEqual(lists);
    expect((await b('/friends')).data).toEqual(lists);
  });

  it('blocks a player without telling them, and forgets relations with a deleted account', async () => {
    const a = browser(), b = browser('2.2.2.2'), lists = { friends: [], incoming: [], outgoing: [], blocked: [] };
    await a('/register', { name: 'beng', password }); await b('/register', { name: 'mei', password });
    await a('/friends', { name: 'mei', action: 'add' }); await b('/friends', { name: 'beng', action: 'add' });
    expect((await b('/friends', { name: 'beng', action: 'block' })).data).toEqual({ ...lists, blocked: ['beng'] });
    expect((await a('/friends')).data).toEqual(lists);
    // To the blocked player the other has vanished, and a request seems to go out.
    expect((await a('/profile?name=mei')).status).toBe(404);
    expect((await a('/friends', { name: 'mei', action: 'add' })).data.outgoing).toEqual(['mei']);
    expect((await a('/friends')).data).toEqual(lists);
    expect((await b('/friends')).data).toEqual({ ...lists, blocked: ['beng'] });
    expect((await b('/profile?name=beng')).data.relation).toBe('blocked');
    expect((await b('/friends', { name: 'beng', action: 'add' })).status).toBe(409);
    // Removing from the blocked side does not lift the block.
    await a('/friends', { name: 'mei', action: 'remove' });
    expect((await b('/friends')).data.blocked).toEqual(['beng']);
    expect((await b('/friends', { name: 'beng', action: 'unblock' })).data).toEqual(lists);
    await a('/friends', { name: 'mei', action: 'add' });
    expect((await b('/friends')).data.incoming).toEqual(['beng']);
    await a('/delete', { password });
    expect((await b('/friends')).data).toEqual(lists);
    expect(db.prepare('SELECT COUNT(*) AS n FROM relations').get()).toEqual({ n: 0 });
  });
});
