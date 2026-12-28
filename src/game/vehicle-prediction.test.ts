import { expect, it } from 'vitest';
import { driveVehicle, type VehicleWorldBounds } from './vehicle-rules';
import { createSharedVehicle, type SharedVehicle } from './vehicle-seats';
import { createDrivePrediction, createHostClock, DRIVE_PREDICTION, type DriveControls } from './vehicle-prediction';
import type { Obstacle } from './region-collision';
import { CAR_CHASE, createChaseCamera } from './vehicle-chase';

const bounds = { minX: -500, maxX: 500, minZ: -500, maxZ: 500 } as VehicleWorldBounds;
const go = (walls: Obstacle[]) => (v: SharedVehicle, input: DriveControls | undefined, dt: number) => ({ ...v, ...driveVehicle(v, input?.forward ?? 0, input?.steer ?? 0, input?.brake ?? true, dt, walls, bounds).state });
const W = { forward: 1, steer: 0, brake: false };
const turned = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));

/** A host stepping twenty times a second, `lag` seconds away each way, and a driver drawing at `fps`. */
function session(options: { fps: number; lag?: number; walls?: Obstacle[]; hostWalls?: Obstacle[]; seconds: number; keys: (t: number) => DriveControls; host?: (v: SharedVehicle, t: number) => void }) {
  const { fps, lag = 0, walls = [], seconds, keys } = options, step = go(options.hostWalls ?? walls);
  let host = createSharedVehicle('car', { x: 0, z: 0, yaw: 0 }), given: DriveControls | undefined, ticks = 0, sent = -1;
  const up: { at: number; input: DriveControls }[] = [], down: { at: number; state: SharedVehicle; elapsed: number }[] = [{ at: 0, state: host, elapsed: 0 }];
  const own = createDrivePrediction(go(walls)), clock = createHostClock(), frames: { t: number; drawn: SharedVehicle; host: SharedVehicle; error: number }[] = [];
  for (let frame = 0; frame <= seconds * fps; frame++) {
    const t = frame / fps, input = keys(t);
    if (!lag || t - sent >= .05 - 1e-9) { up.push({ at: t + lag, input }); sent = t; }
    while ((ticks + 1) * .05 <= t + 1e-9) {
      const at = ++ticks * .05; while (up.length && up[0].at <= at + 1e-9) given = up.shift()!.input;
      host = step(host, given, .05); options.host?.(host, at); down.push({ at: at + lag, state: { ...host }, elapsed: at });
    }
    let fresh: typeof down[number] | undefined; while (down.length && down[0].at <= t + 1e-9) fresh = down.shift();
    if (fresh) own.accept(fresh.state, clock.at(fresh.elapsed, t) - lag * 2);
    own.advance(input, t);
    const drawn = { ...host }; own.place(drawn, t); frames.push({ t, drawn, host: { ...host }, error: own.error });
  }
  return frames;
}

it('moves the car in the frame the throttle is pressed, before the host has answered', () => {
  const frames = session({ fps: 60, lag: .08, seconds: 1, keys: t => t < .5 ? { ...W, forward: 0 } : W });
  const first = frames.find(f => f.t > .5 + 1.5 / 60)!;
  expect(first.drawn.speed).toBeGreaterThan(.2); expect(first.host.speed).toBe(0);
});

it.each([[60, 0], [144, 0], [30, 0], [60, .05], [144, .1]])('runs evenly at %i frames a second, %f s from the host', (fps, lag) => {
  // Off the line, round a bend, back the other way, off the throttle and on to the brake.
  const frames = session({ fps, lag, seconds: 7, keys: t => ({ forward: t < 5 ? 1 : 0, steer: t < 2 ? 0 : t < 3 ? 1 : t < 4 ? -1 : 0, brake: t > 6 }) });
  for (let i = 2; i < frames.length; i++) {
    const [a, b] = [frames[i - 1], frames[i]], moved = Math.hypot(b.drawn.x - a.drawn.x, b.drawn.z - a.drawn.z);
    // No frame goes further than the speed shown would take it, nor stands still while it says it is moving.
    expect(Math.abs(moved * fps - Math.hypot(b.drawn.speed, b.drawn.lateralSpeed ?? 0))).toBeLessThan(2.5);
    expect(turned(a.drawn.yaw, b.drawn.yaw) * fps).toBeLessThan(2.4);
  }
  expect(Math.max(...frames.map(f => f.error))).toBeLessThan(.6);
  // Once stopped, both agree on where.
  const last = session({ fps, lag, seconds: 10, keys: t => ({ forward: t < 3 ? 1 : 0, steer: t > 1 && t < 2 ? 1 : 0, brake: t > 5 }) }).at(-1)!;
  expect(Math.hypot(last.drawn.x - last.host.x, last.drawn.z - last.host.z)).toBeLessThan(.02); expect(turned(last.drawn.yaw, last.host.yaw)).toBeLessThan(.01);
});

