/**
 * How the car's body rides its four springs, for the rendered model only. Each wheel follows the ground under
 * it, and the body follows the wheels on a spring and a damper. So a kerb lifts one wheel first, the body thumps
 * up after it and settles, while a steady slope is ridden without lag, because the damper works on how fast the
 * body moves against the wheels, as a real one does. It is read from where the car is shown, as `vehicle-lean`
 * is, so a car driven by a bot or by another player rides the same way. The simulated car does not change.
 *
 * Pitch is positive nose-up and roll positive left-side-down, as the models are rotated. The model's front is -z.
 */

/** Wheel centres in the car model's frame: front left, front right, rear left, rear right. */
export const CAR_WHEELS = [[-1.01, -1.45], [1.01, -1.45], [-1.01, 1.45], [1.01, 1.45]] as const;
/** How far a wheel can move up or down from where it rests on the body. */
export const WHEEL_TRAVEL = .22;
const TRACK = CAR_WHEELS[1][0] - CAR_WHEELS[0][0], BASE = CAR_WHEELS[2][1] - CAR_WHEELS[0][1];
/** About one and a half bounces a second, settling after one small overshoot. */
const OMEGA = 2 * Math.PI * 1.5, ZETA = .45, STIFF = OMEGA * OMEGA, DAMPING = 2 * ZETA * OMEGA;
const TICK = 1 / 120;
/** Further than this from where the wheels put it, the car was moved, not driven: the body goes straight there. */
const TELEPORT = 1.5;

/** One way the body moves (up, nose, side), held in world terms, with the ground it rides on last seen at `ground`. */
interface Axis { at: number; rate: number; ground: number }

export interface CarPose {
  /** Body height above or below where the simulation puts the car. */
  heave: number; pitch: number; roll: number;
  /** Each wheel's shift up (positive) or down from its rest place on the body, in `CAR_WHEELS` order. */
  wheels: [number, number, number, number];
}

export function createCarSuspension() {
  const axes = { heave: { at: 0, rate: 0, ground: 0 }, pitch: { at: 0, rate: 0, ground: 0 }, roll: { at: 0, rate: 0, ground: 0 } };
  const pose: CarPose = { heave: 0, pitch: 0, roll: 0, wheels: [0, 0, 0, 0] };
  let fresh = true;
  const snap = (axis: Axis, ground: number) => { axis.at = axis.ground = ground; axis.rate = 0; };
  /** Ride from the ground last seen to `ground` over `dt`, the ground moving at an even rate meanwhile. */
  const ride = (axis: Axis, ground: number, dt: number, reach: number) => {
    const from = axis.ground, groundRate = (ground - from) / dt;
    for (let done = 0; done < dt - 1e-9;) {
      const step = Math.min(TICK, dt - done), under = from + groundRate * done; done += step;
      axis.rate += (STIFF * (under - axis.at) - DAMPING * (axis.rate - groundRate)) * step;
      axis.at += axis.rate * step;
    }
    axis.ground = ground;
    // The bump stops: the body never sits further from the wheels than the springs reach.
    if (axis.at < ground - reach) { axis.at = ground - reach; axis.rate = Math.max(axis.rate, groundRate); }
    else if (axis.at > ground + reach) { axis.at = ground + reach; axis.rate = Math.min(axis.rate, groundRate); }
    if (Math.abs(ground - axis.at) < 1e-4 && Math.abs(axis.rate - groundRate) < 1e-3) { axis.at = ground; axis.rate = groundRate; }
  };
  return {
    pose,
    reset() { for (const axis of Object.values(axes)) snap(axis, 0); pose.heave = pose.pitch = pose.roll = 0; pose.wheels.fill(0); fresh = true; },
    /**
     * `level` rides without springs: the body sits at once on the ground its wheels touch, for a wreck or a
     * player who asked for less motion. `ground` is the district's ground height.
     */
    advance(v: { x: number; y: number; z: number; yaw: number }, ground: (x: number, z: number) => number, dt: number, level = false) {
      const cos = Math.cos(v.yaw), sin = Math.sin(v.yaw);
      const under = CAR_WHEELS.map(([lx, lz]) => ground(v.x + lx * cos + lz * sin, v.z - lx * sin + lz * cos));
      // The simulation rests the car at its centre's ground; whatever it holds above that (a wreck in the air)
      // is kept, and the body rides the average of its wheels' ground instead.
      const centre = ground(v.x, v.z), lift = v.y - centre;
      const want = {
        heave: (under[0] + under[1] + under[2] + under[3]) / 4 + lift,
        pitch: Math.atan2((under[0] + under[1]) / 2 - (under[2] + under[3]) / 2, BASE),
        roll: Math.atan2((under[1] + under[3]) / 2 - (under[0] + under[2]) / 2, TRACK),
      };
      if (fresh || level || !(dt > 0) || Math.abs(want.heave - axes.heave.at) > TELEPORT) {
        snap(axes.heave, want.heave); snap(axes.pitch, want.pitch); snap(axes.roll, want.roll); fresh = false;
      } else {
        dt = Math.min(dt, .1);
        ride(axes.heave, want.heave, dt, WHEEL_TRAVEL * .8);
        ride(axes.pitch, want.pitch, dt, Math.atan2(WHEEL_TRAVEL, BASE / 2));
        ride(axes.roll, want.roll, dt, Math.atan2(WHEEL_TRAVEL, TRACK / 2));
      }
      pose.heave = axes.heave.at - v.y; pose.pitch = axes.pitch.at; pose.roll = axes.roll.at;
      if (Math.abs(pose.heave) < 1e-9) pose.heave = 0;
      // Each wheel reaches down or up to its own ground from where the body now holds it.
      CAR_WHEELS.forEach(([lx, lz], i) => {
        const body = axes.heave.at - lift - lz * Math.tan(axes.pitch.at) + lx * Math.tan(axes.roll.at);
        const reach = under[i] - body;
        pose.wheels[i] = Math.abs(reach) < 1e-6 ? 0 : Math.max(-WHEEL_TRAVEL, Math.min(WHEEL_TRAVEL, reach));
      });
      return pose;
    },
  };
}
