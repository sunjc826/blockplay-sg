import { describe, expect, it } from 'vitest';
import { besideHull, hullContact, hullOverlaps } from './vehicle-hull';
import { createShotPacer } from './vehicle-shot-pacer';
import { CAR_HANDLING, createVehicle, driveVehicle, hullSize, vehicleBounds, vehicleSpeed, type VehicleState } from './vehicle-rules';
import { overlapsObstacle, type Obstacle } from './region-collision';
import { createArena, type ArenaEnvironment } from './arena-rules';
import { TDM_AREAS } from './arena-match';
import { VEHICLE_COMBAT, runOverDamage } from './vehicle-combat';

const open = { minX: -300, maxX: 300, minZ: -300, maxZ: 300 }, size = hullSize('car');
/** A long wall whose face stands `off` metres to the right of a line through the origin, turned by `turn`. */
function wall(turn: number, off: number, side = 1, from = 60, to = -250): Obstacle {
  const at = (x: number, z: number) => ({ x: Math.cos(turn) * x + Math.sin(turn) * z, z: -Math.sin(turn) * x + Math.cos(turn) * z });
  const footprint = [at(off * side, from), at((off + 1) * side, from), at((off + 1) * side, to), at(off * side, to)];
  return { minX: Math.min(...footprint.map(p => p.x)), maxX: Math.max(...footprint.map(p => p.x)), minZ: Math.min(...footprint.map(p => p.z)), maxZ: Math.max(...footprint.map(p => p.z)), footprint };
}
const drive = (v: VehicleState, seconds: number, solid: Obstacle[], controls: [number, number, boolean] = [1, 0, false], each: (v: VehicleState, impact: number) => void = () => {}) => {
  for (let t = 0; t < seconds - 1e-9; t += .05) { const r = driveVehicle(v, ...controls, .05, solid, open); v = r.state; each(v, r.impactSpeed); }
  return v;
};

describe('the car collides as the shape it is', () => {
  it('fits a gap as wide as itself at any heading', () => {
    for (const degrees of [0, 15, 30, 45, 70]) {
      const yaw = degrees * Math.PI / 180, v = drive(createVehicle('car', { x: 0, z: 0, yaw }), 4, [wall(yaw, 1.4), wall(yaw, 1.4, -1)]);
      expect(Math.hypot(v.x, v.z), `${degrees} degrees`).toBeGreaterThan(40);
    }
  });
  it('misses a post that is beside it, whichever way it faces', () => {
    for (const yaw of [0, Math.PI / 4]) {
      const x = Math.cos(yaw) * 1.6 - Math.sin(yaw) * 20, z = -Math.sin(yaw) * 1.6 - Math.cos(yaw) * 20;
      drive(createVehicle('car', { x: 0, z: 0, yaw }), 3, [{ minX: x - .15, maxX: x + .15, minZ: z - .15, maxZ: z + .15 }], undefined, (_, impact) => expect(impact).toBe(0));
    }
  });
  it('gives the way out of what it touches, and nothing when clear', () => {
    const box = { minX: 1, maxX: 3, minZ: -5, maxZ: 5 };
    expect(hullContact(box, { x: 0, z: 0, yaw: 0 }, size)).toMatchObject({ x: -1, depth: .25 });
    expect(hullOverlaps(box, { x: -.3, z: 0, yaw: 0 }, size)).toBe(false);
  });
  it('slides along a wall at any angle as it does along one lined up with the map', () => {
    const brush = (turn: number) => { let slowest = Infinity; const v = drive({ ...createVehicle('car', { x: 0, z: 0, yaw: turn - .26 }), speed: 15 }, 3, [wall(turn, 6)], undefined, s => { slowest = Math.min(slowest, vehicleSpeed(s)); }); return { slowest, gone: Math.hypot(v.x, v.z) }; };
    const straight = brush(0);
    expect(straight.slowest).toBeGreaterThan(14);
    for (const turn of [.2, .35, .7, 1.1]) { const angled = brush(turn); expect(angled.slowest).toBeCloseTo(straight.slowest, 3); expect(angled.gone).toBeCloseTo(straight.gone, 3); }
  });
  it('steers off a wall it is hard against, and never ends up inside it', () => {
    for (const turn of [0, .5]) {
      const solid = wall(turn, 1.26);
      const v = drive(createVehicle('car', { x: 0, z: 0, yaw: turn }), 2, [solid], [1, -1, false], s => expect(hullOverlaps(solid, s, size)).toBe(false));
      expect(v.yaw - turn).toBeGreaterThan(1);
    }
  });
  it('pulls away at once after bouncing off an angled wall', () => {
    let v: VehicleState = { ...createVehicle('car', { x: 0, z: 0, yaw: 0 }), speed: -.006, lateralSpeed: -.268, yawSpeed: -.4 };
    v = drive(v, .5, []);
    expect(v.speed).toBeGreaterThan(4);
  });
  it('keeps people off its real outline', () => {
    const parked = createVehicle('car', { x: 0, z: 0, yaw: Math.PI / 4 }), hull = vehicleBounds(parked);
    // Forward is up and to the left, so the bonnet is there; to the right of it is inside the box round the car, and open.
    expect(overlapsObstacle(hull, -1.5, -1.5, .38)).toBe(true);
    expect(overlapsObstacle(hull, 1.9, -1.9, .38)).toBe(false); expect(hull.maxX).toBeGreaterThan(2.5);
  });
});

