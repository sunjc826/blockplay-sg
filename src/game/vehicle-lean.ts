import type { MotorVehicleKind } from './vehicle-rules';

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const damp = (a: number, b: number, rate: number, dt: number) => b + (a - b) * Math.exp(-rate * dt);
const turned = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/**
 * How the body sits on its springs or under its rotor, read from the motion it
 * is shown making, so a hull flown by a bot or by another player leans too.
 * Pitch is positive nose-up and roll positive left-side-down, as the models are rotated.
 */
export function createVehicleLean(kind: MotorVehicleKind) {
  let pitch = 0, roll = 0, speed = 0, yaw = 0, fresh = true;
  return {
    get pitch() { return pitch; }, get roll() { return roll; },
    reset() { pitch = roll = 0; fresh = true; },
    /** `level` settles the body: a wreck, an empty parked hull, or a player who asked for less motion. */
    advance(v: { yaw: number; speed: number }, dt: number, level = false) {
      if (fresh || dt <= 0) { speed = v.speed; yaw = v.yaw; fresh = false; if (level) pitch = roll = 0; return; }
      // A respawn or a collision changes these in one frame; neither is a manoeuvre.
      const yawRate = clamp(turned(yaw, v.yaw) / dt, -2, 2), surge = clamp((v.speed - speed) / dt, -30, 30);
      speed = v.speed; yaw = v.yaw;
      if (level) { pitch = roll = 0; return; }
      // Rolling to a stop on a lifted throttle is too gentle to move the body.
      const push = surge - clamp(surge, -2.5, 2.5);
      let wantPitch = 0, wantRoll = 0;
      if (kind === 'car') {
        // Springs: the body rolls out of the corner, squats under power and dives on the brakes.
        wantRoll = clamp(-yawRate * v.speed * .0055, -.07, .07);
        wantPitch = clamp(push * .0045, -.05, .035);
      } else {
        // Rotor disc: the nose goes down to gather speed and the airframe banks into the turn.
        wantRoll = clamp(yawRate * v.speed * .022, -.45, .45);
        wantPitch = clamp(-v.speed * .007 - surge * .006, -.32, .32);
      }
      const rate = kind === 'car' ? 7 : 4;
      pitch = damp(pitch, wantPitch, rate, dt); roll = damp(roll, wantRoll, rate, dt);
      if (!wantPitch && Math.abs(pitch) < 2e-4) pitch = 0;
      if (!wantRoll && Math.abs(roll) < 2e-4) roll = 0;
    },
  };
}
