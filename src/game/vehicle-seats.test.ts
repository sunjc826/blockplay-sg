import { describe, expect, it } from 'vitest';
import { createArena, type ArenaEnvironment, type ArenaSimulation } from './arena-rules';
import { validArenaInput, validArenaSnapshot } from './arena-runtime';
import { validVehicleControls, type VehicleControls } from './vehicle-seats';
import { vehicleSpeed } from './vehicle-rules';
import { hullShare, VEHICLE_COMBAT, vehicleCollisionDamage } from './vehicle-combat';
import { moveInMarina } from './marina-collision';
import { shootAndLand } from './arena-test-shots';
/** Rounds from the tests' 200-damage gun, which carries no calibre and so counts as a rifle against a hull, to wreck the car. */
const RIFLE_KILL_SHOTS = Math.ceil(VEHICLE_COMBAT.car.health / (200 * hullShare('car', 5.56)));

const spawns = { car: { x: 0, z: 0, yaw: 0 }, helicopter: { x: 30, z: 0, yaw: 0 } };
const environment: ArenaEnvironment = { bounds: { minX: -100, maxX: 100, minZ: -100, maxZ: 100 }, move: moveInMarina,
  spawns: [{ x: 3.5, z: 0 }, { x: -20, z: 0 }, { x: 30, z: 10 }], playerSpawn: { x: 3.5, z: 0 }, endless: true };
