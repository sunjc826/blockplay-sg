import { describe, expect, it } from 'vitest';
import { createArena, type ArenaEnvironment } from './arena-rules';
import { ffaArea } from './arena-match';
import { validArenaSnapshot } from './arena-runtime';
import { itemById } from './armory-catalog';
import { createProfile, resolveLoadout } from './armory-state';
import { DEFAULT_VARIANTS } from './fps-rules';
import { KNIFE } from './knife';
import { scoreboardActors } from './scoreboard-standing';
import { shootAndLand } from './arena-test-shots';
import { buildFreeForAllWorld } from './free-for-all-world';
import { getPhysicalWalkSurfaces, getTraversalObstacles } from './vertical-routes';
import { createSceneCover } from './scene-cover';
import { accelerateInstancedRaycasts } from './instanced-raycast';
import { LADDER_BOT_GUNS, LADDER_RULES, LADDER_STEPS, ladderClimbed, ladderFamily, ladderKill, ladderKnifed, validLadderPlace, type LadderPlace } from './weapon-ladder';

const area = ffaArea('smith-street')!;
const environment = { bounds: area.bounds, freeForAll: area, spawns: area.spawns, ladder: true, story: 'war-games' } as unknown as ArenaEnvironment;
/** A flat, empty ladder: the players, and one bot that can see nobody, to be climbed on. */
function ladderOf(...players: string[]) {
  const arena = createArena([], 1, 'assault', environment, undefined, undefined, () => Infinity, undefined, () => 0);
  for (const id of players) arena.addPlayer(id, id.toUpperCase());
  arena.step(.05);
  return arena;
}
type Arena = ReturnType<typeof ladderOf>;
const actor = (arena: Arena, id: string) => arena.snapshot().actors.find(a => a.id === id)!;
const input = (arena: Arena, id: string, more: object = {}) => { const a = actor(arena, id); arena.setInput(id, { x: a.x, y: a.y, z: a.z, yaw: a.yaw, pitch: a.pitch, weapon: a.weapon, playing: true, ...more } as never); };
/** One kill for `id`, with the bot as the victim. */
function climb(arena: Arena, id: string, kills = 1) {
  for (let n = 0; n < kills; n++) {
    const bot = () => arena.snapshot().actors.find(a => a.bot)!;
    for (let i = 0; i < 600 && (!bot().alive || bot().shield); i++) arena.step(.05);
    arena.step(.05);
    arena.eliminateActor(id, bot().id);
  }
}
/** Stands `id` in front of `at`, both ready, once everybody's shield is down. */
function face(arena: Arena, id: string, at: string, metres: number) {
  for (let i = 0; i < 400 && (!actor(arena, at).alive || !actor(arena, id).alive || actor(arena, at).shield || actor(arena, id).shield); i++) { input(arena, id); input(arena, at); arena.step(.05); }
  const b = actor(arena, at); arena.placePlayer(id, { x: b.x, y: b.y - 1.75, z: b.z + metres, yaw: 0, pitch: 0 } as never); input(arena, id); arena.step(.05);
}

