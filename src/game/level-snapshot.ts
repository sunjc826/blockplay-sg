/** The level as it stood when a review was written: its flat map, small enough to keep on the review board.
 *
 * A thread's coordinates never move, so once the level is rebuilt an old pin can sit in water or inside a new
 * building and still look current. The board therefore keeps one top-down snapshot per version of a district that
 * has threads (5 to 15 KB each, Queenstown 63 KB), which gives it two things: a way to tell that the level has
 * changed, and where, and the old ground to draw an old review over. Only the flat map is kept, never the 3D scene. */
import type { BuiltMapFeature, BuiltMapKind } from './built-map';
import type { RegionId } from './region-ids';
import { isRegionId } from './region-ids';

const KINDS: readonly BuiltMapKind[] = ['water', 'solid', 'low', 'overhead'];
/** Lengths are whole decimetres, which is finer than anything the map draws and keeps the numbers short. */
const dm = (metres: number) => Math.round(metres * 10);

export interface ReviewMapSnapshot {
  district: RegionId;
  /** When a thread was first written on this version. */
  seen: string;
  /** The older fingerprint (bounds, roads, decor, stamps) of the same version, which threads from before snapshots carry. */
  schematic: string;
  /** minX, minZ, maxX, maxZ in decimetres. */
  bounds: [number, number, number, number];
  roadWidth: number;
  /** Each road as x, z pairs in decimetres. */
  roads: number[][];
  /** Each footprint as kind, top (decimetres, -1 when unstated), then two corners of a box or the x, z pairs of an outline. */
  features: number[][];
}
export const MAX_SNAPSHOTS = 60, MAX_SNAPSHOT_FEATURES = 4000, MAX_SNAPSHOT_ROADS = 400, MAX_OUTLINE_NUMBERS = 400;

interface SnapshotSource { id: RegionId; bounds: { minX: number; maxX: number; minZ: number; maxZ: number }; roadWidth: number; mapRoads: readonly { points: readonly { x: number; z: number }[] }[] }

export function encodeLevel(region: SnapshotSource, features: readonly BuiltMapFeature[], schematic: string, seen: string): ReviewMapSnapshot {
  const rows = features.slice(0, MAX_SNAPSHOT_FEATURES).map(feature => {
    const o = feature.outline.map(p => [dm(p[0]), dm(p[1])] as const);
    const box = o.length === 4 && o[0][1] === o[1][1] && o[1][0] === o[2][0] && o[2][1] === o[3][1] && o[3][0] === o[0][0];
    return [KINDS.indexOf(feature.kind), feature.top === undefined ? -1 : dm(feature.top), ...(box ? [o[0][0], o[0][1], o[2][0], o[2][1]] : o.flat().slice(0, MAX_OUTLINE_NUMBERS))];
  });
  // Sorted, so the fingerprint does not depend on the order the district happened to build its obstacles in.
  rows.sort((a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] ?? -Infinity) - (b[i] ?? -Infinity); if (d) return d; } return 0; });
  return {
    district: region.id, seen, schematic, roadWidth: region.roadWidth,
    bounds: [dm(region.bounds.minX), dm(region.bounds.minZ), dm(region.bounds.maxX), dm(region.bounds.maxZ)],
    roads: region.mapRoads.slice(0, MAX_SNAPSHOT_ROADS).map(road => road.points.flatMap(p => [dm(p.x), dm(p.z)]).slice(0, MAX_OUTLINE_NUMBERS)),
    features: rows,
  };
}

/** Names a version of a level. Two snapshots of the same ground share a key whenever they were taken. */
export function snapshotKey(snapshot: ReviewMapSnapshot) {
  const source = JSON.stringify([snapshot.district, snapshot.bounds, snapshot.roadWidth, snapshot.roads, snapshot.features]);
  let hash = 2166136261;
  for (let i = 0; i < source.length; i++) hash = Math.imul(hash ^ source.charCodeAt(i), 16777619);
  return `level-${(hash >>> 0).toString(16)}`;
}
export const isSnapshotKey = (value: unknown): value is string => typeof value === 'string' && /^level-[0-9a-f]{1,8}$/.test(value);

const corners = (row: readonly number[]) => row.length === 6 ? [row[2], row[3], row[4], row[3], row[4], row[5], row[2], row[5]] : row.slice(2);
export function decodeFeatures(snapshot: ReviewMapSnapshot): BuiltMapFeature[] {
  return snapshot.features.map(row => {
    const flat = corners(row), outline: (readonly [number, number])[] = [];
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i + 1 < flat.length; i += 2) { const x = flat[i] / 10, z = flat[i + 1] / 10; outline.push([x, z]); minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
    return { kind: KINDS[row[0]] ?? 'solid', outline, area: (maxX - minX) * (maxZ - minZ), ...(row[1] >= 0 ? { top: row[1] / 10 } : {}) };
  });
}
export const decodeRoads = (snapshot: ReviewMapSnapshot) => snapshot.roads.map(road => { const points: { x: number; z: number }[] = []; for (let i = 0; i + 1 < road.length; i += 2) points.push({ x: road[i] / 10, z: road[i + 1] / 10 }); return points; });

