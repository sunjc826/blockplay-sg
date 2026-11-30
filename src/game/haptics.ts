/**
 * What the player feels, in the manner of a console shooter: the gun kicks in
 * the hand on every round, a hit thumps low and heavy in proportion to what it
 * took, a blast shakes everything and a death rolls out slowly.
 *
 * A controller has two motors, a heavy low one (`strong`) and a light buzzy one
 * (`weak`), and an Xbox pad has two more in the triggers. A phone has one coarse
 * motor that cannot follow automatic fire and shakes the screen being aimed
 * with, so it is only told about the events worth interrupting a thumb for.
 * Everything here is pure; `lib/gamepad-input` owns the actuators.
 */
export type HapticKind = 'fire' | 'damage' | 'blast' | 'death' | 'land' | 'tap';

export interface Rumble {
  /** Milliseconds. */
  duration: number;
  /** Light, high-frequency motor, 0..1. */
  weak: number;
  /** Heavy, low-frequency motor, 0..1. */
  strong: number;
  /** Right trigger motor on pads that have one, 0..1. */
  trigger: number;
  /** A stronger effect still playing is not cut short by a weaker one. */
  level: number;
}

const unit = (value: number) => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));

/**
 * `strength` is 0..1: for a shot, how hard the weapon kicks; for damage, the
 * share of full health it took; for a landing, how hard the ground came up.
 */
export function rumbleFor(kind: HapticKind, strength = 1): Rumble | null {
  const s = unit(strength);
  switch (kind) {
    // Short enough that an automatic's rounds stay distinct at 700 rpm.
    case 'fire': return { duration: 55 + s * 60, weak: .28 + s * .6, strong: s > .45 ? (s - .45) * 1.5 : 0, trigger: .35 + s * .65, level: 1 };
    case 'land': return s < .15 ? null : { duration: 90, weak: .1, strong: .2 + s * .5, trigger: 0, level: 1 };
    case 'damage': return { duration: 160 + s * 220, weak: .25 + s * .3, strong: .45 + s * .55, trigger: 0, level: 2 };
    case 'blast': return { duration: 420 + s * 180, weak: .8, strong: 1, trigger: 0, level: 3 };
    case 'death': return { duration: 800, weak: .5, strong: 1, trigger: 0, level: 4 };
    case 'tap': return null;
  }
}

/** A light or automatic weapon is below this and stays silent on a phone. */
export const PHONE_FIRE_FLOOR = 0.7;

/** The `navigator.vibrate` pattern for the same event, or null when a phone should stay still. */
export function buzzFor(kind: HapticKind, strength = 1): number | number[] | null {
  const s = unit(strength);
  switch (kind) {
    case 'fire': return s >= PHONE_FIRE_FLOOR ? 22 : null;
    case 'damage': return Math.round(25 + s * 45);
    case 'blast': return 110;
    case 'death': return [140, 70, 220];
    case 'tap': return 12;
    case 'land': return null;
  }
}

/** How hard a weapon kicks in the hand, from its recoil figure (a rifle is about .018). */
export const fireStrength = (recoil: number) => unit(Math.sqrt(Math.max(0, recoil) / .018) * .42);
