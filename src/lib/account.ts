/**
 * The signed-in account, as this browser knows it (docs/ACCOUNTS.md).
 *
 * The game always plays from local storage. Signed in, this module copies the
 * keys in `SAVE_KEYS` to the account and back:
 *
 * - Account values are written into local storage only before the app renders
 *   (`bootAccount`), because the running game holds its save in memory and
 *   would write a stale copy back over them, even while the page unloads. A
 *   flow that needs them (signing in, choosing the account's save) records
 *   that in `take` and reloads.
 * - While playing, local changes are sent up. If the account turns out to hold
 *   something newer from another device, nothing is overwritten on either side
 *   and `stale` asks the player to choose.
 */
import { useSyncExternalStore } from 'react';
import { accountName, localChanged, planSync, PROFILE_KEY, SAVE_KEYS, saveHash, type Prefer, type RemoteEntry, type SyncBase } from './account-save';
import { REVIEW_ACCESS_KEY, validReviewToken } from './level-review-cloud';
import { IS_STATIC_SITE } from './deployment';

export const ACCOUNT_KEY = 'blockplay.account.v1';
interface Stored {
  name: string; base: Record<string, SyncBase>; dirty: Record<string, number>;
  /** Signed in, but which save continues has not been settled yet. */
  ask?: boolean;
  /** The next load takes the account's values wherever both sides changed. */
  take?: boolean;
  /** Level-review access came with the account, and leaves with it. */
  review?: boolean;
}
export interface AccountState {
  available: boolean; name: string | null; busy: boolean; problem: string;
  /** This browser and the account both hold progress: the two saved profiles, for the player to pick from. */
  choice: { local: string | null; remote: string | null } | null;
  /** The account holds something newer than this page loaded. */
  stale: boolean;
  savedAt: number | null;
  /** The account holds level-review access; `reviewKey` is that access. */
  review: boolean; reviewKey: string;
  /** The confirmed recovery address, as a hint (`s•••@example.com`), and one still waiting for its link. */
  email: string | null; emailPending: string | null;
  /** A link from a mail opened this page: a password to choose, or an address to confirm. */
  link: { kind: 'reset' | 'email'; token: string } | null;
  /** Something that went well and is worth saying once. */
  notice: string;
  /** Other players may open this account's profile. */
  profilePublic: boolean;
  /** The player whose profile is open, by name. */
  viewing: string | null;
  /** Friend requests waiting for an answer. */
  friendRequests: number;
  /** The friends lists, once asked for. */
  friends: FriendLists | null;
}
export interface FriendLists { friends: string[]; incoming: string[]; outgoing: string[]; blocked: string[] }
export type FriendAction = 'add' | 'remove' | 'block' | 'unblock';
export type Relation = 'none' | 'self' | 'friend' | 'incoming' | 'outgoing' | 'blocked';
/** What anyone may see of a player. `xp` is what their own browser saved, not a verified record. */
export interface PlayerCard { name: string; joined: number; xp: number; rankSet: string; own: boolean; hidden: boolean; signedIn: boolean; relation: Relation }

let state: AccountState = { available: !IS_STATIC_SITE, name: null, busy: false, problem: '', choice: null, stale: false, savedAt: null, review: false, reviewKey: '', email: null, emailPending: null, link: null, notice: '', profilePublic: true, viewing: null, friendRequests: 0, friends: null };
const listeners = new Set<() => void>();
function set(patch: Partial<AccountState>) { state = { ...state, ...patch }; for (const listener of listeners) listener(); }
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const useAccount = () => useSyncExternalStore(subscribe, () => state, () => state);
export const accountState = () => state;

const get = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
function readStored(): Stored | null {
  try {
    const value = JSON.parse(get(ACCOUNT_KEY) ?? 'null');
    return value && typeof value.name === 'string' ? { name: value.name, base: value.base ?? {}, dirty: value.dirty ?? {}, ask: value.ask === true, take: value.take === true, review: value.review === true } : null;
  } catch { return null; }
}
function writeStored(stored: Stored | null) {
  try { if (stored) localStorage.setItem(ACCOUNT_KEY, JSON.stringify(stored)); else localStorage.removeItem(ACCOUNT_KEY); } catch { /* Without storage there is nothing to carry either. */ }
}
const readLocal = () => Object.fromEntries(SAVE_KEYS.map(key => [key, get(key)])) as Record<string, string | null>;