const controls = (override: Partial<VehicleControls> = {}): VehicleControls => ({ forward: 0, steer: 0, lift: 0, brake: false, boost: false, fire: false, ...override });
const car = (arena: ArenaSimulation) => arena.snapshot().vehicles![0];
const actor = (arena: ArenaSimulation, id: string) => arena.snapshot().actors.find(a => a.id === id)!;
function arenaWithPlayers(count = 4) {
  const arena = createArena([], 0, 'mixed', environment, { spawns });
  for (let i = 0; i < count; i++) arena.addPlayer(`p${i}`, `Player ${i}`, 0, 0, [], undefined, true);
  return arena;
}
function input(arena: ArenaSimulation, id: string, held: Partial<VehicleControls>, playing = true) {
  arena.setInput(id, { ...actor(arena, id), playing, vehicleControls: controls(held) });
}
describe('shared vehicle seats and authority', () => {
  it.each([false, true])('scales authoritative crash damage with approach speed (open world: %s)', openWorld => {
    let lastDamage = 0;
    for (const ticks of [19, 29, 39]) {
      const wall = { minX: -10, maxX: 10, minZ: -90, maxZ: -89 };
      const arena = createArena([wall], 0, 'mixed', environment, { spawns, openWorld });
      arena.addPlayer('driver', 'Driver', 0, 0, [], undefined, true);
      expect(arena.vehicleAction('driver', 'enter', 'car')).toBe(true);
      for (let i = 0; i < ticks; i++) { input(arena, 'driver', { forward: 1 }); arena.step(.05); }
      const before = car(arena);
      // Put a wall just ahead after the run-up, then exercise authority normally.
      Object.assign(wall, { minZ: before.z - 3.4, maxZ: before.z - 2.4 });
      input(arena, 'driver', { forward: 1 }); arena.step(.05);
      // The longer run-up arrives faster and costs more; the hull is charged for the speed it reported.
      const impactSpeed = car(arena).impact!.speed, expectedDamage = vehicleCollisionDamage(impactSpeed);
      expect(impactSpeed).toBeGreaterThanOrEqual(before.speed); expect(expectedDamage).toBeGreaterThan(lastDamage); lastDamage = expectedDamage;
      expect(car(arena).health).toBeCloseTo(VEHICLE_COMBAT.car.health - expectedDamage);
      expect(car(arena).speed).toBeLessThan(0);
      expect(car(arena).impact).toMatchObject({ serial: 1, x: 0, y: 0, z: 1 });
      for (let i = 0; i < 20; i++) { input(arena, 'driver', { forward: 1 }); arena.step(.05); }
      expect(car(arena).health).toBeCloseTo(VEHICLE_COMBAT.car.health - expectedDamage);
      expect(actor(arena, 'driver').alive).toBe(true);
      expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
    }
  });

  it('assigns unique seats, rejects full/remote/dead entry, and never steals a seat', () => {
    const arena = arenaWithPlayers(5);
    for (let i = 0; i < 4; i++) expect(arena.vehicleAction(`p${i}`, 'enter', 'car')).toBe(true);
    expect(car(arena).occupants).toEqual(['p0', 'p1', 'p2', 'p3']);
    expect(arena.vehicleAction('p4', 'enter', 'car')).toBe(false);
    expect(arena.vehicleAction('p0', 'switch')).toBe(false);
    expect(arena.vehicleAction('p0', 'enter', 'helicopter')).toBe(false);
    expect(arena.vehicleAction('p4', 'enter', 'helicopter')).toBe(false);
    arena.setPlayerVitals('p4', { health: 0 }); expect(arena.vehicleAction('p4', 'enter', 'car')).toBe(false);
    expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
  });
  it('gives only the driver movement and only the gunner shared ammunition', () => {
    const arena = arenaWithPlayers(3);
    for (let i = 0; i < 3; i++) arena.vehicleAction(`p${i}`, 'enter', 'car');
    input(arena, 'p2', { forward: 1, fire: true }); arena.step(.1);
    expect(car(arena).z).toBe(0); expect(car(arena).ammo).toBe(240);
    input(arena, 'p0', { forward: 1, fire: true }); arena.step(.1);
    expect(car(arena).z).toBeLessThan(0); expect(car(arena).ammo).toBe(240);
    input(arena, 'p1', { fire: true, aim: { x: 0, y: 3, z: -100 } }); arena.step(.05);
    expect(car(arena).ammo).toBe(239); expect(car(arena).shots).toBe(1);
    expect(actor(arena, 'p2').z).toBeCloseTo(car(arena).z + .94);
    input(arena, 'p1', { fire: false });
    const before = car(arena).ammo;
    shootAndLand(arena, 'p2', actor(arena, 'p2'), { x: 0, y: 0, z: -1 }, 0);
    expect(actor(arena, 'p2').shots).toBe(1); expect(car(arena).ammo).toBe(before);
    expect(car(arena).health).toBe(VEHICLE_COMBAT.car.health);
  });
  it('vacates seats on disconnect/death, switches only into vacancies and preserves hull ammo', () => {
    const arena = arenaWithPlayers(4);
    for (let i = 0; i < 4; i++) arena.vehicleAction(`p${i}`, 'enter', 'car');
    input(arena, 'p1', { fire: true }); arena.step(.05);
    expect(arena.vehicleAction('p2', 'exit')).toBe(true);
    expect(arena.vehicleAction('p0', 'switch')).toBe(true); expect(actor(arena, 'p0').seat).toBe(2);
    arena.removePlayer('p1'); expect(car(arena).occupants[1]).toBeNull();
    arena.setPlayerVitals('p3', { health: 0 }); expect(car(arena).occupants[3]).toBeNull();
    expect(car(arena).ammo).toBe(239);
    arena.reset(); expect(car(arena).occupants.every(id => id === null)).toBe(true); expect(car(arena).ammo).toBe(240);
  });
  it('expires stale driving/fire inputs and keeps ammo finite', () => {
    const arena = arenaWithPlayers(1); arena.vehicleAction('p0', 'enter', 'car');
    for (let i = 0; i < 10; i++) { input(arena, 'p0', { forward: 1 }); arena.step(.05); }
    for (let i = 0; i < 20; i++) arena.step(.05);
    expect(car(arena).speed).toBeLessThan(.1);
    for (let i = 0; i < 900; i++) { input(arena, 'p0', { fire: true }); arena.step(.05); }
    expect(car(arena).ammo).toBe(0); expect(car(arena).shots).toBe(240);
    expect(arena.vehicleAction('p0', 'exit')).toBe(true); expect(arena.vehicleAction('p0', 'enter', 'car')).toBe(true);
    expect(car(arena).ammo).toBe(0);
  });
  it('routes infantry hits into the hull and destroys all crew exactly once', () => {
    const arena = arenaWithPlayers(4);
    for (let i = 0; i < 4; i++) arena.vehicleAction(`p${i}`, 'enter', 'car');
    arena.addPlayer('attacker', 'Attacker', 0, 0, [{ damage: 200, interval: .06, capacity: 100, reload: 1 }]);
    for (let i = 0; i < RIFLE_KILL_SHOTS; i++) {
      const shooter = actor(arena, 'attacker'), v = car(arena), delta = { x: v.x - shooter.x, y: v.y + 1.3 - shooter.y, z: v.z - shooter.z };
      const d = Math.hypot(delta.x, delta.y, delta.z);
      shootAndLand(arena, 'attacker', shooter, { x: delta.x / d, y: delta.y / d, z: delta.z / d }, 0); arena.step(.1);
    }
    expect(car(arena).health).toBe(0); expect(car(arena).occupants).toEqual([null, null, null, null]);
    for (let i = 0; i < 4; i++) { expect(actor(arena, `p${i}`).alive).toBe(false); expect(actor(arena, `p${i}`).deaths).toBe(1); }
    expect(actor(arena, 'attacker').kills).toBe(4);
  });
  it('lets a destroyed hull coast on, kill its crew once and send a snapshot guests accept', () => {
    const arena = arenaWithPlayers(1);
    arena.vehicleAction('p0', 'enter', 'car');
    for (let i = 0; i < 40; i++) { input(arena, 'p0', { forward: 1 }); arena.step(.05); }
    expect(vehicleSpeed(car(arena))).toBeGreaterThan(10);
    arena.addPlayer('attacker', 'Attacker', 0, 0, [{ damage: 200, interval: .06, capacity: 100, reload: 1 }]);
    for (let i = 0; i < RIFLE_KILL_SHOTS; i++) {
      const v = car(arena), shooter = actor(arena, 'attacker'), delta = { x: v.x - shooter.x, y: v.y + 1.3 - shooter.y, z: v.z - shooter.z }, d = Math.hypot(delta.x, delta.y, delta.z);
      input(arena, 'p0', { forward: 1 }); shootAndLand(arena, 'attacker', shooter, { x: delta.x / d, y: delta.y / d, z: delta.z / d }, 0); arena.step(.1);
    }
    const wreck = car(arena);
    expect(wreck.health).toBe(0);
    expect(vehicleSpeed(wreck)).toBeGreaterThan(5);
    expect(actor(arena, 'p0').deaths).toBe(1);
    const at = { x: wreck.x, z: wreck.z };
    for (let i = 0; i < 100; i++) { arena.step(.05); expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true); }
    const end = car(arena);
    expect(Math.hypot(end.x - at.x, end.z - at.z)).toBeGreaterThan(3);
    expect(vehicleSpeed(end)).toBe(0);
    expect(actor(arena, 'p0').deaths).toBe(1);
  });
  it('rejects forged vehicle controls and inconsistent snapshots', () => {
    expect(validVehicleControls(controls({ forward: 9 }))).toBe(false);
    const arena = arenaWithPlayers(1); arena.vehicleAction('p0', 'enter', 'car');
    expect(validArenaInput({ ...actor(arena, 'p0'), playing: true, vehicleControls: controls({ aim: { x: NaN, y: 0, z: 0 } }) })).toBe(false);
    const snapshot = arena.snapshot(); snapshot.vehicles![0].occupants[1] = 'p0'; expect(validArenaSnapshot(snapshot, environment)).toBe(false);
    const invalid = arena.snapshot(); invalid.vehicles![0].ammo = 999; expect(validArenaSnapshot(invalid, environment)).toBe(false);
  });
});