describe('braking', () => {
  it('takes some road to stop on the handbrake, more than on the foot brake', () => {
    const fast = { ...createVehicle('car', { x: 0, z: 0, yaw: 0 }), speed: 20 };
    const hand = drive(fast, 3, [], [0, 0, true]), foot = drive(fast, .85, [], [-1, 0, false]);
    expect(hand.speed).toBe(0); expect(-hand.z).toBeGreaterThan(14); expect(-hand.z).toBeLessThan(22);
    expect(-foot.z).toBeLessThan(-hand.z);
  });
  it('lets the tail out in a handbrake turn', () => {
    let slide = 0; const v = drive({ ...createVehicle('car', { x: 0, z: 0, yaw: 0 }), speed: 16 }, 1.5, [], [0, 1, true], s => { slide = Math.max(slide, Math.abs(s.lateralSpeed!)); });
    expect(-v.yaw).toBeGreaterThan(.8); expect(slide).toBeGreaterThan(3); expect(vehicleSpeed(v)).toBeLessThan(CAR_HANDLING.topSpeed / 4);
  });
});

it('spaces shots evenly however their news arrives, without falling behind', () => {
  const pacer = createShotPacer(.12), heard: number[] = [];
  for (let frame = 0, shots = 0; frame < 180; frame++) {
    const now = frame / 60, fired = Math.floor(Math.floor(now / .1 + 1e-6) * .1 / .12 + 1e-6);
    pacer.add(fired - shots); shots = fired;
    if (pacer.due(now)) heard.push(now);
  }
  const gaps = heard.slice(3).map((t, i) => t - heard[i + 2]);
  expect(Math.min(...gaps)).toBeGreaterThan(.1); expect(Math.max(...gaps)).toBeLessThan(.17); expect(heard.length).toBeGreaterThan(22);
});

