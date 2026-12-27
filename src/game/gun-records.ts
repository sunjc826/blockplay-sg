/**
 * What the player has done with each gun: kills, how many to the head, the farthest, and rounds fired and landed. One
 * record for every gun in the catalog, so two builds of the SAR 21 keep their own. Kept in this browser and carried by
 * the account (`SAVE_KEYS`), like the rating.
 */
import { useSyncExternalStore } from 'react';
import type { ArenaActor, ArenaFeed, ArenaShot } from './arena-rules';
import { itemById } from './armory-catalog';
import { isLauncherMode } from './weapon-modes';

export interface GunRecord { kills: number; headshots: number; /** Metres. */ longest: number; fired: number; landed: number }
export type GunRecords = Record<string, GunRecord>;
export const emptyGunRecord = (): GunRecord => ({ kills: 0, headshots: 0, longest: 0, fired: 0, landed: 0 });
const FIELDS = ['kills', 'headshots', 'longest', 'fired', 'landed'] as const;
/** Farther than any two people in one map. */
const FARTHEST = 2000;

const isGun = (id: string) => { const item = itemById(id); return item?.category === 'weapon' && item.family !== undefined && !isLauncherMode(item.family); };
/** Records with everything unexpected dropped: storage and the account are both read through this. */
export function normalizeGunRecords(value: unknown): GunRecords {
  const records: GunRecords = {};
  if (!value || typeof value !== 'object') return records;
  for (const [id, saved] of Object.entries(value as Record<string, unknown>)) {
    if (!isGun(id) || !saved || typeof saved !== 'object') continue;
    const record = emptyGunRecord();
    for (const field of FIELDS) { const n = (saved as Record<string, unknown>)[field]; if (typeof n === 'number' && Number.isFinite(n) && n > 0) record[field] = Math.min(field === 'longest' ? FARTHEST : Number.MAX_SAFE_INTEGER, Math.floor(n)); }
    record.headshots = Math.min(record.headshots, record.kills); record.landed = Math.min(record.landed, record.fired);
    if (record.kills || record.fired) records[id] = record;
  }
  return records;
}
/** Percent, or null before there is anything to divide. */
export const gunAccuracy = (record: GunRecord) => record.fired ? Math.min(100, Math.round(record.landed / record.fired * 100)) : null;
export const gunHeadshotShare = (record: GunRecord) => record.kills ? Math.round(record.headshots / record.kills * 100) : null;

export interface GunFrame { self: ArenaActor; previous: ArenaActor | null; /** The gun in hand; nothing in a vehicle or with the knife. */ gun: string | undefined; actors: readonly ArenaActor[]; hit: ArenaShot | null; feed: readonly ArenaFeed[] }
/** Reads one frame of what the match publishes, the same for a host and a guest, and says what it adds to which gun. */
export function gunFrame({ self, previous, gun, actors, hit, feed }: GunFrame): GunRecords {
  const more: GunRecords = {}, of = (id: string) => more[id] ??= emptyGunRecord();
  const fired = previous ? self.shots - previous.shots : 0;
  // A new match starts the count again, which is no round fired.
  if (gun && isGun(gun) && !self.vehicle) { if (fired > 0) of(gun).fired += fired; if (hit?.hitId) of(gun).landed++; }
  for (const event of feed) {
    if (event.killerId !== self.id || !event.victimId || event.victimId === self.id || !event.gun || !isGun(event.gun)) continue;
    const victim = actors.find(actor => actor.id === event.victimId), record = of(event.gun);
    record.kills++; if (event.headshot) record.headshots++;
    if (victim) record.longest = Math.max(record.longest, Math.round(Math.hypot(victim.x - self.x, victim.y - self.y, victim.z - self.z)));
  }
  return more;
}
export function addGunRecords(into: GunRecords, more: GunRecords): GunRecords {
  const sum = { ...into };
  for (const [id, record] of Object.entries(more)) {
    const total = { ...(sum[id] ?? emptyGunRecord()) };
    for (const field of FIELDS) total[field] = field === 'longest' ? Math.max(total.longest, record.longest) : total[field] + record[field];
    sum[id] = total;
  }
  return sum;
}

export const GUN_RECORDS_KEY = 'blockplay-sg-gun-records-v1';
const listeners = new Set<() => void>();
let current: GunRecords | undefined, unsaved = false;
export function getGunRecords(): GunRecords {
  if (!current) {
    try { const saved = localStorage.getItem(GUN_RECORDS_KEY); current = normalizeGunRecords(saved ? JSON.parse(saved) : undefined); }
    catch { current = {}; }
  }
  return current;
}
/** Adds a frame's worth. Rounds alone wait in memory; a kill is written down, and so is whatever `saveGunRecords` finds waiting. */
export function recordGunFrame(frame: GunFrame) {
  const more = gunFrame(frame), all = Object.values(more);
  if (!all.length) return;
  current = addGunRecords(getGunRecords(), more); unsaved = true;
  if (all.some(record => record.kills)) saveGunRecords();
}
export function saveGunRecords() {
  if (!unsaved || !current) return;
  unsaved = false;
  try { localStorage.setItem(GUN_RECORDS_KEY, JSON.stringify(normalizeGunRecords(current))); } catch { /* Keep this session's count when storage is blocked. */ }
  listeners.forEach(listener => listener());
}
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const useGunRecords = () => useSyncExternalStore(subscribe, getGunRecords, getGunRecords);