it('carries helicopter crew with the pilot and refuses airborne entry/exit', () => {
  const arena = createArena([], 0, 'mixed', { ...environment, playerSpawn: { x: 33.5, z: 0 } }, { spawns });
  for (const id of ['pilot', 'gunner', 'late']) arena.addPlayer(id, id, 0, 0, [], undefined, true);
  expect(arena.vehicleAction('pilot', 'enter', 'helicopter')).toBe(true);
  expect(arena.vehicleAction('gunner', 'enter', 'helicopter')).toBe(true);
  input(arena, 'gunner', { lift: 1 }); arena.step(.1);
  expect(arena.snapshot().vehicles![1].y).toBe(.13);
  for (let i = 0; i < 20; i++) { input(arena, 'pilot', { lift: 1 }); arena.step(.05); }
  expect(arena.snapshot().vehicles![1].y).toBeGreaterThan(2);
  expect(actor(arena, 'gunner').y).toBeGreaterThan(3);
  expect(arena.vehicleAction('gunner', 'exit')).toBe(false);
  expect(arena.vehicleAction('late', 'enter', 'helicopter')).toBe(false);
  expect(arena.vehicleAction('gunner', 'switch')).toBe(true);
  expect(actor(arena, 'gunner').seat).toBe(2);
});

it.each(['car', 'helicopter'] as const)('lets passengers fire and reload their own guns from a moving %s without hitting their hull', kind => {
  const arena = createArena([], 0, 'mixed', { ...environment, playerSpawn: { x: spawns[kind].x + 3.5, z: 0 } }, { spawns });
  for (let i = 0; i < 4; i++) {
    arena.addPlayer(`p${i}`, `Player ${i}`, 0, 0, [{ damage: 10, interval: .1, capacity: 10, reload: .5 }], undefined, true);
    expect(arena.vehicleAction(`p${i}`, 'enter', kind)).toBe(true);
  }
  arena.addPlayer('enemy', 'Enemy', 0, 0, [], undefined, true);
  input(arena, 'p0', { forward: 1, lift: kind === 'helicopter' ? 1 : 0 }); arena.step(.1);
  const mounted = arena.snapshot().vehicles!.find(v => v.kind === kind)!;
  const beforeHull = mounted.health, beforeAmmo = mounted.ammo;
  for (const id of ['p2', 'p3']) {
    const shooter = actor(arena, id), target = actor(arena, 'enemy');
    const d = { x: target.x - shooter.x, y: target.y - shooter.y, z: target.z - shooter.z }, length = Math.hypot(d.x, d.y, d.z);
    const result = shootAndLand(arena, id, shooter, { x: d.x / length, y: d.y / length, z: d.z / length }, 0);
    expect(result.hitId, JSON.stringify({ kind, shooter, target })).toBe('enemy');
    expect(actor(arena, id).shots).toBe(1);
    arena.reloadPlayer(id, 0);
    arena.shoot(id, actor(arena, id), { x: -1, y: 0, z: 0 }, 0);
    expect(actor(arena, id).shots).toBe(1);
    for (let i = 0; i < 20; i++) arena.step(.05);
    arena.shoot(id, actor(arena, id), { x: -1, y: 0, z: 0 }, 0);
    expect(actor(arena, id).shots).toBe(2);
  }
  arena.shoot('p0', actor(arena, 'p0'), { x: -1, y: 0, z: 0 }, 0);
  arena.shoot('p1', actor(arena, 'p1'), { x: -1, y: 0, z: 0 }, 0);
  expect(actor(arena, 'p0').shots).toBe(0); expect(actor(arena, 'p1').shots).toBe(0);
  const after = arena.snapshot().vehicles!.find(v => v.kind === kind)!;
  expect(after.health).toBe(beforeHull); expect(after.ammo).toBe(beforeAmmo);
  expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
});


