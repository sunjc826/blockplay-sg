import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import type { ArenaActor, ArenaFeed } from './arena-rules';
import { FPS_WEAPONS } from './fps-rules';
import { KILL_FEED, advanceKillFeed, feedRow, pruneKillFeed, visibleKillFeed } from './kill-feed';
import { isLauncherMode } from './weapon-modes';

const actors = [{ id: 'me', name: 'Operator' }, { id: 'a', name: 'Sgt Rahman', team: 'bravo' }] as ArenaActor[];
const kill = (id: number, killerId: string, victimId: string, more: Partial<ArenaFeed> = {}): ArenaFeed => ({ id: String(id), text: 'Pte Chua eliminated Cpl Goh', killerId, victimId, ...more });

it('says who, with what, whom, and marks what is about the player', () => {
  expect(feedRow(kill(1, 'a', 'me', { gun: 'mp5-crime', headshot: true }), actors, 'me', 3)).toMatchObject({ killer: { name: 'Sgt Rahman', side: 'bravo' }, victim: { name: 'Operator', self: true }, gun: 'mp5-crime', headshot: true, own: 'death', at: 3 });
  expect(feedRow(kill(1, 'me', 'a', { cause: 'Knife' }), actors, 'me', 0)).toMatchObject({ cause: 'Knife', own: 'kill' });
  // Both have left the match since.
  expect(feedRow(kill(1, 'gone', 'away'), actors, 'me', 0)).toMatchObject({ killer: { name: 'Pte Chua' }, victim: { name: 'Cpl Goh' } });
  expect(feedRow(kill(1, 'a', 'a'), actors, 'me', 0).killer).toBeUndefined();
  expect(feedRow({ id: '1', text: 'Operator joined' }, actors, 'me', 0).victim).toBeUndefined();
});

it('keeps a line up for its time however fast the host list turns over, and never brings one back', () => {
  let rows = advanceKillFeed([], [kill(1, 'a', 'me'), kill(2, 'me', 'a')], actors, 'me', 0);
  expect(advanceKillFeed(rows, [kill(1, 'a', 'me'), kill(2, 'me', 'a')], actors, 'me', 1)).toHaveLength(2);
  // Eight more have gone by on the host, and the player's own two are still here.
  const later = Array.from({ length: 2 }, (_, i) => kill(i + 9, 'b', 'c'));
  rows = pruneKillFeed(advanceKillFeed(rows, later, actors, 'me', 2), later, 2);
  expect(visibleKillFeed(rows, 2).map(row => row.id)).toEqual(['1', '2', '9', '10']);
  expect(visibleKillFeed(rows, 2 + KILL_FEED.seconds).map(row => row.id)).toEqual(['1', '2']);
  const past = 60; rows = pruneKillFeed(advanceKillFeed(rows, later, actors, 'me', past), later, past);
  expect(visibleKillFeed(rows, past)).toEqual([]); expect(rows.map(row => row.id)).toEqual(['9', '10']);
});

it('starts afresh when another match counts from one again', () => {
  const rows = advanceKillFeed([], [kill(1, 'a', 'me')], actors, 'me', 0);
  expect(advanceKillFeed(rows, [{ id: '1', text: 'Operator joined' }], actors, 'me', 1).map(row => row.text)).toEqual(['Operator joined']);
});

it('has a picture of every gun a player can hold', () => {
  for (const [family, weapon] of FPS_WEAPONS.entries()) if (!isLauncherMode(family)) expect(existsSync(`public/images/weapon-icons/${weapon.id}.webp`), weapon.id).toBe(true);
});
