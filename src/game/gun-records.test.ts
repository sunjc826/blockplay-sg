import { afterEach, expect, it, vi } from 'vitest';
import { SAVE_KEYS } from '../lib/account-save';
import type { ArenaActor, ArenaFeed } from './arena-rules';
import { GUN_RECORDS_KEY, addGunRecords, gunAccuracy, gunFrame, gunHeadshotShare, normalizeGunRecords } from './gun-records';

const actor = (more: Partial<ArenaActor> = {}) => ({ id: 'me', x: 0, y: 0, z: 0, shots: 0, alive: true, ...more }) as ArenaActor;
const kill = (more: Partial<ArenaFeed> = {}): ArenaFeed => ({ id: '1', text: 'a eliminated b', killerId: 'me', victimId: 'b', gun: 'sar-issued', ...more });
const frame = (more: Partial<Parameters<typeof gunFrame>[0]> = {}) => gunFrame({ self: actor(), previous: actor(), gun: 'sar-issued', actors: [actor({ id: 'b', x: 30, z: 40 })], hit: null, feed: [], ...more });
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

it('counts a kill for the gun that fired it, not the one in hand', () => {
  expect(frame({ gun: 'p30-issued', feed: [kill({ headshot: true })] })).toEqual({ 'sar-issued': { kills: 1, headshots: 1, longest: 50, fired: 0, landed: 0 } });
});
it('leaves out other people’s kills, your own death, and whatever no gun did', () => {
  expect(frame({ feed: [kill({ killerId: 'b', victimId: 'me' }), kill({ victimId: 'me' }), kill({ gun: undefined, cause: 'Knife' }), kill({ gun: 'no-such-gun' })] })).toEqual({});
});
it('counts rounds fired and landed on foot, and not when a new match starts the count again', () => {
  const hit = { hitId: 'b', killed: false, damage: 20 };
  expect(frame({ self: actor({ shots: 5 }), previous: actor({ shots: 3 }), hit })['sar-issued']).toMatchObject({ fired: 2, landed: 1 });
  expect(frame({ self: actor({ shots: 0 }), previous: actor({ shots: 90 }) })).toEqual({});
  expect(frame({ self: actor({ shots: 5, vehicle: 'car' }), previous: actor({ shots: 3 }), hit })).toEqual({});
});
it('adds up, keeping the farthest', () => {
  const sum = addGunRecords({ 'sar-issued': { kills: 3, headshots: 1, longest: 80, fired: 40, landed: 10 } }, { 'sar-issued': { kills: 1, headshots: 0, longest: 50, fired: 10, landed: 5 } })['sar-issued'];
  expect(sum).toEqual({ kills: 4, headshots: 1, longest: 80, fired: 50, landed: 15 });
  expect(gunAccuracy(sum)).toBe(30); expect(gunHeadshotShare(sum)).toBe(25);
});
it('drops what does not belong when reading a save', () => {
  expect(normalizeGunRecords({ 'sar-issued': { kills: 2, headshots: 9, longest: 1e9, fired: -4, landed: 3 }, nonsense: { kills: 5 }, 'plate-durian': { kills: 5 } })).toEqual({ 'sar-issued': { kills: 2, headshots: 2, longest: 2000, fired: 0, landed: 0 } });
  expect(normalizeGunRecords('no')).toEqual({});
});
it('is kept after a reload, and carried by the account', async () => {
  const store = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } });
  vi.resetModules(); const first = await import('./gun-records');
  first.recordGunFrame({ self: actor({ shots: 2 }), previous: actor(), gun: 'sar-issued', actors: [], hit: null, feed: [] });
  expect(store.size).toBe(0); // Rounds alone wait for a kill, a death or the end.
  first.recordGunFrame({ self: actor({ shots: 2 }), previous: actor({ shots: 2 }), gun: 'sar-issued', actors: [], hit: null, feed: [kill()] });
  vi.resetModules(); expect((await import('./gun-records')).getGunRecords()['sar-issued']).toMatchObject({ kills: 1, fired: 2 });
  expect(SAVE_KEYS).toContain(GUN_RECORDS_KEY);
});