it('validates shared skid/spin fields while accepting older snapshots', () => {
  const arena = arenaWithPlayers(1);
  const snapshot = arena.snapshot(), v = snapshot.vehicles![0];
  v.lateralSpeed = 8; v.yawSpeed = -.8;
  expect(validArenaSnapshot(snapshot, environment)).toBe(true);
  for (const [key, invalid] of [['lateralSpeed', NaN], ['lateralSpeed', 41], ['yawSpeed', Infinity], ['yawSpeed', 1.3]] as const) {
    const forged = structuredClone(snapshot);
    forged.vehicles![0][key] = invalid;
    expect(validArenaSnapshot(forged, environment)).toBe(false);
  }
  delete v.lateralSpeed; delete v.yawSpeed;
  expect(validArenaSnapshot(snapshot, environment)).toBe(true);
});


it('validates authority collision receipts while allowing legacy snapshots', () => {
  const arena = arenaWithPlayers(1), snapshot = arena.snapshot();
  snapshot.vehicles![0].impact = { serial: 1, speed: 20, x: 0, y: 0, z: 1 };
  expect(validArenaSnapshot(snapshot, environment)).toBe(true);
  for (const invalid of [{ serial: -1 }, { speed: NaN }, { x: Infinity }, { z: 4 }]) {
    const forged = structuredClone(snapshot);
    Object.assign(forged.vehicles![0].impact!, invalid);
    expect(validArenaSnapshot(forged, environment)).toBe(false);
  }
  delete snapshot.vehicles![0].impact;
  expect(validArenaSnapshot(snapshot, environment)).toBe(true);
});

