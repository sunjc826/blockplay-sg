/**
 * What an account carries between devices, and how a browser's copy is
 * reconciled with the account's. Shared by the browser and the Worker.
 *
 * The browser's local storage stays the save the game plays from, signed in or
 * not. An account holds a copy of the keys below, each with a revision.
 */

/** Progress and preferences that follow the player. Device matters (graphics, performance, caches) stay local. */
export const SAVE_KEYS = [
  'blockplay.armory.v1',
  'blockplay.tutorial-complete',
  'blockplay-sg-player-rating-v1',
  'blockplay-sg-gun-records-v1',
  'blockplay-streak-loadouts',
  'blockplay.match-choice',
  'blockplay.menu.training',
  'blockplay.menu.world',
  'blockplay-sg-bot-difficulty-v1',
  'blockplay-sg-aim-assist-v1',
  'blockplay-sg-reload-style-v1',
  'blockplay-sg-hud-hints-v1',
  'blockplay-sg-haptics-v1',
  'blockplay-sg-hitmarker-sound-v1',
  'blockplay-sg-environment-v1',
  'blockplay-sg-effects-volume-v1',
  'blockplay-sg-menu-music-volume-v1',
  'blockplay-sg-voice-volume-v1',
  'blockplay-sg-cast-v1',
  'blockplay-sg-console-home-v1',
] as const;
export const PROFILE_KEY = 'blockplay.armory.v1';
/** Characters, per value. The largest key today is the console's home folder, capped at 64 KiB. */
export const MAX_SAVE_VALUE = 160_000;

export const NAME_RULE = '3 to 20 letters, digits, - or _, starting with a letter or digit';
/** The stored form of a name, or '' when it cannot be one. Names are compared without case. */
export function accountName(value: unknown) {
  const name = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return /^[a-z0-9][a-z0-9_-]{2,19}$/.test(name) ? name : '';
}
export const MIN_PASSWORD = 8, MAX_PASSWORD = 128;
export const validPassword = (value: unknown): value is string => typeof value === 'string' && value.length >= MIN_PASSWORD && value.length <= MAX_PASSWORD;

/** The stored form of a recovery address, or '' when it cannot be one. */
export function accountEmail(value: unknown) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '';
}
/** Enough of an address for its owner to recognise it: `s•••@example.com`. */
export const emailHint = (email: string) => `${email[0]}•••${email.slice(email.lastIndexOf('@'))}`;

export interface RemoteEntry { value: string; rev: number; at: number }
/** What this browser last agreed with the account for one key. */
export interface SyncBase { rev: number; hash: string }
export interface SyncState { base: Record<string, SyncBase>; dirty: Record<string, number> }
export type Prefer = 'newest' | 'local' | 'remote' | 'ask';
export interface SyncPlan {
  /** Account values to write into this browser. */
  pull: Record<string, RemoteEntry>;
  /** Browser values to send, each with the revision it replaces. */
  push: Record<string, { value: string; base: number }>;
  /** Keys both sides changed, left alone because the caller asked to be asked. */
  conflicts: string[];
  /** Keys already equal on both sides. */
  settled: Record<string, SyncBase>;
}

/** FNV-1a with the length: enough to notice that a value changed without keeping a second copy of it. */
export function saveHash(value: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) { h ^= value.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36) + '.' + value.length;
}

export const localChanged = (value: string | null, base: SyncBase | undefined) => value !== null && (!base || saveHash(value) !== base.hash);

/**
 * Decide, key by key, which side's value stands. A key changed on one side
 * moves to the other. A key changed on both goes by `prefer`: `newest`
 * compares when this browser first saw its change with when the account took
 * its value.
 */
export function planSync(local: Record<string, string | null>, state: SyncState, remote: Record<string, RemoteEntry>, prefer: Prefer): SyncPlan {
  const plan: SyncPlan = { pull: {}, push: {}, conflicts: [], settled: {} };
  for (const key of SAVE_KEYS) {
    const mine = local[key] ?? null, base = state.base[key], theirs = remote[key];
    if (theirs && mine === theirs.value) { plan.settled[key] = { rev: theirs.rev, hash: saveHash(mine) }; continue; }
    const changedHere = localChanged(mine, base) || mine !== null && !theirs, changedThere = !!theirs && (!base || theirs.rev !== base.rev || mine === null);
    if (changedHere && changedThere) {
      const keepMine = prefer === 'local' || prefer === 'newest' && (state.dirty[key] ?? 0) > theirs.at;
      if (prefer === 'ask') plan.conflicts.push(key);
      else if (keepMine) plan.push[key] = { value: mine!, base: theirs.rev };
      else plan.pull[key] = theirs;
    } else if (changedHere) plan.push[key] = { value: mine!, base: theirs?.rev ?? 0 };
    else if (changedThere) plan.pull[key] = theirs;
  }
  return plan;
}
