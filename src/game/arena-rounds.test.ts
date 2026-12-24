import { describe, expect, it } from 'vitest';
import { createArena, limbHit, type ArenaEnvironment, type ArenaSimulation } from './arena-rules';
import { mergeHits, validArenaSnapshot } from './arena-runtime';
import { moveInMarina } from './marina-collision';
import { VEHICLE_COMBAT } from './vehicle-combat';
import { itemById } from './armory-catalog';
import { createProfile, resolveLoadout, variantSpec } from './armory-state';
import { BOT_RANKS } from './arena-ranks';
import { BALLISTIC_SCALE, flightTime } from './fps-ballistics';
import { FPS_WEAPONS, hitDamage, LIMB_DAMAGE } from './fps-rules';
import { needsFlight } from './fps-projectiles';
import { weaponRange } from './weapon-range';

const field = (spawns: { x: number; z: number }[]): ArenaEnvironment => ({
  bounds: { minX: 800, maxX: 1200, minZ: 800, maxZ: 1200 }, spawns,
  move: (p, dx, dz, r) => ({ x: Math.max(800 + r, Math.min(1200 - r, p.x + dx)), z: Math.max(800 + r, Math.min(1200 - r, p.z + dz)) }),
  endless: true,
});
const find = (arena: ArenaSimulation, id: string) => arena.snapshot().actors.find(a => a.id === id)!;
/** Two players 60 m apart on open ground, the second straight down -z of the first. */
function duel() {
  const arena = createArena([], 0, 'mixed', field([{ x: 1000, z: 1000 }, { x: 1000, z: 940 }]));
  arena.addPlayer('one', 'Alpha'); arena.addPlayer('two', 'Bravo');
  const one = find(arena, 'one'), two = find(arena, 'two');
  const x = two.x - one.x, y = two.y - .65 - one.y, z = two.z - one.z, l = Math.hypot(x, y, z);
  return { arena, one, two, direction: { x: x / l, y: y / l, z: z / l }, range: l };
}