it.each([false, true])('applies authoritative bailout injury once, bypassing armor (open world: %s)', openWorld => {
  const arena = createArena([], 0, 'mixed', environment, { spawns, openWorld });
  for (const id of ['p0', 'p1']) { arena.addPlayer(id, id, 100, .9, [], undefined, true); arena.vehicleAction(id, 'enter', 'car'); }
  for (let i = 0; i < 20; i++) { input(arena, 'p0', { forward: 1 }); arena.step(.05); }
  const pace = car(arena).speed, hurt = 100 - (pace - 3) ** 2 * .5;
  expect(pace).toBeGreaterThan(8); expect(pace).toBeLessThan(14);
  expect(arena.vehicleAction('p1', 'exit')).toBe(true);
  expect(actor(arena, 'p1')).toMatchObject({ alive: true, health: hurt, armor: 100, bailoutAt: arena.snapshot().elapsed });
  expect(actor(arena, 'p1').vehicle).toBeUndefined();
  expect(actor(arena, 'p0').vehicle).toBe('car');
  expect(car(arena).speed).toBe(pace);
  expect(arena.vehicleAction('p1', 'exit')).toBe(false);
  expect(actor(arena, 'p1').health).toBe(hurt);
  expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
  for (let i = 0; i < 20; i++) arena.step(.05);
  expect(actor(arena, 'p1').bailoutAt).toBeUndefined();
});

it('resolves a lethal full-speed bailout as one environmental death without kill credit', () => {
  const arena = arenaWithPlayers(1); arena.vehicleAction('p0', 'enter', 'car');
  for (let i = 0; i < 40; i++) { input(arena, 'p0', { forward: 1 }); arena.step(.05); }
  expect(arena.vehicleAction('p0', 'exit')).toBe(true);
  expect(actor(arena, 'p0')).toMatchObject({ health: 0, alive: false, kills: 0, deaths: 1 });
  expect(actor(arena, 'p0').bailoutAt).toBeUndefined();
  expect(arena.vehicleAction('p0', 'exit')).toBe(false);
  expect(arena.snapshot().feed.at(-1)?.text).toContain('High-speed bailout');
  expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
});