export class AccountError extends Error { constructor(message: string, public status: number) { super(message); } }
async function api(path: string, body?: unknown, keepalive = false) {
  let response: Response;
  try {
    response = await fetch('/api/account' + path, { method: body === undefined ? 'GET' : 'POST', cache: 'no-store', credentials: 'same-origin', keepalive,
      ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) });
  } catch { throw new AccountError('Could not reach the account server. Your progress is still saved in this browser.', 0); }
  let data: Record<string, unknown> = {};
  try { data = await response.json(); } catch { /* Keep the bounded fallback below. */ }
  if (!response.ok) throw new AccountError(typeof data.error === 'string' ? data.error : 'The account server is unavailable. Your progress is still saved in this browser.', response.status);
  return data;
}
function remoteKeys(value: unknown) {
  const keys: Record<string, RemoteEntry> = {};
  if (value && typeof value === 'object') for (const [key, entry] of Object.entries(value as Record<string, RemoteEntry>)) {
    if (entry && typeof entry.value === 'string' && Number.isSafeInteger(entry.rev) && Number.isFinite(entry.at)) keys[key] = { value: entry.value, rev: entry.rev, at: entry.at };
  }
  return keys;
}

/** Stop using the account in this browser. The local save is left exactly as it is. */
function forget(problem = '') {
  const stored = readStored();
  if (stored?.review) try { localStorage.removeItem(REVIEW_ACCESS_KEY); } catch { /* Nothing saved to remove. */ }
  writeStored(null);
  set({ name: null, choice: null, stale: false, savedAt: null, review: false, reviewKey: '', email: null, emailPending: null, friendRequests: 0, friends: null, problem });
}
function failed(error: unknown) {
  if (error instanceof AccountError && error.status === 401 && state.name) forget('You were signed out. Sign in again to keep saving to your account.');
  else set({ problem: error instanceof Error ? error.message : 'The account server is unavailable.' });
}
const hint = (value: unknown) => typeof value === 'string' && value ? value : null;
/** Take what a reply says about the account itself: its recovery address and its review access. */
function adopt(data: Record<string, unknown>) {
  if ('email' in data) set({ email: hint(data.email), emailPending: hint(data.emailPending) });
  if (typeof data.profilePublic === 'boolean') set({ profilePublic: data.profilePublic });
  if (Number.isSafeInteger(data.friendRequests)) set({ friendRequests: data.friendRequests as number });
  if (typeof data.mailProblem === 'string') set({ problem: data.mailProblem });
  if ('reviewKey' in data) adoptReview(data.reviewKey);
}
function adoptReview(reviewKey: unknown) {
  const stored = readStored(); if (!stored) return;
  const held = typeof reviewKey === 'string' && validReviewToken(reviewKey);
  if (held) try { if (localStorage.getItem(REVIEW_ACCESS_KEY) !== reviewKey) localStorage.setItem(REVIEW_ACCESS_KEY, reviewKey); } catch { /* The board stays browser-only. */ }
  if (!!stored.review !== held) writeStored({ ...stored, review: held });
  set({ review: held, reviewKey: held ? reviewKey : '' });
}

/** A profile nobody has played on: taking the account's save over it loses nothing. */
function untouched(raw: string | null) {
  if (!raw) return true;
  try { return !(JSON.parse(raw).xp > 0); } catch { return true; }
}
/** When this page last saw each key's unsent value, so a change is timed from its latest edit. */
const seen = new Map<string, string>();
function markDirty(stored: Stored, local: Record<string, string | null>, now = Date.now()) {
  let marked = false;
  for (const key of SAVE_KEYS) {
    const value = local[key];
    if (!localChanged(value, stored.base[key])) continue;
    const hash = saveHash(value!);
    if (seen.get(key) !== hash || !stored.dirty[key]) { seen.set(key, hash); stored.dirty[key] = now; marked = true; }
  }
  return marked;
}
function recordSaved(stored: Stored, sent: Record<string, { value: string }>, saved: unknown) {
  for (const [key, entry] of Object.entries((saved ?? {}) as Record<string, { rev: number }>)) {
    if (!sent[key] || !Number.isSafeInteger(entry?.rev)) continue;
    stored.base[key] = { rev: entry.rev, hash: saveHash(sent[key].value) }; delete stored.dirty[key];
  }
}

/**
 * Read the account's save and settle every key. Only the boot passes
 * `canApply`; elsewhere account values wait (`pending`) for the next load.
 */