describe('travelling rounds', () => {
  it('fly every carried gun at a share of its real muzzle velocity, crossing 100 m in about a seventh of a second', () => {
    for (const weapon of FPS_WEAPONS) expect(needsFlight(weapon.ballistics)).toBe(true);
    const rifle = FPS_WEAPONS[0].ballistics;
    expect(rifle.velocity).toBe(Math.round(970 * BALLISTIC_SCALE));
    expect(flightTime(100, rifle)).toBeGreaterThan(.12); expect(flightTime(100, rifle)).toBeLessThan(.16);
  });
  it('land on the host only once the round has flown the distance', () => {
    const { arena, one, direction, range } = duel();
    expect(arena.shoot('one', one, direction, one.weapon).hitId).toBeNull();
    expect(arena.inFlight('one')).toBe(1); expect(find(arena, 'two').health).toBe(100);
    const flight = flightTime(range, FPS_WEAPONS[one.weapon].ballistics);
    let t = 0;
    for (; t < 1 && find(arena, 'two').health === 100; t += .005) arena.step(.005);
    expect(t).toBeGreaterThan(flight - .02); expect(t).toBeLessThan(flight + .02);
    expect(arena.takeHits('one')).toEqual([{ hitId: 'two', killed: false, damage: hitDamage(FPS_WEAPONS[one.weapon], range) }]);
    expect(arena.takeHits('one')).toEqual([]); expect(arena.inFlight()).toBe(0);
  });
  it('miss a target that steps out of the line before the round arrives', () => {
    const { arena, one, two, direction } = duel();
    arena.shoot('one', one, direction, one.weapon);
    arena.step(.02);
    arena.setInput('two', { ...two, x: two.x + 1.2, playing: true });
    const lifetime = flightTime(weaponRange(FPS_WEAPONS[one.weapon]), FPS_WEAPONS[one.weapon].ballistics);
    for (let t = 0; t < lifetime + .02; t += .02) arena.step(.02);
    expect(find(arena, 'two').health).toBe(100);
    expect(arena.takeHits('one')).toEqual([]); expect(arena.inFlight()).toBe(0);
    expect(arena.snapshot().impacts).toEqual([]);
  });
  it('are published in snapshots for every screen to draw, and a guest rejects a forged one', () => {
    const { arena, one, direction } = duel();
    arena.shoot('one', one, direction, one.weapon); arena.step(.01);
    const snapshot = arena.snapshot(), environment = field([{ x: 1000, z: 1000 }]);
    expect(snapshot.rounds).toEqual([expect.objectContaining({ shooter: 'one', velocity: FPS_WEAPONS[one.weapon].ballistics.velocity, drop: 9.8, time: expect.closeTo(.01, 5),
      calibre: FPS_WEAPONS[one.weapon].caliberMm, power: 36 })]);
    expect(validArenaSnapshot(snapshot, environment)).toBe(true);
    expect(validArenaSnapshot({ ...snapshot, rounds: [{ ...snapshot.rounds![0], velocity: 1e6 }] }, environment)).toBe(false);
    expect(validArenaSnapshot({ ...snapshot, rounds: [{ ...snapshot.rounds![0], vehicle: 'tank' as never }] }, environment)).toBe(false);
  });
  it('fly from a vehicle gun too, leaving its own hull and landing late on whoever it meets', () => {
    const environment: ArenaEnvironment = { bounds: { minX: -100, maxX: 100, minZ: -100, maxZ: 100 }, move: moveInMarina,
      spawns: [{ x: 3.5, z: 0 }, { x: 0, z: -60 }], playerSpawn: { x: 3.5, z: 0 }, endless: true };
    const arena = createArena([], 0, 'mixed', environment, { spawns: { car: { x: 0, z: 0, yaw: 0 }, helicopter: { x: 30, z: 0, yaw: 0 } } });
    arena.addPlayer('driver', 'Driver', 0, 0, [], undefined, true); arena.addPlayer('gunner', 'Gunner', 0, 0, [], undefined, true);
    arena.addPlayer('target', 'Target');
    arena.vehicleAction('driver', 'enter', 'car'); arena.vehicleAction('gunner', 'enter', 'car');
    const target = find(arena, 'target');
    arena.setInput('gunner', { ...find(arena, 'gunner'), playing: true, vehicleControls: { forward: 0, steer: 0, lift: 0, brake: false, boost: false, fire: true, aim: { x: target.x, y: target.y - .65, z: target.z } } });
    arena.step(.02);
    expect(arena.snapshot().rounds?.[0]).toMatchObject({ shooter: 'gunner', vehicle: 'car', velocity: VEHICLE_COMBAT.car.ballistics.velocity, calibre: 7.62, power: VEHICLE_COMBAT.car.damage });
    expect(find(arena, 'target').health).toBe(100);
    for (let t = 0; t < .5 && find(arena, 'target').health === 100; t += .01) arena.step(.01);
    expect(find(arena, 'target').health).toBe(100 - VEHICLE_COMBAT.car.damage);
    expect(arena.snapshot().vehicles![0].health).toBe(VEHICLE_COMBAT.car.health);
    expect(arena.takeHits('gunner').at(-1)).toMatchObject({ hitId: 'target', damage: VEHICLE_COMBAT.car.damage });
  });
  it('publish a bot\'s round with its drawn variant\'s bore and damage', () => {
    const arena = createArena([], 1, 'tank', { ...field([{ x: 1000, z: 1012 }]), playerSpawn: { x: 1000, z: 1000 } });
    arena.addPlayer('you', 'You', 0, 0, undefined, undefined, true); arena.setPlayerHealthMultiplier('you', 10);
    let view: NonNullable<ReturnType<ArenaSimulation['snapshot']>['rounds']>[number] | undefined;
    for (let t = 0; t < 10 && !view; t += .02) { arena.step(.02); view = arena.snapshot().rounds?.find(r => r.shooter === 'bot-1'); }
    const spec = variantSpec(itemById(find(arena, 'bot-1').variant!)!)!;
    expect(view).toMatchObject({ calibre: spec.caliberMm, power: spec.damage });
  });
  it('take a quarter off a round that finds an arm or a leg, and none off one in the trunk', () => {
    // `drop` is how far below the target's eye the round is aimed, `aside` how far to one side of them.
    const fire = (drop: number, aside = 0) => {
      const arena = createArena([], 0, 'mixed', field([{ x: 1000, z: 1000 }, { x: 1000, z: 985 }]));
      arena.addPlayer('one', 'Alpha'); arena.addPlayer('two', 'Bravo');
      const one = find(arena, 'one'), two = find(arena, 'two'), x = two.x + aside - one.x, y = two.y - drop - one.y, z = two.z - one.z, l = Math.hypot(x, y, z);
      arena.shoot('one', one, { x: x / l, y: y / l, z: z / l }, one.weapon);
      for (let i = 0; i < 20; i++) arena.step(.02);
      return mergeHits(arena.takeHits('one'))?.damage ?? 0;
    };
    const trunk = fire(.65), leg = fire(1.3), arm = fire(.65, .36);
    expect(trunk).toBeGreaterThan(0);
    expect(leg).toBe(Math.round(trunk * LIMB_DAMAGE));
    expect(arm).toBe(leg);
    // Shoulders and the gap between the legs' top and the hip are trunk still.
    expect(fire(.65, .2)).toBe(trunk); expect(fire(.9)).toBe(trunk);
  });
  it('find limbs only on someone upright and on foot', () => {
    const actor = { x: 0, y: 1.75, z: 0 } as Parameters<typeof limbHit>[2], from = { x: 0, y: 1.75, z: 10 }, level = { x: 0, y: 0, z: -1 };
    const at = (y: number, x = 0, body = actor) => limbHit({ ...from, x, y }, level, body, 10);
    expect([at(1.1), at(.6), at(.2)]).toEqual([false, true, true]);
    expect([at(1.1, .25), at(1.1, .34), at(1.1, -.34), at(1.6, .34)]).toEqual([false, true, true, false]);
    for (const state of [{ prone: true }, { swimming: true }, { vehicle: 'car' }, { transport: 'x' }]) expect(at(.4, 0, { ...actor, ...state } as typeof actor)).toBe(false);
    // Straight down from above there is no side to pass on.
    expect(limbHit({ x: .34, y: 9, z: 0 }, { x: 0, y: -1, z: 0 }, actor, 7.9)).toBe(false);
  });
  it('read several hits landing at once as one marker', () => {
    expect(mergeHits([])).toBeNull();
    expect(mergeHits([{ hitId: null, killed: false, damage: 0 }])).toBeNull();
    expect(mergeHits([{ hitId: 'a', killed: true, damage: 60 }, { hitId: 'b', killed: false, damage: 30 }])).toEqual({ hitId: 'b', killed: true, damage: 90 });
  });
  it('tell the shooter when a travelling round went through the head', () => {
    const fire = (drop: number) => {
      const arena = createArena([], 0, 'mixed', field([{ x: 1000, z: 1000 }, { x: 1000, z: 985 }]));
      arena.addPlayer('one', 'Alpha'); arena.addPlayer('two', 'Bravo');
      const one = find(arena, 'one'), two = find(arena, 'two'), x = two.x - one.x, y = two.y - drop - one.y, z = two.z - one.z, l = Math.hypot(x, y, z);
      arena.shoot('one', one, { x: x / l, y: y / l, z: z / l }, one.weapon);
      for (let i = 0; i < 20; i++) arena.step(.02);
      return mergeHits(arena.takeHits('one'));
    };
    expect(fire(.06)).toMatchObject({ hitId: 'two', headshot: true });
    const body = fire(.65); expect(body?.hitId).toBe('two'); expect(body?.headshot).toBeUndefined();
    expect(mergeHits([{ hitId: 'a', killed: false, damage: 30, headshot: true }, { hitId: 'b', killed: false, damage: 30 }])?.headshot).toBe(true);
  });
  it("weigh a player's hits by zone and distance, as the range and the bots do", () => {
    const kit = resolveLoadout(createProfile()).weapons;
    const fire = (weapons: Parameters<ReturnType<typeof createArena>['addPlayer']>[4], family: number, apart: number, drop: number) => {
      const arena = createArena([], 0, 'mixed', field([{ x: 1000, z: 1000 }, { x: 1000, z: 1000 - apart }]));
      arena.addPlayer('one', 'Alpha', 0, 0, weapons); arena.addPlayer('two', 'Bravo');
      arena.setInput('one', { ...find(arena, 'one'), weapon: family, playing: true }); for (let i = 0; i < 100; i++) arena.step(.02);
      const one = find(arena, 'one'), two = find(arena, 'two'), x = two.x - one.x, y = two.y - drop - one.y, z = two.z - one.z, l = Math.hypot(x, y, z);
      arena.shoot('one', one, { x: x / l, y: y / l, z: z / l }, family);
      for (let i = 0; i < 40; i++) arena.step(.02);
      return mergeHits(arena.takeHits('one'))?.damage ?? 0;
    };
    // The issued SAR 21 as a player carries it, and a gun straight off the rack.
    for (const [weapons, family] of [[kit, 0], [FPS_WEAPONS, 9]] as const) for (const apart of [20, 80]) {
      const gun = weapons[family], body = hitDamage(gun, apart), head = hitDamage(gun, apart, 'head');
      expect(Math.abs(fire(weapons, family, apart, .65) - body), `${gun.id} body ${apart}`).toBeLessThanOrEqual(1);
      expect(Math.abs(fire(weapons, family, apart, .06) - head), `${gun.id} head ${apart}`).toBeLessThanOrEqual(1);
      expect(head).toBeGreaterThan(body * 1.3);
    }
    expect(hitDamage(kit[0], 80)).toBeLessThan(hitDamage(kit[0], 20));
  });
  it('have bots lead further the higher their rank', () => {
    expect(BOT_RANKS.map(rank => rank.lead)).toEqual([...BOT_RANKS.map(rank => rank.lead)].sort((a, b) => a - b));
    expect(BOT_RANKS[0].lead).toBeGreaterThan(0); expect(BOT_RANKS[2].lead).toBeLessThan(1);
  });
});
