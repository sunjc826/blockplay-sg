/**
 * People are solid to each other: friend, enemy, player and bot.
 *
 * A body only ever stops somebody else's own step. It never pushes, so nobody is shoved through a wall, and two people who
 * end up inside each other (a landing, a late snapshot) can always walk out.
 */
export interface Body { x: number; y: number; z: number; alive: boolean; prone?: boolean; swimming?: boolean; vehicle?: unknown; transport?: unknown; lift?: unknown; horse?: { mounted?: boolean }; shield?: number }
export const BODY = {
  /** Metres kept between two people's middles: shoulders brush, a doorway still takes one at a time. */
  gap: .6,
  /** What the host insists on for a player. Smaller, since a guest steers by positions a moment old, and should not be pulled back for it. */
  hostGap: .42,
  /** Further apart than this in height, one is on the stairs or the floor above. */
  height: 1.4,
  /** How far ahead a bot starts to walk round somebody. */
  ahead: 1.5,
  /** Seconds of being walked into before a bot gets out of a teammate's way, how long it steps aside for, and how fast. */
  patience: .35, yield: .55, yieldSpeed: 2.6,
} as const;
/** Lying down, swimming, riding, in a lift or just respawned: not in anybody's way. */
export const bodySolid = (b: Body) => b.alive && !b.prone && !b.swimming && !b.vehicle && !b.transport && b.lift === undefined && !b.horse?.mounted && !((b.shield ?? 0) > 0);
/** A thing in the way may ask for its own distance, and is stepped over from above its `top`. */
type Spot = { x: number; y: number; z: number; gap?: number; top?: number };
const roomFor = (b: Spot, gap: number) => b.gap === undefined ? gap : b.gap * gap / BODY.gap;
const over = (from: Spot, b: Spot) => Math.abs(b.y - from.y) >= BODY.height || b.top !== undefined && from.y - 1.75 >= b.top - .05;
const EPS = 1e-6;
/** The part of a step that the people in the way allow: stopped head on, sliding past at an angle. `by` is who stopped it most. */
export function stepPastBodies<T extends Spot>(from: Spot, dx: number, dz: number, bodies: Iterable<T>, gap: number = BODY.gap): { dx: number; dz: number; by?: T } {
  const wanted = Math.hypot(dx, dz);
  if (wanted < EPS) return { dx, dz };
  let near: T[] | undefined;
  for (const b of bodies) { const g = roomFor(b, gap); if (Math.abs(b.x - from.x) < g + wanted && Math.abs(b.z - from.z) < g + wanted && !over(from, b)) (near ??= []).push(b); }
  if (!near) return { dx, dz };
  let x = from.x + dx, z = from.z + dz, by: T | undefined, most = 0;
  // Whoever is already closer than the gap may stay that close, but no closer.
  const limit = (b: T) => Math.min(roomFor(b, gap), Math.hypot(from.x - b.x, from.z - b.z));
  for (let pass = 0; pass < 3; pass++) for (const b of near) {
    const keep = limit(b), d = Math.hypot(x - b.x, z - b.z);
    if (d >= keep - EPS) continue;
    if (keep - d > most) { most = keep - d; by = b; }
    const nx = d > EPS ? (x - b.x) / d : -dx / wanted, nz = d > EPS ? (z - b.z) / d : -dz / wanted;
    x = b.x + nx * keep; z = b.z + nz * keep;
  }
  // Wedged between several people: stay put.
  if (by && near.some(b => Math.hypot(x - b.x, z - b.z) < limit(b) - 1e-4)) return { dx: 0, dz: 0, by };
  return { dx: x - from.x, dz: z - from.z, by };
}
/** Turns a bot's step to pass somebody ahead of it, on the side it is already nearer to. Two meeting head on both keep left. */
export function steerPastBodies(from: Spot, dx: number, dz: number, bodies: Iterable<Spot>, gap: number = BODY.gap): { dx: number; dz: number } {
  const length = Math.hypot(dx, dz);
  if (length < EPS) return { dx, dz };
  const fx = dx / length, fz = dz / length;
  let nearest: number = BODY.ahead, side = 0;
  for (const b of bodies) {
    const rx = b.x - from.x, rz = b.z - from.z, ahead = rx * fx + rz * fz;
    if (ahead <= 0 || ahead >= nearest || over(from, b)) continue;
    // How far to the walker's left the other one stands; with -z ahead, left is -x.
    const left = rx * fz - rz * fx, clear = roomFor(b, gap) + .1;
    if (Math.abs(left) >= clear) continue;
    nearest = ahead; side = (left > .08 ? -1 : 1) * (1 - Math.abs(left) / clear * .5);
  }
  if (!side) return { dx, dz };
  const lean = side * Math.min(1.6, .5 + (BODY.ahead - nearest)), x = fx + fz * lean, z = fz - fx * lean, n = Math.hypot(x, z);
  return { dx: x / n * length, dz: z / n * length };
}
