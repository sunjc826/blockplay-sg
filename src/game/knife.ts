/**
 * The knife everybody carries: a jab with the gun coming straight back, or held out in place of it.
 *
 * Two jabs from the front, one from behind, whatever armour is worn (the owner's choice, 2026-12-24). The match host alone
 * decides what a jab lands on (`stab` in arena-rules), for players and bots alike.
 */
type At = { x: number; y: number; z: number };
export const KNIFE = {
  /** Metres from the eye to the body, and how far off the aim, sideways, a jab still finds somebody. */
  reach: 2, sweep: Math.PI / 5,
  /** Share of full health one jab from the front takes. */
  front: .5,
  /** Within this of straight behind them, it is from behind. */
  back: Math.PI / 3,
  /** Seconds from one jab to the next. The host allows a guest's a little early, since the way there is never even. */
  interval: .75, early: .1,
  /** Seconds after a jab before the gun can fire. */
  recover: .45,
  /** Held this long, the key keeps the knife out. */
  hold: .28,
  /** How hard a jab from the front throws a bot's aim, 0 to 1. */
  flinch: .8,
} as const;
/** The point of a standing, crouching or lying body nearest the eye that jabs at it. `y` is the victim's own eye. */
export function knifePoint(from: At, victim: At & { prone?: boolean }): At {
  const low = victim.prone ? victim.y - .2 : victim.y - 1.1;
  return { x: victim.x, y: Math.max(low, Math.min(victim.y, from.y)), z: victim.z };
}
/** How far a jab has to go to reach them, or Infinity when they are too far or too far off to the side. */
export function knifeReach(from: At, direction: At, victim: At & { prone?: boolean }): number {
  const to = knifePoint(from, victim), dx = to.x - from.x, dz = to.z - from.z, far = Math.hypot(dx, to.y - from.y, dz), flat = Math.hypot(dx, dz), aim = Math.hypot(direction.x, direction.z);
  if (far > KNIFE.reach) return Infinity;
  // Right on top of each other, or looking straight down at somebody lying there: no side to be off to.
  if (flat < .35 || aim < .2) return far;
  return (dx * direction.x + dz * direction.z) / (flat * aim) >= Math.cos(KNIFE.sweep) ? far : Infinity;
}
/** What a jab from `from` would do to them: nothing, a jab, or the one from behind. Screens show the last by how the knife is held. */
export function knifeStroke(from: At, direction: At, victim: At & { yaw: number; prone?: boolean }): 'front' | 'back' | null {
  return knifeReach(from, direction, victim) === Infinity ? null : fromBehind(from, victim) ? 'back' : 'front';
}
/** Whether `from` stands behind somebody facing `yaw`. */
export function fromBehind(from: { x: number; z: number }, victim: { x: number; z: number; yaw: number }): boolean {
  const dx = from.x - victim.x, dz = from.z - victim.z, flat = Math.hypot(dx, dz);
  return flat > 1e-3 && (dx * Math.sin(victim.yaw) + dz * Math.cos(victim.yaw)) / flat >= Math.cos(KNIFE.back);
}