/** Where the level differs between two snapshots, as circles in metres round what was added, removed or moved. */
export interface LevelChange { x: number; z: number; radius: number }
/** A footprint counts as unmoved within this many decimetres, which absorbs rounding between browsers. */
const TOLERANCE = 2;
const close = (a: readonly number[], b: readonly number[]) => a.length === b.length && a[0] === b[0] && a.every((value, i) => Math.abs(value - b[i]) <= TOLERANCE);
const circle = (flat: readonly number[]): LevelChange => {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i + 1 < flat.length; i += 2) { minX = Math.min(minX, flat[i]); maxX = Math.max(maxX, flat[i]); minZ = Math.min(minZ, flat[i + 1]); maxZ = Math.max(maxZ, flat[i + 1]); }
  return { x: (minX + maxX) / 20, z: (minZ + maxZ) / 20, radius: Math.hypot(maxX - minX, maxZ - minZ) / 20 };
};
export function levelChanges(then: ReviewMapSnapshot, now: ReviewMapSnapshot): LevelChange[] {
  const changes: LevelChange[] = [];
  // Rows are sorted, so a row's match can only be a little way along the other list: bucket by kind and first corner.
  const bucket = (rows: readonly number[][]) => { const map = new Map<string, number[][]>(); for (const row of rows) { const key = `${row[0]}:${Math.round(row[2] / 50)}`; const list = map.get(key); if (list) list.push(row); else map.set(key, [row]); } return map; };
  const unmatched = (from: readonly number[][], against: readonly number[][]) => {
    const buckets = bucket(against), used = new Set<number[]>(), left: number[][] = [];
    for (const row of from) {
      const cell = Math.round(row[2] / 50);
      const match = [cell - 1, cell, cell + 1].flatMap(c => buckets.get(`${row[0]}:${c}`) ?? []).find(other => !used.has(other) && close(row, other));
      if (match) used.add(match); else left.push(row);
    }
    return left;
  };
  for (const row of [...unmatched(then.features, now.features), ...unmatched(now.features, then.features)]) changes.push(circle(corners(row)));
  const roads = (snapshot: ReviewMapSnapshot) => snapshot.roads.map(road => [0, snapshot.roadWidth, ...road]);
  for (const row of [...unmatched(roads(then), roads(now)), ...unmatched(roads(now), roads(then))]) changes.push(circle(row.slice(2)));
  if (!close(then.bounds, now.bounds)) changes.push(circle([now.bounds[0], now.bounds[1], now.bounds[2], now.bounds[3]]));
  return changes;
}
/** Whether two snapshots show the same ground, give or take rounding. */
export const sameLevel = (a: ReviewMapSnapshot, b: ReviewMapSnapshot) => a.district === b.district && levelChanges(a, b).length === 0;
/** Whether any change lies within `reach` metres of one of the points. */
export const changedNear = (changes: readonly LevelChange[], points: readonly { x: number; z: number }[], reach: number) =>
  changes.some(change => points.some(p => Math.hypot(p.x - change.x, p.z - change.z) <= change.radius + reach));

const int = (value: unknown, limit = 1e7): value is number => Number.isInteger(value) && Math.abs(value as number) <= limit;
const ints = (value: unknown, min: number, max: number): value is number[] => Array.isArray(value) && value.length >= min && value.length <= max && value.every(n => int(n));
/** A fresh, whitelisted copy, or null when the value is not a snapshot. */
export function parseSnapshot(value: unknown): ReviewMapSnapshot | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const s = value as Record<string, unknown>;
  if (!isRegionId(s.district) || typeof s.seen !== 'string' || Number.isNaN(Date.parse(s.seen)) || s.seen.length > 40 || typeof s.schematic !== 'string' || !/^[a-z0-9-]{1,40}$/.test(s.schematic)) return null;
  if (!ints(s.bounds, 4, 4) || typeof s.roadWidth !== 'number' || !(s.roadWidth > 0 && s.roadWidth < 200)) return null;
  if (!Array.isArray(s.roads) || s.roads.length > MAX_SNAPSHOT_ROADS || !s.roads.every(road => ints(road, 4, MAX_OUTLINE_NUMBERS) && road.length % 2 === 0)) return null;
  if (!Array.isArray(s.features) || s.features.length > MAX_SNAPSHOT_FEATURES || !s.features.every(row => ints(row, 6, MAX_OUTLINE_NUMBERS + 2) && row.length % 2 === 0 && row[0] >= 0 && row[0] < KINDS.length && (row.length === 6 || row.length >= 8))) return null;
  return { district: s.district, seen: s.seen, schematic: s.schematic, roadWidth: s.roadWidth, bounds: [...s.bounds] as ReviewMapSnapshot['bounds'], roads: (s.roads as number[][]).map(road => [...road]), features: (s.features as number[][]).map(row => [...row]) };
}