async function fullSync(prefer: Prefer, canApply: () => boolean = () => false) {
  const data = await api('/save'), remote = remoteKeys(data.keys);
  adopt(data);
  const stored = readStored(); if (!stored) return { pending: false };
  const local = readLocal(), plan = planSync(local, stored, remote, prefer);
  if (plan.conflicts.length) {
    writeStored({ ...stored, ask: true });
    set({ choice: { local: local[PROFILE_KEY], remote: remote[PROFILE_KEY]?.value ?? null } });
    return { pending: false };
  }
  let stale = false;
  const pulls = Object.entries(plan.pull);
  if (pulls.length && !canApply()) stale = true;
  else for (const [key, entry] of pulls) {
    try { localStorage.setItem(key, entry.value); } catch { continue; }
    stored.base[key] = { rev: entry.rev, hash: saveHash(entry.value) }; delete stored.dirty[key];
  }
  for (const [key, base] of Object.entries(plan.settled)) { stored.base[key] = base; delete stored.dirty[key]; }
  stored.ask = false; stored.take = false; writeStored(stored);
  if (Object.keys(plan.push).length) {
    const result = await api('/save', { changes: plan.push });
    const after = readStored() ?? stored; recordSaved(after, plan.push, result.saved); writeStored(after);
    if (Object.keys((result.conflicts ?? {}) as object).length) stale = true;
  }
  set({ choice: null, stale, savedAt: Date.now() });
  return { pending: stale };
}

/** Send what changed here since the last agreement. Never writes into this browser. */
async function pushLocal(keepalive = false) {
  const stored = readStored(); if (!stored || !state.name) return;
  const local = readLocal();
  if (markDirty(stored, local)) writeStored(stored);
  if (stored.ask || state.stale || state.choice) return;
  const changes: Record<string, { value: string; base: number }> = {};
  for (const key of SAVE_KEYS) if (localChanged(local[key], stored.base[key])) changes[key] = { value: local[key]!, base: stored.base[key]?.rev ?? 0 };
  if (!Object.keys(changes).length) return;
  const result = await api('/save', { changes }, keepalive);
  const after = readStored(); if (!after) return;
  recordSaved(after, changes, result.saved); writeStored(after);
  set({ savedAt: Date.now(), problem: '', ...(Object.keys((result.conflicts ?? {}) as object).length ? { stale: true } : {}) });
}
/** Notice a newer save made on another device, without touching this one. */
async function checkRemote() {
  const data = await api('/save'), stored = readStored(); if (!stored) return;
  adopt(data);
  const plan = planSync(readLocal(), stored, remoteKeys(data.keys), 'ask');
  if (Object.keys(plan.pull).length || plan.conflicts.length) set({ stale: true });
}

const settle = (stored: Stored): Prefer => stored.take ? 'remote' : stored.ask ? (untouched(get(PROFILE_KEY)) ? 'remote' : 'ask') : 'newest';

/**
 * Before the first render: bring a signed-in browser up to date with its
 * account. Signed out it resolves at once. A slow network stops holding the
 * game back after `timeoutMs`; what arrives later waits for the next load.
 */
export function bootAccount(timeoutMs = 2500): Promise<void> {
  const stored = IS_STATIC_SITE ? null : readStored();
  // A link from a recovery mail. The token leaves the address bar at once.
  const link = IS_STATIC_SITE ? null : /^#account-(reset|email)=([a-f0-9]{64})$/.exec(window.location.hash);
  if (link) {
    set({ link: { kind: link[1] as 'reset' | 'email', token: link[2] } });
    try { window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search); } catch { /* It stays in the bar; it is single-use. */ }
  }
  // A shared profile link: `/?player=name`.
  const shared = IS_STATIC_SITE ? '' : accountName(new URLSearchParams(window.location.search).get('player'));
  if (shared) set({ viewing: shared });
  if (!stored) return Promise.resolve();
  set({ name: stored.name, review: !!stored.review, reviewKey: stored.review ? get(REVIEW_ACCESS_KEY) ?? '' : '' });
  let booting = true;
  const work = fullSync(settle(stored), () => booting).then(() => {}, failed);
  return Promise.race([work, new Promise<void>(resolve => setTimeout(resolve, timeoutMs))]).then(() => { booting = false; });
}

