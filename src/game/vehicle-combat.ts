import type { VehicleKind, VehicleState } from './vehicle-rules';
import { muzzleBallistics, type BallisticSpec } from './fps-ballistics';

/** Vehicle ammunition belongs to the hull, never to the player's inventory. */
export const VEHICLE_COMBAT = {
  car: { health: 720, ammo: 240, name: 'Roof GPMG', damage: 60, interval: .12, range: 180, blastRadius: 9, blastDamage: 240, caliberMm: 7.62, ballistics: muzzleBallistics(840) },
  helicopter: { health: 1080, ammo: 400, name: 'Chin HMG', damage: 95, interval: .15, range: 240, blastRadius: 12, blastDamage: 320, caliberMm: 12.7, ballistics: muzzleBallistics(890) },
  'dragon-boat-red': { health: 300, ammo: 0, name: 'Paddles · unarmed', damage: 0, interval: 1, range: 0, blastRadius: 0, blastDamage: 0, caliberMm: 0, ballistics: muzzleBallistics(1) },
  'dragon-boat-gold': { health: 300, ammo: 0, name: 'Paddles · unarmed', damage: 0, interval: 1, range: 0, blastRadius: 0, blastDamage: 0, caliberMm: 0, ballistics: muzzleBallistics(1) },
} satisfies Record<VehicleKind, { health: number; ammo: number; name: string; damage: number; interval: number; range: number; blastRadius: number; blastDamage: number; caliberMm: number; ballistics: BallisticSpec }>;
/** Upward shove (m/s) and spin (rad/s) from the hull's own explosion. A helicopter that loses its tail rotor spins hard. */
const WRECK_KICK = { car: { climb: 5.5, spin: .9 }, helicopter: { climb: 2.5, spin: 2.4 } } as const;
/**
 * The share of a gun round's damage that a car's or a helicopter's hull takes, by calibre. Rifle, carbine, light machine
 * gun and pistol rounds barely mark it, full-power 7.62 a little more, the .408 more again; 12.7 mm, grenades and
 * explosions take their whole toll. A squad emptying magazines into one can still bring it down, but one soldier with
 * a rifle cannot. A dragon boat is wood and takes every round whole, as does a round of unknown calibre.
 */
export function hullShare(kind: VehicleKind, caliberMm?: number) {
  if (kind !== 'car' && kind !== 'helicopter' || caliberMm === undefined || !Number.isFinite(caliberMm)) return 1;
  return caliberMm >= 12.7 ? 1 : caliberMm >= 10 ? .6 : caliberMm >= 7 && caliberMm < 8 ? .4 : .25;
}
export type VehicleDamageStage = 'intact' | 'damaged' | 'smoking' | 'critical' | 'destroyed';
export function vehicleDamageStage(v: Pick<VehicleState, 'kind' | 'health'>): VehicleDamageStage {
  const ratio = v.health / VEHICLE_COMBAT[v.kind].health;
  return ratio <= 0 ? 'destroyed' : ratio <= .25 ? 'critical' : ratio <= .5 ? 'smoking' : ratio <= .75 ? 'damaged' : 'intact';
}
export function damageVehicle(v: VehicleState, damage: number) {
  if (!Number.isFinite(damage) || damage <= 0 || v.health <= 0) return false;
  v.health = Math.max(0, v.health - damage);
  if (v.health > 0) return false;
  if (VEHICLE_COMBAT[v.kind].blastRadius <= 0) v.speed = v.climb = v.lateralSpeed = v.yawSpeed = 0;
  else {
    // The hull keeps its momentum and the blast adds a kick; see stepVehicleWreck.
    const kick = WRECK_KICK[v.kind as keyof typeof WRECK_KICK], side = Math.sign(v.lateralSpeed || v.yawSpeed || 0) || (Math.sin(v.x * 12.9898 + v.z * 78.233) < 0 ? -1 : 1);
    v.climb += kick.climb; v.yawSpeed = side * kick.spin;
  }
  return true; // Exactly one destruction event, even during a chain explosion.
}
/**
 * `tick` is how often the caller asks, in seconds. A round due before the next time of asking goes now, and the one after
 * it is counted from when it was due, so a gun keeps its rate on a clock that does not divide it.
 */
export function fireVehicleWeapon(v: VehicleState, tick = 0) {
  if (v.health <= 0 || v.ammo <= 0 || v.weaponCooldown > Math.max(0, tick - 1e-9)) return false;
  v.ammo--; v.weaponCooldown += VEHICLE_COMBAT[v.kind].interval;
  return true;
}
/** Forgive bumps up to 5 m/s; harder impacts grow quadratically at a forgiving hull-damage scale. */
export function vehicleCollisionDamage(impactSpeed: number) {
  return Number.isFinite(impactSpeed) ? Math.max(0, Math.abs(impactSpeed) - 5) ** 2 * .5 : 0;
}
/** Being hit by a car: nothing at walking pace, a bad knock at 30 km/h, and death to somebody unhurt from about 45. */
export function runOverDamage(speed: number) {
  return Number.isFinite(speed) ? Math.max(0, Math.abs(speed) - RUN_OVER.harmless) ** 2 * 1.3 : 0;
}
/** Metres a second below which nobody is hurt, seconds before the same person can be hurt again, and the share of its speed a car keeps. */
export const RUN_OVER = { harmless: 3, again: .8, keeps: .93, aside: 9 } as const;
/** Stepping off at walking pace is safe; faster bailouts injure the body, bypassing inserts. */
export function vehicleExitDamage(v: VehicleState) {
  return v.kind === 'car' ? Math.max(0, Math.hypot(v.speed, v.lateralSpeed ?? 0) - 3) ** 2 * .5 : 0;
}