describe('climbing', () => {
  it('takes two kills with each gun and one with the knife', () => {
    let place: LadderPlace = { step: 0, kills: 0 }, kills = 0, won = false;
    while (!won) { const next = ladderKill(place, place.step === LADDER_STEPS.length - 1); place = next.place; won = next.won; kills++; expect(validLadderPlace(place)).toBe(true); expect(ladderClimbed(place)).toBe(kills); }
    expect(kills).toBe(13); expect(kills).toBe(LADDER_RULES.total);
  });
  it('finishes with the knife and nothing else', () => {
    const top = { step: LADDER_STEPS.length - 1, kills: 0 };
    expect(ladderKill(top, false)).toEqual({ place: top, climbed: false, won: false });
    expect(ladderKill(top, true).won).toBe(true);
  });
  it('drops whoever is knifed to the start of the step before, and nobody below the first', () => {
    expect(ladderKnifed({ step: 3, kills: 1 })).toEqual({ step: 2, kills: 0 });
    expect(ladderKnifed({ step: 0, kills: 1 })).toEqual({ step: 0, kills: 0 });
  });
  it('climbs the rifle step with the M16 for those who carry it', () => {
    const rifle = LADDER_STEPS.find(step => step.id === 'rifle')!;
    expect(ladderFamily(rifle, [18, 2])).toBe(18); expect(ladderFamily(rifle, [0, 2])).toBe(0); expect(ladderFamily(rifle, [1, 2])).toBe(0);
  });
  it('has a free gun for every step, and bots with guns of that step', () => {
    for (const step of LADDER_STEPS) {
      expect(itemById(DEFAULT_VARIANTS[step.families[0]])!.tier).toBe('Issued');
      for (const { variant } of LADDER_BOT_GUNS[step.id]) expect(step.families).toContain(itemById(variant)!.family);
    }
    // A bot fires on its feet, which hurts whoever does it with a .50 that needs a mount.
    for (const { variant } of LADDER_BOT_GUNS.fifty) expect(itemById(variant)!.requiresMount).toBe(false);
  });
});

describe('on the host', () => {
  it('starts everybody on their own pistol and nothing else', () => {
    const arena = ladderOf('a'), a = actor(arena, 'a');
    expect(a.ladder).toEqual({ step: 0, kills: 0 }); expect(a.weapon).toBe(2);
    expect(a.weaponPickup).toMatchObject({ ladder: true, carried: [2], catalogId: 'p30-issued' });
    expect(arena.snapshot().freeForAll).toEqual({ area: 'smith-street', ladder: true });
    expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
    // An ordinary Free for All has none of it, and will not take a ladder's snapshot.
    expect(validArenaSnapshot(arena.snapshot(), { ...environment, ladder: undefined })).toBe(false);
    // Asking for another gun does nothing.
    input(arena, 'a', { weapon: 0 }); expect(actor(arena, 'a').weapon).toBe(2);
  });
  it('hands over the next gun after two kills, in the version the player owns, and keeps the step through a death', () => {
    const profile = createProfile(); profile.owned.push('mp5-crime'); profile.guns[19].variant = 'mp5-crime';
    const kit = resolveLoadout(profile), arena = ladderOf('a', 'b');
    arena.setPlayerLoadout('a', kit.armor, kit.absorption, kit.weapons, kit.carriedFamilies);
    for (let kill = 0; kill < 2; kill++) {
      face(arena, 'a', 'b', 4);
      for (let i = 0; i < 60 && actor(arena, 'b').alive; i++) { const a = actor(arena, 'a'); shootAndLand(arena as never, 'a', { x: a.x, y: a.y, z: a.z }, { x: 0, y: -.12, z: -1 }, a.weapon); input(arena, 'a'); input(arena, 'b'); arena.step(.1); }
      expect(actor(arena, 'b').alive).toBe(false);
    }
    const a = actor(arena, 'a');
    expect(a.kills).toBe(2); expect(a.ladder).toEqual({ step: 1, kills: 0 }); expect(a.weapon).toBe(19);
    expect(a.weaponPickup).toMatchObject({ ladder: true, carried: [19], catalogId: 'mp5-crime' });
    // The kill that earned the MP5 was made with the P30, whatever is in hand by the time anybody reads of it.
    expect(arena.snapshot().feed.filter(event => event.victimId === 'b').map(event => event.gun)).toEqual(['p30-issued', 'p30-issued']);
    expect(arena.snapshot().weaponDrops).toEqual([]);
    arena.eliminateActor('a', 'a');
    expect(actor(arena, 'a').alive).toBe(false);
    for (let i = 0; i < 200 && !actor(arena, 'a').alive; i++) arena.step(.05);
    expect(actor(arena, 'a')).toMatchObject({ alive: true, weapon: 19, ladder: { step: 1, kills: 0 } });
  });
  it('knocks a knifed player down a step, and is won with the knife', () => {
    const arena = ladderOf('a', 'b');
    climb(arena, 'a', 12); climb(arena, 'b', 3);
    expect(actor(arena, 'b').ladder).toEqual({ step: 1, kills: 1 });
    expect(actor(arena, 'a')).toMatchObject({ ladder: { step: 6, kills: 0 }, knife: true });
    face(arena, 'a', 'b', 1);
    // With the knife out there is no gun to fire.
    const a = actor(arena, 'a'), at = { x: a.x, y: a.y, z: a.z };
    expect(arena.shoot('a', at, { x: 0, y: 0, z: -1 }, 2)).toMatchObject({ killed: false, damage: 0 }); expect(actor(arena, 'a').shots).toBe(a.shots);
    for (let i = 0; i < 4 && !arena.snapshot().finished; i++) { arena.stab('a', at, { x: 0, y: 0, z: -1 }); for (let t = 0; t < KNIFE.interval / .05 + 1; t++) arena.step(.05); }
    expect(arena.snapshot()).toMatchObject({ finished: true, winner: 'A' });
    expect(actor(arena, 'b').ladder).toEqual({ step: 0, kills: 0 });
    expect(scoreboardActors(arena.snapshot())[0].id).toBe('a');
    expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
    arena.reset(); expect(arena.snapshot().actors.every(x => x.ladder!.step === 0 && x.ladder!.kills === 0 && x.weapon === 2 && !x.knife)).toBe(true);
  });
  it('keeps score, and earns no streak rewards', () => {
    const arena = ladderOf('a'); climb(arena, 'a', 8);
    const { score, streaks } = arena.snapshot();
    expect(score!.players.a.score).toBeGreaterThan(0); expect(streaks!.players.a.ready).toEqual([]);
    expect(arena.activateStreak('a', streaks!.players.a.loadout[0])).toBe(false);
  });
});

