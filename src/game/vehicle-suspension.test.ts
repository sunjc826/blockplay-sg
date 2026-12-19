import { describe, expect, it } from 'vitest';
import { CAR_GROUND, createVehicle, driveVehicle, type VehicleState } from './vehicle-rules';
import { createCarSuspension, WHEEL_TRAVEL } from './vehicle-suspension';

/** Open ground, rising as `ground` says north of the start (the car faces -z at yaw 0). */
const world = (ground: (x: number, z: number) => number) => ({ minX: -400, maxX: 400, minZ: -400, maxZ: 400, groundHeight: ground });
const kerb = (height: number, at = -10) => (_x: number, z: number) => z < at ? height : 0;
const start = (): VehicleState => ({ ...createVehicle('car', { x: 0, z: 0, yaw: 0 }), y: .13 });
const drive = (bounds: ReturnType<typeof world>, seconds: number, speed?: number, v = start()) => {
  if (speed !== undefined) v.speed = speed;
  const states: VehicleState[] = [];
  for (let t = 0; t < seconds; t += 1 / 60) { v = driveVehicle(v, speed === undefined ? 1 : speed / 20, 0, false, 1 / 60, [], bounds).state; states.push(v); }
  return states;
};

describe('a car on kerbs', () => {
  it('rides up a kerb and off it again, paying a little speed to mount it', () => {
    const up = drive(world(kerb(.2)), 3, 10), at = up.findIndex(v => v.y > .2);
    expect(at).toBeGreaterThan(0);
    expect(up.at(-1)!.z).toBeLessThan(-20); expect(up.at(-1)!.y).toBeCloseTo(.33);
    // Mounting costs most of a metre a second (what the grade allows of the rise is free); a flat road holds it.
    const flat = drive(world(() => 0), 3, 10);
    expect(up[at].speed).toBeLessThan(up[at - 1].speed - .2 * CAR_GROUND.scrub * .5);
    expect(up.at(-1)!.z).toBeGreaterThan(flat.at(-1)!.z);
    const down = drive(world((_x, z) => z < -10 ? 0 : .2), 3, 10, { ...start(), y: .33 });
    expect(down.at(-1)!.z).toBeLessThan(-20); expect(down.at(-1)!.y).toBeCloseTo(.13);
  });
  it('still stops at a step taller than a kerb, at a steep bank, and at a flight of kerb-high steps', () => {
    expect(drive(world(kerb(.5)), 3, 10).at(-1)!.z).toBeGreaterThan(-10);
    const bank = (_x: number, z: number) => Math.max(0, (-10 - z) * .4);
    expect(drive(world(bank), 3, 10).at(-1)!.z).toBeGreaterThan(-10.5);
    const flight = (_x: number, z: number) => z < -10 ? Math.ceil((-10 - z) / .5) * .2 : 0;
    expect(drive(world(flight), 3, 10).at(-1)!.z).toBeGreaterThan(-11);
    // The grade it always took is still driven.
    const ramp = (_x: number, z: number) => Math.max(0, (-10 - z) * .2);
    expect(drive(world(ramp), 3, 10).at(-1)!.z).toBeLessThan(-20);
  });
});

describe('the body on its springs', () => {
  const ride = (ground: (x: number, z: number) => number, z: number, frames = 1) => {
    const springs = createCarSuspension(), v = { x: 0, y: ground(0, z) + .13, z, yaw: 0 };
    springs.advance({ ...v, z: 0, y: ground(0, 0) + .13 }, ground, 1 / 60);
    let pose = springs.pose;
    for (let i = 0; i < frames; i++) pose = springs.advance(v, ground, 1 / 60);
    return pose;
  };
  it('sits level and still on flat ground', () => {
    const pose = ride(() => 0, 0, 100);
    expect([pose.heave, pose.pitch, pose.roll, ...pose.wheels]).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });
  it('lifts the front wheels onto a kerb before the body follows, then settles nose-up on it', () => {
    // The front axle is 1.45 m ahead of the centre: put it just past the kerb's edge.
    const ground = kerb(.2, -10);
    const first = ride(ground, -8.7, 1);
    expect(first.wheels[0]).toBeGreaterThan(.15); expect(first.wheels[1]).toBeGreaterThan(.15);
    expect(Math.abs(first.wheels[2])).toBeLessThan(.01); expect(Math.abs(first.wheels[3])).toBeLessThan(.01);
    expect(first.pitch).toBeLessThan(.02);
    const later = ride(ground, -8.7, 120);
    expect(later.pitch).toBeCloseTo(Math.atan2(.2, 2.9), 3);
    expect(later.wheels.every(w => Math.abs(w) < 1e-3)).toBe(true);
  });
  it('overshoots once and comes to rest, never further from its wheels than the springs reach', () => {
    const springs = createCarSuspension(), ground = (_x: number, z: number) => z < -1 ? .2 : 0;
    springs.advance({ x: 0, y: .13, z: 5, yaw: 0 }, ground, 1 / 60);
    let peak = 0;
    for (let z = 5, i = 0; i < 240; i++, z -= 10 / 60) {
      const pose = springs.advance({ x: 0, y: ground(0, z) + .13, z, yaw: 0 }, ground, 1 / 60);
      peak = Math.max(peak, pose.heave);
      for (const w of pose.wheels) expect(Math.abs(w)).toBeLessThanOrEqual(WHEEL_TRAVEL);
    }
    expect(peak).toBeGreaterThan(.005);
    expect(springs.pose.heave).toBe(0); expect(springs.pose.pitch).toBe(0);
  });
  it('rides a steady slope without lagging behind it', () => {
    const springs = createCarSuspension(), slope = (_x: number, z: number) => -z * .2;
    let pose = springs.pose;
    for (let z = 0, i = 0; i < 240; i++, z -= 15 / 60) pose = springs.advance({ x: 0, y: slope(0, z) + .13, z, yaw: 0 }, slope, 1 / 60);
    expect(pose.heave).toBeCloseTo(0, 3); expect(pose.pitch).toBeCloseTo(Math.atan(.2), 3);
  });
  it('banks with the ground across it, whichever way it faces', () => {
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 4]) {
      const ground = (x: number) => x * .1, springs = createCarSuspension();
      const pose = springs.advance({ x: 0, y: .13, z: 0, yaw }, ground, 1 / 60, true);
      // Facing -z the car's right is +x, uphill, so its left side is the low one.
      expect(pose.roll).toBeCloseTo(Math.atan(.1) * Math.cos(yaw), 3);
      expect(pose.pitch).toBeCloseTo(-Math.atan(.1) * Math.sin(yaw), 3);
    }
  });
  it('snaps to the ground when motion is reduced and when the car is moved a long way', () => {
    const ground = kerb(.2, -10), springs = createCarSuspension();
    springs.advance({ x: 0, y: .13, z: 0, yaw: 0 }, ground, 1 / 60);
    const reduced = springs.advance({ x: 0, y: .13, z: -8.7, yaw: 0 }, ground, 1 / 60, true);
    expect(reduced.pitch).toBeCloseTo(Math.atan2(.2, 2.9), 6); expect(reduced.wheels.every(w => w === 0)).toBe(true);
    const moved = springs.advance({ x: 200, y: 5.13, z: 0, yaw: 0 }, () => 5, 1 / 60);
    expect(moved.heave).toBe(0); expect(moved.pitch).toBe(0);
  });
});