it('stops at a wall as the host does, and does not go into it and come back', () => {
  const walls = [{ minX: -20, maxX: 20, minZ: -30, maxZ: -20 }];
  const frames = session({ fps: 60, lag: .06, walls, seconds: 4, keys: () => W });
  expect(Math.min(...frames.map(f => f.drawn.z))).toBeGreaterThan(-17.65 - .25);
  expect(frames.at(-1)!.drawn.impact!.serial).toBeGreaterThan(0);
});

it('eases over to the host where only the host knew better', () => {
  const frames = session({ fps: 60, lag: .05, seconds: 3, keys: () => W, host: (v, t) => { if (Math.abs(t - 1.5) < .01) v.speed *= .6; } });
  const steps = frames.slice(1).map((f, i) => frames[i].drawn.z - f.drawn.z);
  expect(Math.min(...steps.slice(20))).toBeGreaterThan(0); expect(frames.at(-1)!.error).toBeLessThan(.05);
});

it('waits with a host that has gone quiet, and starts afresh after a reset', () => {
  const own = createDrivePrediction(go([])), v = createSharedVehicle('car', { x: 0, z: 0, yaw: 0 });
  own.accept(v, 0); for (let t = 0; t < 5; t += 1 / 60) own.advance(W, t);
  const drawn = { ...v }; own.place(drawn, 5); expect(-drawn.z).toBeLessThan(13 * DRIVE_PREDICTION.memory ** 2);
  own.reset(); expect(own.active).toBe(false);
  const far = { ...v, x: 90 }; own.place(far, 5.1); expect(far.x).toBe(90);
});

it('hands the hull over without a jump when the driver leaves the wheel', () => {
  const own = createDrivePrediction(go([])), v = createSharedVehicle('car', { x: 0, z: 0, yaw: 0 }); v.speed = 20;
  own.accept(v, 0); own.advance(W, .1); const before = { ...v }; own.place(before, .1);
  own.release(); own.rebase(v); const after = { ...v }; own.place(after, .1); expect(after.z).toBeCloseTo(before.z, 5);
  const later = { ...v }; own.place(later, 1.1); expect(later.z).toBeCloseTo(v.z, 2);
});

it('reads the host clock by its promptest state and follows a restart', () => {
  const clock = createHostClock(); expect(clock.at(1, 11)).toBe(11); expect(clock.at(1.05, 11.09)).toBeCloseTo(11.051);
  expect(clock.at(1.1, 11.1)).toBeCloseTo(11.1); expect(clock.at(0, 20)).toBe(20);
});

it('brings the view round after the car, all of it in the end, and never far behind', () => {
  const chase = createChaseCamera(); let made = 0, hull = 0;
  for (let i = 0; i < 60; i++) { hull += 1.7 / 60; made += chase.turn(1.7 / 60, 1 / 60); expect(hull - made).toBeLessThanOrEqual(CAR_CHASE.swing + 1e-9); }
  expect(hull - made).toBeGreaterThan(.2); for (let i = 0; i < 120; i++) made += chase.turn(0, 1 / 60); expect(made).toBeCloseTo(hull, 3);
  chase.turn(.3, 1 / 60); expect(chase.turn(0, 1 / 60, true)).toBeGreaterThan(.25);
});

it('drops back under power, closes up under braking, and keeps still for less motion', () => {
  const chase = createChaseCamera(), run = (speed: number, seconds: number, still = false) => { let r = chase.follow({ y: 0, speed }, 0, still); for (let i = 0; i < seconds * 60; i++) r = chase.follow({ y: 0, speed }, 1 / 60, still); return r; };
  expect(run(0, 1).distance).toBeCloseTo(8.5); expect(run(20, .3).distance).toBeGreaterThan(9.4);
  const cruise = run(20, 5); expect(cruise.distance).toBeCloseTo(8.5 + CAR_CHASE.pace, 1); expect(cruise.widen).toBeGreaterThan(6);
  expect(run(0, .3).distance).toBeLessThan(cruise.distance - .6); expect(run(20, 2, true)).toEqual({ y: 0, distance: 8.5, widen: 0 });
});

it('comes in at once for a wall and eases back out', () => {
  const chase = createChaseCamera(); expect(chase.clear(9, 9, 1 / 60)).toBe(9); expect(chase.clear(9, 3, 1 / 60)).toBe(3);
  const next = chase.clear(9, 9, 1 / 60); expect(next).toBeGreaterThan(3); expect(next).toBeLessThan(3.5);
  let reach = next; for (let i = 0; i < 240; i++) reach = chase.clear(9, 9, 1 / 60); expect(reach).toBe(9);
});