/** Keep the account's copy current while the page is open. */
export function startAccountSync() {
  if (IS_STATIC_SITE) return;
  let checked = Date.now();
  const quiet = () => { /* The next tick or load retries. */ };
  window.setInterval(() => { if (document.visibilityState === 'visible' && state.name) void pushLocal().catch(failed); }, 30_000);
  document.addEventListener('visibilitychange', () => {
    if (!state.name) return;
    if (document.visibilityState === 'hidden') void pushLocal(true).catch(quiet);
    else if (!state.choice && !state.stale && Date.now() - checked > 60_000) { checked = Date.now(); void checkRemote().catch(failed); }
  });
  window.addEventListener('pagehide', () => { if (state.name) void pushLocal(true).catch(quiet); });
  if (state.link?.kind === 'email') void confirmEmail(state.link.token);
  // Signing in or out in another tab of this browser.
  window.addEventListener('storage', event => {
    if (event.key !== ACCOUNT_KEY) return;
    const stored = readStored();
    if (stored?.name !== state.name) set({ name: stored?.name ?? null, review: !!stored?.review, choice: null, stale: false, problem: '' });
  });
}

function takeOnReload() {
  const stored = readStored(); if (!stored) return;
  writeStored({ ...stored, ask: false, take: true });
  window.location.reload();
}
async function busy<T>(work: () => Promise<T>): Promise<T | undefined> {
  set({ busy: true, problem: '', notice: '' });
  try { return await work(); } catch (error) { failed(error); return undefined; } finally { set({ busy: false }); }
}
/** Sign in, or create the account. A new account takes this browser's save as its own. */
export function signIn(name: string, password: string, create: boolean, email = '') {
  return busy(() => enter(create ? '/register' : '/login', { name, password, ...(create && email.trim() ? { email } : {}) }, create));
}
async function enter(path: string, body: unknown, create: boolean) {
  const data = await api(path, body);
  const stored: Stored = { name: String(data.name), base: {}, dirty: {}, ask: !create };
  writeStored(stored); set({ name: stored.name, stale: false, choice: null });
  adopt(data);
  const { pending } = await fullSync(create ? 'local' : settle(stored));
  if (pending) takeOnReload();
  return true;
}
/** Set the recovery address (a confirmation link is mailed to it), or remove it with `null`. */
export function setEmail(email: string | null, password: string) {
  return busy(async () => {
    const data = await api('/email', { email, password }); adopt(data);
    set({ notice: data.emailPending ? `A confirmation link is on its way to ${data.emailPending}. The address counts once you open it.` : email ? 'That is already your recovery address.' : 'Recovery address removed.' });
    return true;
  });
}
/** Ask for a reset link. The answer is the same whether or not an account uses the address. */
export function forgotPassword(email: string) {
  return busy(async () => { await api('/forgot', { email }); set({ notice: 'If an account has that confirmed recovery address, a reset link is on its way. It works for an hour.' }); return true; });
}
/** Choose a new password with the link from a reset mail. This browser is then signed in, like any other sign-in. */
export function resetPassword(password: string) {
  return busy(async () => {
    const link = state.link; if (!link) return false;
    await enter('/reset', { token: link.token, password }, false);
    set({ link: null, notice: 'Password changed. Every other device needs to sign in again.' });
    return true;
  });
}
async function confirmEmail(token: string) {
  try {
    const data = await api('/email/confirm', { token });
    set({ link: null, notice: `${data.email} is now the recovery address for ${data.name}.`, ...(state.name ? { email: hint(data.email), emailPending: null } : {}) });
  } catch (error) { set({ link: null, notice: error instanceof Error ? error.message : 'That link did not work.' }); }
}
export const dismissAccountNotice = () => set({ link: null, notice: '' });
/** Settle which save continues: the account's, or this browser's. */
export function chooseSave(which: 'local' | 'remote') {
  return busy(async () => {
    if (which === 'remote' || (await fullSync('local')).pending) takeOnReload();
    return true;
  });
}
export function syncNow() { return busy(async () => { await pushLocal(); await checkRemote(); return true; }); }
export function signOut() {
  return busy(async () => {
    try { await pushLocal(); } catch { /* Signing out must work offline too. */ }
    try { await api('/logout', {}); } catch { /* The cookie expires on its own; this browser forgets either way. */ }
    forget(); return true;
  });
}
export function changePassword(password: string, next: string) { return busy(async () => { await api('/password', { password, next }); return true; }); }
export function deleteAccount(password: string) { return busy(async () => { await api('/delete', { password }); forget(); return true; }); }
export async function detachReview() {
  if (!state.name) return;
  try { adoptReview((await api('/review-key', { key: null })).reviewKey); } catch { /* It stays on the account until this succeeds. */ }
}
/** Save a working level-review key on the account, so signing in connects any browser. */
export async function attachReview(key: string) {
  if (!state.name || !validReviewToken(key)) return;
  try { adoptReview((await api('/review-key', { key })).reviewKey); } catch { /* The board works from this browser regardless. */ }
}

