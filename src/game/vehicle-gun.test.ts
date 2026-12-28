import { describe, expect, it } from 'vitest';
import { GUN_SWING, createGunKick, swingGun } from './vehicle-gun';
import { createSharedVehicle, gunAngles } from './vehicle-seats';
import { createArena, type ArenaEnvironment } from './arena-rules';
import { gunshotTone, mountedTone } from './gunshot-audio';

const car = () => createSharedVehicle('car', { x: 0, z: 0, yaw: 0 });
const round = (degrees: number, far = 60) => ({ x: -Math.sin(degrees * Math.PI / 180) * far, y: 2.5, z: -Math.cos(degrees * Math.PI / 180) * far });
/** Seconds to come within half a degree. */
function timeTo(degrees: number, dt = .05) { const gun = car(); for (let t = dt; t < 10; t += dt) if (swingGun(gun, round(degrees), dt) < .009) return t; return Infinity; }

describe('swinging the roof gun', () => {
  it('takes time over a big swing, little over a small one, and the same on any clock', () => {
    expect(timeTo(180)).toBeGreaterThan(1.1); expect(timeTo(180)).toBeLessThan(1.6);
    expect(timeTo(90)).toBeGreaterThan(.55); expect(timeTo(90)).toBeLessThan(.95);
    expect(timeTo(5)).toBeLessThanOrEqual(.2);
    expect(Math.abs(timeTo(120) - timeTo(120, 1 / 60))).toBeLessThan(.1);
  });
  it('goes the short way round and never past its mark', () => {
    const gun = car(); gun.gunYaw = 3; let last = Infinity;
    for (let i = 0; i < 40; i++) { const off = swingGun(gun, round(-175), .05); expect(off).toBeLessThanOrEqual(last + 1e-9); last = off; expect(Math.abs(gun.gunYaw)).toBeLessThanOrEqual(Math.PI); }
    expect(last).toBeCloseTo(0);
  });
  it('stays on somebody running past', () => {
    const gun = car(); let worst = 0;
    // Ten metres off at a sprint: about as fast as anybody on foot crosses.
    for (let t = 0; t < 2; t += .05) { const off = swingGun(gun, { x: -6 + t * 6, y: 2.5, z: -10 }, .05); if (t > .6) worst = Math.max(worst, off); }
    expect(worst).toBeLessThan(.005); expect(GUN_SWING.car.follow).toBeGreaterThan(.6);
  });
});

describe('its kick', () => {
  it('slams back and is home again before the next round', () => {
    const kick = createGunKick('car'); kick.shot(0, () => .5); kick.advance(.016); expect(kick.sample().back).toBeGreaterThan(.07);
    kick.advance(.104); expect(kick.sample().back).toBeLessThan(.001);
  });
  it('rocks the hull away from where it points, a little, and lets it settle', () => {
    for (const [bearing, axis, sign] of [[0, 'pitch', 1], [Math.PI, 'pitch', -1], [Math.PI / 2, 'roll', -1]] as const) {
      const kick = createGunKick('car'); let sum = 0;
      for (let i = 0; i < 240; i++) { if (i % 7 === 0) kick.shot(bearing, () => .5); kick.advance(1 / 60); sum += kick.sample()[axis]; expect(Math.abs(kick.sample()[axis])).toBeLessThanOrEqual(.022); }
      expect(sum / 240 * sign).toBeGreaterThan(.003);
      for (let i = 0; i < 180; i++) kick.advance(1 / 60);
      expect(Math.abs(kick.sample()[axis])).toBeLessThan(.0002);
    }
  });
  it('is not shown to somebody who asked for less motion', () => {
    const kick = createGunKick('car'); kick.shot(0); kick.advance(.01); expect(kick.sample(true)).toEqual({ back: 0, climb: 0, pitch: 0, roll: 0 });
  });
});

describe('on the host', () => {
  const environment = { move: (p: { x: number; z: number }, dx: number, dz: number) => ({ x: p.x + dx, z: p.z + dz }), spawns: [{ x: 3, z: 0 }], bounds: { minX: -100, maxX: 100, minZ: -100, maxZ: 100 } } as unknown as ArenaEnvironment;
  it('comes round at that speed, fires where it points, and turns with the car when nobody holds it', () => {
    const arena = createArena([], 0, 'mixed', environment, { spawns: { car: { x: 0, z: 0, yaw: 0 }, helicopter: { x: 60, z: 60, yaw: 0 } } });
    arena.addPlayer('driver', 'Driver'); arena.placePlayer('driver', { x: 3, y: 1.75, z: 0 });
    const input = { x: 0, y: 1.75, z: 0, yaw: 0, pitch: 0, weapon: 0, playing: true }, controls = { forward: 0, steer: 0, lift: 0, brake: false, boost: false, fire: true, aim: round(180) };
    arena.setInput('driver', { ...input, x: 3 }); expect(arena.vehicleAction('driver', 'enter', 'car')).toBe(true);
    const gun = () => arena.snapshot().vehicles!.find(v => v.kind === 'car')!;
    for (let i = 0; i < 10; i++) { arena.setInput('driver', { ...input, vehicleControls: controls }); arena.step(.05); }
    expect(Math.abs(gun().gunYaw)).toBeGreaterThan(1.2); expect(Math.abs(gun().gunYaw)).toBeLessThan(1.5); expect(gun().shots).toBeGreaterThan(2);
    for (let i = 0; i < 40; i++) { arena.setInput('driver', { ...input, vehicleControls: controls }); arena.step(.05); }
    expect(Math.abs(gun().gunYaw)).toBeCloseTo(gunAngles(gun(), round(180)).yaw, 1);
    const before = gun().gunYaw - gun().yaw;
    for (let i = 0; i < 40; i++) { arena.setInput('driver', { ...input, vehicleControls: { ...controls, forward: 1, steer: 1, fire: false, aim: undefined } }); arena.step(.05); }
    expect(Math.abs(gun().yaw)).toBeGreaterThan(.5); expect(Math.cos(gun().gunYaw - gun().yaw - before)).toBeCloseTo(1, 5);
  });
});

it('sounds heavier than the same gun carried', () => {
  const carried = gunshotTone(7.62, 60, 0, true), mounted = mountedTone(carried);
  for (const key of ['level', 'thump', 'thumpLength', 'sampleBassDb', 'bodyLength'] as const) expect(mounted[key]).toBeGreaterThan(carried[key]);
  expect(mounted.thumpTo).toBeLessThan(carried.thumpTo); expect(mounted.sample).toBe(carried.sample);
});
