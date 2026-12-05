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
import { localChanged, planSync, PROFILE_KEY, SAVE_KEYS, saveHash, type Prefer, type RemoteEntry, type SyncBase } from './account-save';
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
}

let state: AccountState = { available: !IS_STATIC_SITE, name: null, busy: false, problem: '', choice: null, stale: false, savedAt: null, review: false, reviewKey: '' };
const listeners = new Set<() => void>();
function set(patch: Partial<AccountState>) { state = { ...state, ...patch }; for (const listener of listeners) listener(); }
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const useAccount = () => useSyncExternalStore(subscribe, () => state);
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
  set({ name: null, choice: null, stale: false, savedAt: null, review: false, reviewKey: '', problem });
}
function failed(error: unknown) {
  if (error instanceof AccountError && error.status === 401 && state.name) forget('You were signed out. Sign in again to keep saving to your account.');
  else set({ problem: error instanceof Error ? error.message : 'The account server is unavailable.' });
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
  adoptReview(data.reviewKey);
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
  set({ choice: null, stale, savedAt: Date.now(), problem: '' });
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
  adoptReview(data.reviewKey);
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
  set({ busy: true, problem: '' });
  try { return await work(); } catch (error) { failed(error); return undefined; } finally { set({ busy: false }); }
}
/** Sign in, or create the account. A new account takes this browser's save as its own. */
export function signIn(name: string, password: string, create: boolean) {
  return busy(async () => {
    const data = await api(create ? '/register' : '/login', { name, password });
    const stored: Stored = { name: String(data.name), base: {}, dirty: {}, ask: !create };
    writeStored(stored); set({ name: stored.name, stale: false, choice: null });
    adoptReview(data.reviewKey);
    const { pending } = await fullSync(create ? 'local' : settle(stored));
    if (pending) takeOnReload();
    return true;
  });
}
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