describe('in a match', () => {
  const spawns = { car: { x: 0, z: 0, yaw: 0 }, helicopter: { x: 60, z: 60, yaw: 0 } };
  const environment = { move: (p: { x: number; z: number }, dx: number, dz: number) => ({ x: p.x + dx, z: p.z + dz }), spawns: [{ x: 3, z: 0 }, { x: 40, z: 40 }], bounds: { minX: -100, maxX: 100, minZ: -100, maxZ: 100 } } as unknown as ArenaEnvironment;
  /** Players join the two sides in turn: the driver and their mate on one, the enemy on the other. A wall stands between everybody, so no bot shoots, except while `sight.open`: boarding needs a clear way. */
  const sight = { open: false };
  function match() {
    const area = { ...TDM_AREAS[0], bounds: environment.bounds!, spawns: { alpha: [{ x: 60, z: 60 }], bravo: [{ x: -60, z: 60 }] }, patrols: [{ x: 60, z: 80 }, { x: -60, z: 80 }] };
    const arena = createArena([], 0, 'mixed', { ...environment, teamDeathmatch: area }, { spawns }, undefined, () => sight.open ? Infinity : 0);
    arena.addPlayer('driver', 'Driver'); arena.addPlayer('enemy', 'Enemy'); arena.addPlayer('mate', 'Mate');
    return arena;
  }
  const at = (x: number, z: number) => ({ x, y: 1.75, z, yaw: 0, pitch: 0, weapon: 0, playing: true });
  const go = { forward: 1, steer: 0, lift: 0, brake: false, boost: false, fire: false };
  it('fires the roof gun at its own rate on a clock that does not divide it', () => {
    const arena = createArena([], 0, 'mixed', environment, { spawns });
    arena.addPlayer('driver', 'Driver'); arena.placePlayer('driver', { x: 3, y: 1.75, z: 0 }); arena.setInput('driver', at(3, 0));
    expect(arena.vehicleAction('driver', 'enter', 'car')).toBe(true);
    for (let i = 0; i < 240; i++) { arena.setInput('driver', { ...at(0, 0), vehicleControls: { ...go, forward: 0, fire: true, aim: { x: 0, y: 2, z: -50 } } }); arena.step(.05); }
    const car = arena.snapshot().vehicles!.find(v => v.kind === 'car')!;
    expect(Math.abs(car.shots - 12 / VEHICLE_COMBAT.car.interval)).toBeLessThanOrEqual(1);
  });
  it.each([['enemy', true], ['mate', false]] as const)('running down the %s hurts them: %s', (id, hurt) => {
    const arena = match(), people = arena.snapshot().actors;
    expect(people.find(a => a.id === id)!.team === people.find(a => a.id === 'driver')!.team).toBe(!hurt);
    for (let i = 0; i < 120; i++) { arena.setInput('driver', at(3, 0)); arena.setInput(id, at(40, 40)); arena.step(.05); }
    arena.placePlayer('driver', { x: 3, y: 1.75, z: 0 }); arena.setInput('driver', at(3, 0));
    sight.open = true; expect(arena.vehicleAction('driver', 'enter', 'car')).toBe(true); sight.open = false;
    arena.placePlayer(id, { x: .4, y: 1.75, z: -25 });
    const before = arena.snapshot().actors.find(a => a.id === id)!;
    expect(before.alive).toBe(true);
    for (let i = 0; i < 60; i++) { arena.setInput('driver', { ...at(0, 0), vehicleControls: go }); arena.step(.05); }
    const { actors, vehicles } = arena.snapshot(), walker = actors.find(a => a.id === id)!, car = vehicles!.find(v => v.kind === 'car')!;
    expect(car.z).toBeLessThan(-30);
    expect(walker.alive).toBe(!hurt); expect(walker.health).toBe(hurt ? 0 : before.health);
    // Spared or not, nobody is left inside the car or carried along on it.
    if (!hurt) { expect(Math.abs(walker.x)).toBeGreaterThan(1.5); expect(walker.z).toBeCloseTo(-25, 0); }
    if (hurt) expect({ kills: actors.find(a => a.id === 'driver')!.kills, by: arena.snapshot().feed.at(-1)?.killerId }).toEqual({ kills: 1, by: 'driver' });
  });
});

it('hurts nobody at walking pace and kills somebody unhurt at speed', () => {
  expect(runOverDamage(2.5)).toBe(0); expect(runOverDamage(8.3)).toBeGreaterThan(25); expect(runOverDamage(8.3)).toBeLessThan(60); expect(runOverDamage(12.5)).toBeGreaterThan(100);
  expect(besideHull({ x: 0, z: 0, yaw: 0 }, size, { x: 2, z: 0 })).toEqual([]);
});
