/** Raffles Place as built, from the `streets` plan (src/plans/raffles-place-streets.ts; the owner said on 2026-12-15
 * to build it without a verdict on each level). The scene lays these out, the map draws them and collision reads
 * them; the plan file is the proposal and is not read by the game, so a later change to the drawing does not move a
 * built street. Where the build departs from the drawing is listed in docs/RAFFLES-PLACE.md. Data and plain geometry
 * only. Points are world metres, [x, z], north is -z. */
import { smoothPlanLine, type PlanPoint } from './level-plan';

/** The shore, west to east: the river's south bank. Past the district's edge at both ends. Built in stages: the bay
 * down the east side joins this line when the bay side is built. */
const SHORE_POINTS: PlanPoint[] = [[-330, -112], [-290, -112], [-235, -99], [-170, -88], [-110, -92], [-50, -104], [20, -110], [100, -112], [165, -110], [230, -109], [330, -109]];
export const RAFFLES_SHORE: readonly PlanPoint[] = smoothPlanLine(SHORE_POINTS, false, 6);
/** How far the ground and the water are drawn past the playable bounds. */
export const RAFFLES_EXTENT = { minX: -330, maxX: 330, minZ: -190, maxZ: 290 };
/** Dry land as one outline: the shore, closed round the south. */
export const RAFFLES_LAND: readonly PlanPoint[] = [...RAFFLES_SHORE, [RAFFLES_EXTENT.maxX, RAFFLES_EXTENT.maxZ], [RAFFLES_EXTENT.minX, RAFFLES_EXTENT.maxZ]];
/** The water as one outline: the shore, closed round the north. */
export const RAFFLES_WATER: readonly PlanPoint[] = [...RAFFLES_SHORE, [RAFFLES_EXTENT.maxX, RAFFLES_EXTENT.minZ], [RAFFLES_EXTENT.minX, RAFFLES_EXTENT.minZ]];

const inside = (outline: readonly PlanPoint[], x: number, z: number) => {
  let hit = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const a = outline[i], b = outline[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit; }
  return hit;
};
export const insideRafflesWater = (x: number, z: number) => inside(RAFFLES_WATER, x, z);

/** Where the shore is nearest to a point, and how far: positive on land. */
export function shoreDistance(x: number, z: number) {
  let best = Infinity;
  for (let i = 1; i < RAFFLES_SHORE.length; i++) {
    const [ax, az] = RAFFLES_SHORE[i - 1], [bx, bz] = RAFFLES_SHORE[i], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return insideRafflesWater(x, z) ? -best : best;
}

/** Rows of rectangles that fill the water inside the playable bounds, for collision: a footprint has to be convex
 * and a shore is not. */
export function rafflesWaterRows(clip: { minX: number; maxX: number; minZ: number; maxZ: number }, step = 2) {
  const rows: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [], outline = RAFFLES_WATER;
  for (let z = Math.floor(clip.minZ / step) * step; z < clip.maxZ; z += step) {
    const mid = z + step / 2, crossings: number[] = [];
    outline.forEach((a, i) => { const b = outline[(i + 1) % outline.length]; if (a[1] > mid !== b[1] > mid) crossings.push(a[0] + (b[0] - a[0]) * (mid - a[1]) / (b[1] - a[1])); });
    crossings.sort((a, b) => a - b);
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      const from = Math.max(clip.minX, crossings[i]), to = Math.min(clip.maxX, crossings[i + 1]);
      if (to - from > .5) rows.push({ minX: Math.round(from * 10) / 10, maxX: Math.round(to * 10) / 10, minZ: z, maxZ: z + step });
    }
  }
  return rows;
}

/** A line resampled at even steps, so stations along it are metres. Each point carries the direction it runs in. */
export function stations(line: readonly PlanPoint[], step: number, from = 0) {
  const out: { x: number; z: number; yaw: number; at: number }[] = []; let walked = 0, next = from;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az);
    while (next <= walked + length) { const t = (next - walked) / length; out.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, yaw: Math.atan2(-(bz - az), bx - ax), at: next }); next += step; }
    walked += length;
  }
  return out;
}

/** A row of shophouses: its middle, its length along the street, its depth, its turn in degrees off the x axis
 * (clockwise on the map, as the plan's `slab` turns), and the side its five-foot way and shop fronts face, along its
 * own depth axis: -1 is the side that is north when the row is not turned. */
export interface ShophouseRow { id: string; x: number; z: number; long: number; deep: number; turn: number; front: 1 | -1; name?: string }
export const RAFFLES_ROWS: readonly ShophouseRow[] = [
  { id: 'bq-1', x: -253, z: -89, long: 30, deep: 14, turn: 16, front: -1, name: 'BOAT QUAY' },
  { id: 'bq-2', x: -218, z: -80.5, long: 30, deep: 14, turn: 11, front: -1 },
  { id: 'bq-3', x: -185, z: -75, long: 26, deep: 14, turn: 7, front: -1 },
  { id: 'bq-4', x: -161, z: -73.5, long: 12, deep: 14, turn: -2, front: -1 },
  { id: 'cr-1', x: -246, z: -47, long: 36, deep: 12, turn: 13, front: -1, name: 'CIRCULAR ROAD' },
  { id: 'cr-2', x: -204, z: -40, long: 32, deep: 12, turn: 10, front: -1 },
];
/** World position of a point given along a row's length (`u`) and across its depth (`v`). */
export function rowPoint(row: { x: number; z: number; turn: number }, u: number, v: number): PlanPoint {
  const c = Math.cos(row.turn * Math.PI / 180), s = Math.sin(row.turn * Math.PI / 180);
  return [Math.round((row.x + u * c - v * s) * 100) / 100, Math.round((row.z + u * s + v * c) * 100) / 100];
}
/** The five-foot way: the front of a row's ground floor is open under the floor above, between posts. */
export const FIVE_FOOT_WAY = 2.6;

/** Paved walks, by their centre line and width. Boat Quay runs along the water; Circular Road is the curved street
 * behind the quay's row; the lanes between the row's blocks bend, so the river shows only from the quay. */
export interface RafflesWalk { id: string; name?: string; width: number; path: readonly PlanPoint[] }
export const RAFFLES_WALKS: readonly RafflesWalk[] = [
  { id: 'boat-quay', name: 'Boat Quay', width: 6, path: [[-286, -104], [-235, -91], [-170, -80], [-112, -84], [-52, -96], [18, -102], [76, -104], [146, -102], [230, -101], [288, -101]] },
  { id: 'circular-road', name: 'Circular Road', width: 6, path: [[-284, -74], [-240, -66], [-200, -58], [-166, -55], [-156, -40], [-158, -8], [-164, 26]] },
  { id: 'quay-lane-1', width: 4, path: [[-236, -92], [-232, -80], [-238, -67]] },
  { id: 'quay-lane-2', width: 4, path: [[-201, -85], [-204, -72], [-199, -60]] },
  { id: 'quay-lane-3', width: 4, path: [[-171, -81], [-168, -68], [-172, -56]] },
  { id: 'steps-walk', width: 5, path: [[-22, -66], [-26, -84], [-28, -100]] },
];

/** The river landing: a timber stage out over the water where the quay meets the square's north side. The plan draws
 * steps down to the river; the district's ground is one level, so it is a landing at quay height. */
export const RAFFLES_LANDING = { x: -28, z: -110.5, width: 26, depth: 9 };
