import type { MotorVehicleKind } from './vehicle-rules';
import { gunAngles, type SharedVehicle } from './vehicle-seats';

/**
 * How a mounted gun handles: how fast it swings, and how it, the hull under it and its barrel take each round.
 * The host swings the gun that fires; whoever holds it swings their own copy the same way, so it answers at once.
 */
const turned = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const clamp = (n: number, limit: number) => Math.max(-limit, Math.min(limit, n));

/** Radians a second: the most a gun is swung, and what it always manages, so that anything slower than that is followed exactly. */
export const GUN_SWING = {
  car: { turn: 2.8, lift: 1.7, follow: .8 },
  // The nose gun follows the pilot's sight by motor.
  helicopter: { turn: 7, lift: 5, follow: 3 },
} as const satisfies Record<MotorVehicleKind, { turn: number; lift: number; follow: number }>;
/** A big swing eases off as it comes on to its mark, this many times what is left a second. */
const SETTLE = 9;
/** How near its mark, in radians, a bot waits for the gun to be before it fires. */
export const GUN_ON_MARK = .07;

const swing = (left: number, most: number, follow: number, dt: number) => clamp(left, Math.max(follow, Math.min(most, Math.abs(left) * SETTLE)) * dt);
/** Swings a gun toward a point for `dt` seconds. Returns how far off it still is, in radians. */
export function swingGun(gun: Pick<SharedVehicle, 'kind' | 'x' | 'y' | 'z' | 'yaw' | 'gunYaw' | 'gunPitch'>, aim: { x: number; y: number; z: number }, dt: number) {
  const limits = GUN_SWING[gun.kind as MotorVehicleKind], want = gunAngles(gun, aim);
  gun.gunYaw = turned(0, gun.gunYaw + swing(turned(gun.gunYaw, want.yaw), limits.turn, limits.follow, dt));
  gun.gunPitch += swing(want.pitch - gun.gunPitch, limits.lift, limits.follow, dt);
  return Math.hypot(turned(gun.gunYaw, want.yaw) * Math.cos(want.pitch), want.pitch - gun.gunPitch);
}

export interface GunKickPose {
  /** Metres the gun is back on its mount, and radians its muzzle is up. */
  back: number; climb: number;
  /** The hull's answer: nose up, left side down, both in radians. */
  pitch: number; roll: number;
}
const KICK = {
  car: { back: .075, climb: .014, shove: .085 },
  helicopter: { back: .09, climb: .008, shove: 0 },
} as const satisfies Record<MotorVehicleKind, { back: number; climb: number; shove: number }>;
/** Seconds the gun takes to slam back, and then to run forward again: just inside the time between rounds. */
const SLAM = .016, RETURN = .1;
/** The springs under the hull: how fast they swing, and how soon they stop. */
const SPRING = 11, DAMPING = .32, ROCK_LIMIT = .022;

/** What the gun and the hull are seen to do. Nothing here moves where the rounds go. */
export function createGunKick(kind: MotorVehicleKind) {
  const { back, climb, shove } = KICK[kind];
  let age = Infinity, uneven = 1, pitch = 0, roll = 0, pitchSpeed = 0, rollSpeed = 0;
  return {
    reset() { age = Infinity; pitch = roll = pitchSpeed = rollSpeed = 0; },
    /** A round goes, with the gun turned this far to the left of the bonnet. */
    shot(bearing: number, random: () => number = Math.random) {
      age = 0; uneven = .85 + random() * .3;
      // The gun sits on the roof, so it pushes the top of the hull away from where it points.
      pitchSpeed += Math.cos(bearing) * shove * uneven; rollSpeed -= Math.sin(bearing) * shove * 1.3 * uneven;
    },
    advance(dt: number) {
      if (!Number.isFinite(dt) || dt <= 0) return;
      age += dt;
      for (let left = Math.min(dt, .25); left > 1e-9; left -= 1 / 120) {
        const step = Math.min(left, 1 / 120);
        pitchSpeed -= (SPRING * SPRING * pitch + 2 * DAMPING * SPRING * pitchSpeed) * step; rollSpeed -= (SPRING * SPRING * roll + 2 * DAMPING * SPRING * rollSpeed) * step;
        pitch = clamp(pitch + pitchSpeed * step, ROCK_LIMIT); roll = clamp(roll + rollSpeed * step, ROCK_LIMIT);
      }
      if (age > 1 && Math.abs(pitch) + Math.abs(roll) + Math.abs(pitchSpeed) + Math.abs(rollSpeed) < 2e-4) pitch = roll = pitchSpeed = rollSpeed = 0;
    },
    sample(reducedMotion = false): GunKickPose {
      if (reducedMotion) return { back: 0, climb: 0, pitch: 0, roll: 0 };
      const out = age < SLAM ? age / SLAM : Math.max(0, 1 - (age - SLAM) / RETURN) ** 2;
      return { back: back * out * uneven, climb: climb * out * uneven, pitch, roll };
    },
  };
}