// A bot that is never allowed the gun it is given climbs by the knife alone, or not at all: this caught just that.
it.each([['smith-street', 6, 6], ['harbourfront-vivocity', 15, 15]] as const)('is climbed by bots with every gun, and won with the knife, at %s', (id, bots, expected) => {
  const w = buildFreeForAllWorld(id, true); w.stamps.forEach(s => s.visible = false); accelerateInstancedRaycasts(w.scene);
  const terrain = { bounds: w.bounds, obstacles: w.obstacles, surfaces: getPhysicalWalkSurfaces(w.scene), traversalObstacles: getTraversalObstacles(w.scene) }, cover = createSceneCover(w.scene);
  const arena = createArena(w.obstacles, bots, 'mixed', w.environment, undefined, terrain, cover.distance, undefined, cover.sightDistance);
  let s = arena.snapshot(); expect(s.actors).toHaveLength(expected);
  const fired = new Set<number>(), before = new Map<string, number>();
  for (let i = 0; i < LADDER_RULES.duration * 20 && !s.finished; i++) {
    arena.step(.05); s = arena.snapshot();
    for (const a of s.actors) { if (a.shots > (before.get(a.id) ?? 0)) fired.add(a.ladder!.step); before.set(a.id, a.shots); }
    if (i % 200 === 0) expect(validArenaSnapshot(s, w.environment)).toBe(true);
  }
  // Every step but the knife's is fought with its gun.
  expect([...fired].filter(step => !LADDER_STEPS[step].knife).sort()).toEqual([0, 1, 2, 3, 4, 5]);
  expect(s.weaponDrops ?? []).toEqual([]);
  // How long a seeded match takes is only how it went; that somebody gets to the top well inside the time is the point.
  expect(s.finished).toBe(true); expect(s.elapsed).toBeLessThan(LADDER_RULES.duration);
  expect(ladderClimbed(s.actors.find(a => a.name === s.winner)!.ladder)).toBe(LADDER_RULES.total);
}, 180_000);
