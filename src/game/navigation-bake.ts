import type { VerticalWorld } from './vertical-movement';

/** Lossless JSON arrays: keep JS number precision and directed edge ordering. */
export interface NavigationBake {
  version: 2;
  key: string;
  positions: number[];
  offsets: number[];
  targets: number[];
  costs: number[];
  /** Per connection: 0 a walk, 1 a climb or vault, 2 a drop (vertical-navigation). */
  kinds: number[];
  /** How many of the nodes, from the first, are walked ones; the rest exist only for climbs. */
  walked: number;
}

/** Geometry/anchor guard. Content-hashed build assets also bind terrain and rules
 * to the app build; this key detects a different live world (e.g. a custom arena).
 */
export function navigationWorldKey(world: VerticalWorld, anchors: readonly { x: number; z: number }[]) {
  // Node and Chrome can differ in the last few trig-result bits. Quantize only
  // the signature to a micrometre (below movement epsilon), never graph values.
  const text = JSON.stringify([world.bounds, world.obstacles, world.surfaces, world.traversalObstacles, world.lifts ?? [], anchors],
    (_key, value) => typeof value === 'number' ? Number.isFinite(value) ? Math.round(value * 1e6) / 1e6 : String(value) : value);
  let a = 2166136261, b = 5381;
  for (let i = 0; i < text.length; i++) { a = Math.imul(a ^ text.charCodeAt(i), 16777619); b = Math.imul(b, 33) ^ text.charCodeAt(i); }
  return `${(a >>> 0).toString(16)}-${(b >>> 0).toString(16)}`;
}

export function validNavigationBake(value: unknown): value is NavigationBake {
  if (!value || typeof value !== 'object') return false;
  const b = value as NavigationBake;
  if (b.version !== 2 || typeof b.key !== 'string' ||
    ![b.positions, b.offsets, b.targets, b.costs, b.kinds].every(Array.isArray)) return false;
  const count = b.positions.length / 3;
  return Number.isInteger(count) && Number.isInteger(b.walked) && b.walked >= 0 && b.walked <= count && b.positions.every(Number.isFinite) && b.offsets.length === count + 1 &&
    b.offsets[0] === 0 && b.offsets[count] === b.targets.length && b.costs.length === b.targets.length && b.kinds.length === b.targets.length && b.kinds.every(k => k === 0 || k === 1 || k === 2) &&
    b.offsets.every((n, i) => Number.isInteger(n) && n >= 0 && (i === 0 || n >= b.offsets[i - 1])) &&
    b.targets.every(n => Number.isInteger(n) && n >= 0 && n < count) && b.costs.every(n => Number.isFinite(n) && n >= 0);
}