/** Let other players open this account's profile, or hide it from them. */
export function setProfilePublic(open: boolean) { return busy(async () => { adopt(await api('/profile', { public: open })); return true; }); }
/** Open a player's profile over whatever screen is showing, or close it with `null`. */
export function viewProfile(name: string | null) {
  const wanted = name === null ? null : accountName(name);
  if (wanted === '') return false;
  set({ viewing: wanted });
  // A link that opened a profile should not reopen it on the next reload.
  if (wanted === null && new URLSearchParams(window.location.search).has('player')) try {
    const url = new URL(window.location.href); url.searchParams.delete('player');
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  } catch { /* The link stays as it is. */ }
  return true;
}
export async function fetchProfile(name: string): Promise<PlayerCard> {
  const data = await api(`/profile?name=${encodeURIComponent(name)}`);
  return { name: String(data.name), joined: Number(data.joined) || 0, xp: Number(data.xp) || 0, rankSet: String(data.rankSet ?? ''), own: data.own === true, hidden: data.hidden === true,
    signedIn: data.signedIn === true, relation: (['self', 'friend', 'incoming', 'outgoing', 'blocked'] as const).find(kind => kind === data.relation) ?? 'none' };
}

const names = (value: unknown) => Array.isArray(value) ? value.filter((name): name is string => typeof name === 'string') : [];
function adoptFriends(data: Record<string, unknown>) {
  const friends = { friends: names(data.friends), incoming: names(data.incoming), outgoing: names(data.outgoing), blocked: names(data.blocked) };
  set({ friends, friendRequests: friends.incoming.length });
}
/** Read the friends lists. Quiet on failure: the lists simply stay as they were. */
export async function loadFriends() {
  if (!state.name) return;
  try { adoptFriends(await api('/friends')); } catch (error) { if (error instanceof AccountError && error.status === 401) failed(error); }
}
/** Ask, accept (`add`), decline, cancel or unfriend (`remove`), block or unblock a player by name. */
export function friendAction(name: string, action: FriendAction) {
  return busy(async () => { adoptFriends(await api('/friends', { name, action })); return true; });
}

/** Signed-in players met in online rooms, newest first. Kept in this browser only. */
export const RECENT_PLAYERS_KEY = 'blockplay.recent-players.v1';
export function recentPlayers(): string[] {
  try { const value = JSON.parse(get(RECENT_PLAYERS_KEY) ?? '[]'); return Array.isArray(value) ? value.filter(name => typeof name === 'string' && accountName(name)).slice(0, 20) : []; } catch { return []; }
}
export function rememberPlayers(met: string[]) {
  const mine = accountName(state.name), fresh = met.filter(name => accountName(name) && accountName(name) !== mine);
  if (!fresh.length) return;
  const seen = new Set(fresh.map(accountName));
  try { localStorage.setItem(RECENT_PLAYERS_KEY, JSON.stringify([...fresh, ...recentPlayers().filter(name => !seen.has(accountName(name)))].slice(0, 20))); } catch { /* Nothing to remember them in. */ }
}

/**
 * A guest is the account every browser starts with: the same save, kept in
 * local storage only, under a name of the player's choosing for online rooms.
 */
export const GUEST_NAME_KEY = 'blockplay.guest-name.v1';
const cleanGuest = (value: string) => value.replace(/[\x00-\x1f\x7f]/g, '').trim().slice(0, 20);
export function guestName() { return cleanGuest(get(GUEST_NAME_KEY) ?? ''); }
export function setGuestName(value: string) {
  try { const name = cleanGuest(value); if (name) localStorage.setItem(GUEST_NAME_KEY, name); else localStorage.removeItem(GUEST_NAME_KEY); } catch { /* It lasts for this visit. */ }
  set({});
}
/** Who is playing: the signed-in account, or this browser's guest. */
export function usePlayer() {
  const account = useAccount();
  return account.name ? { guest: false as const, name: account.name } : { guest: true as const, name: guestName() || 'Guest' };
}
