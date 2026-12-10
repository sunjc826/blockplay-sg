/** Today's level as a flat drawing, generated from what the game itself collides with. Nothing here is drawn by
 * hand: every shape is a collision footprint of the built district, sorted by what it does to a person on foot.
 * The level review draws these over the district's roads; a HUD map can draw the same list. */
import type { Obstacle } from './region-collision';
import type { PlanPoint } from './level-plan';

/** `solid` blocks a person and their view. `low` is cover you can see over. `overhead` is a deck or roof you walk under. */
export type BuiltMapKind = 'water' | 'solid' | 'low' | 'overhead';
export interface BuiltMapFeature { kind: BuiltMapKind; outline: PlanPoint[]; /** Square metres of the footprint's box. */ area: number; /** Top above the ground, when the obstacle states one. */ top?: number }

export const BUILT_MAP_LOW = 1.5, BUILT_MAP_OVERHEAD = 2.5;
/** Draw order, bottom first, so a wall on a deck or a post in the water stays visible. */
const ORDER: readonly BuiltMapKind[] = ['water', 'low', 'solid', 'overhead'];

export function builtMapKind(obstacle: Obstacle): BuiltMapKind {
  if (obstacle.water) return 'water';
  if ((obstacle.minY ?? 0) > BUILT_MAP_OVERHEAD) return 'overhead';
  // An obstacle with no stated top is a full-height wall.
  return obstacle.maxY !== undefined && obstacle.maxY - (obstacle.minY ?? 0) < BUILT_MAP_LOW ? 'low' : 'solid';
}
export function builtMapFeatures(obstacles: readonly Obstacle[]): BuiltMapFeature[] {
  const features: BuiltMapFeature[] = [];
  for (const o of obstacles) {
    const width = o.maxX - o.minX, depth = o.maxZ - o.minZ;
    if (![o.minX, o.maxX, o.minZ, o.maxZ].every(Number.isFinite) || width <= 0 || depth <= 0) continue;
    const outline: PlanPoint[] = o.footprint && o.footprint.length >= 3 ? o.footprint.map(p => [p.x, p.z] as const) : [[o.minX, o.minZ], [o.maxX, o.minZ], [o.maxX, o.maxZ], [o.minX, o.maxZ]];
    features.push({ kind: builtMapKind(o), outline, area: width * depth, ...(o.maxY !== undefined ? { top: o.maxY } : {}) });
  }
  // Large shapes first within a kind, so a small one drawn inside a large one is not covered.
  return features.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || b.area - a.area);
}
export const builtMapCounts = (features: readonly BuiltMapFeature[]) => Object.fromEntries(ORDER.map(kind => [kind, features.filter(f => f.kind === kind).length])) as Record<BuiltMapKind, number>;
