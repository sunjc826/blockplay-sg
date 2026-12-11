import { expect, it } from 'vitest';
import { createVehicleLean } from './vehicle-lean';

const settle = (lean: ReturnType<typeof createVehicleLean>, at: (t: number) => { yaw: number; speed: number }, level = false) => {
  for (let i = 0; i <= 40; i++) lean.advance(at(i * .05), .05, level);
};
it('rolls a car out of a corner and a helicopter into it', () => {
  const car = createVehicleLean('car'), helicopter = createVehicleLean('helicopter');
  // Yaw falls in a right turn.
  const right = (t: number) => ({ yaw: -t * .6, speed: 15 });
  settle(car, right); settle(helicopter, right);
  expect(car.roll).toBeGreaterThan(.03); expect(car.roll).toBeLessThanOrEqual(.07);
  expect(helicopter.roll).toBeLessThan(-.15); expect(helicopter.pitch).toBeLessThan(-.05);
  settle(car, () => ({ yaw: -1.2, speed: 15 }));
  expect(Math.abs(car.roll)).toBeLessThan(.001);
});
it('squats under power, dives on the brakes and stays level when asked', () => {
  const car = createVehicleLean('car');
  settle(car, t => ({ yaw: 0, speed: t * 8 })); expect(car.pitch).toBeGreaterThan(.02);
  settle(car, t => ({ yaw: 0, speed: 16 - t * 8 })); expect(car.pitch).toBeLessThan(-.02);
  const helicopter = createVehicleLean('helicopter');
  settle(helicopter, t => ({ yaw: 0, speed: t * 10 })); const gathering = helicopter.pitch;
  settle(helicopter, () => ({ yaw: 0, speed: 20 })); expect(gathering).toBeLessThan(helicopter.pitch); expect(helicopter.pitch).toBeCloseTo(-.14);
  settle(helicopter, t => ({ yaw: -t, speed: 20 }), true);
  expect(Math.abs(helicopter.pitch) + Math.abs(helicopter.roll)).toBeLessThan(.001);
  // A respawn is not a manoeuvre.
  const moved = createVehicleLean('car'); moved.advance({ yaw: 0, speed: 0 }, .05); moved.advance({ yaw: 3, speed: 0 }, .05);
  expect(moved.roll).toBe(0);
});
