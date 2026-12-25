/** Punggol's waterway, coast, streets, open ground, blocks of flats and landmark lots as built, from the
 * `waterway-town` plan (src/plans/punggol-waterway-town.ts, built on the owner's advance approval of 2026-12-16).
 * The scene lays these out and the map draws them; the plan file is the proposal and is not read by the game, so a
 * later change to the drawing does not move a built street. Where the build departs from the drawing is listed in
 * docs/PUNGGOL.md, "The waterway-town plan, as built". North is -z: the strait is along the north edge. */
import { planPath, type PlanArea, type PlanPoint, type PlanStreet } from './level-plan';
import { waterRows } from './yishun-layout';
import type { KerbedStreets } from './kerbed-streets';
import { clipBetweenX, heartlandStreets, withoutWater, type HeartlandFinish } from './heartland-streets';
import { roadOut } from './roads-out';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }
const rect = (minX: number, minZ: number, maxX: number, maxZ: number): Rect => ({ minX, maxX, minZ, maxZ });
const r1 = (n: number) => Math.round(n * 10) / 10;

// My Waterway @ Punggol. Its middle line, west to east: a canal that bends across the whole town between planted
// banks, with a promenade on each side. It swells into a basin in front of the town square.
export const PUNGGOL_WATERWAY: readonly PlanPoint[] = [[-300, -64], [-262, -62], [-225, -52], [-190, -38], [-150, -32], [-112, -40], [-80, -58], [-48, -72], [-12, -72], [20, -62], [56, -54], [92, -56], [124, -62], [152, -66], [184, -64], [216, -54], [244, -46], [262, -44], [300, -42]];
export const PUNGGOL_WATERWAY_LINE: readonly PlanPoint[] = planPath({ path: PUNGGOL_WATERWAY }, 6).filter(([x]) => Math.abs(x) <= 264);
/** The channel: half the water's width, half the width between the tops of the banks, how far below the town the
 * water stands and the bed lies, and the basin's swell. Nobody goes down the bank: the water is too deep to wade.
 * The surface is within 0.6 m of the town's level, which is what water-beds takes for open water over a basin the
 * district carved itself; lower, it would be given a pool's tiled floor. */
export const PUNGGOL_CHANNEL = { water: 10, top: 14, surface: -.55, bed: -2, basin: { x: 22, reach: 36, extra: 4 }, promenade: 5 };
const smooth = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
/** How much wider than the plain channel each half is at `x`. */
export const punggolBasin = (x: number) => PUNGGOL_CHANNEL.basin.extra * smooth(1 - Math.abs(x - PUNGGOL_CHANNEL.basin.x) / PUNGGOL_CHANNEL.basin.reach);
/** A line set off sideways from the waterway's middle: negative is the north bank, positive the south. */
export function waterwayOffset(offset: (x: number) => number, line: readonly PlanPoint[] = PUNGGOL_WATERWAY_LINE): PlanPoint[] {
  return line.map(([x, z], i) => {
    const [ax, az] = line[Math.max(0, i - 1)], [bx, bz] = line[Math.min(line.length - 1, i + 1)], length = Math.hypot(bx - ax, bz - az) || 1, d = offset(x);
    return [r1(x - (bz - az) / length * d), r1(z + (bx - ax) / length * d)] as const;
  });
}
/** The tops of the two banks as one outline: the hole the channel makes in the town's ground. */
export const PUNGGOL_WATERWAY_OUTLINE: readonly PlanPoint[] = [...waterwayOffset(x => -(PUNGGOL_CHANNEL.top + punggolBasin(x))), ...waterwayOffset(x => PUNGGOL_CHANNEL.top + punggolBasin(x)).reverse()];
/** The waterway's middle at `x`, and the z of each bank's top there. */
export function waterwayAt(x: number) {
  const line = PUNGGOL_WATERWAY_LINE; let z = line[0][1];
  for (let i = 1; i < line.length; i++) if (x >= line[i - 1][0] && x <= line[i][0]) { z = line[i - 1][1] + (line[i][1] - line[i - 1][1]) * (x - line[i - 1][0]) / (line[i][0] - line[i - 1][0] || 1); break; }
  const crossings: number[] = [], o = PUNGGOL_WATERWAY_OUTLINE;
  o.forEach((a, i) => { const b = o[(i + 1) % o.length]; if (a[0] > x !== b[0] > x) crossings.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); });
  return { z, north: Math.min(...crossings), south: Math.max(...crossings) };
}
export function distanceToWaterway(x: number, z: number) {
  let best = Infinity; const line = PUNGGOL_WATERWAY_LINE;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

/** Where the waterway is crossed, west to east. Every deck runs north to south. The two road bridges carry Punggol
 * Road and Punggol Way; the arch is a vertical route that rises over the water; the rest are level decks. */
export interface PunggolBridge { id: string; name: string; x: number; width: number; kind: 'timber' | 'road' | 'jewel' | 'arch' | 'plain' | 'cable'; from: number; to: number }
const bridge = (id: string, name: string, x: number, width: number, kind: PunggolBridge['kind']): PunggolBridge => {
  const a = waterwayAt(x - width / 2), b = waterwayAt(x + width / 2);
  return { id, name, x, width, kind, from: Math.floor(Math.min(a.north, b.north)) - 1, to: Math.ceil(Math.max(a.south, b.south)) + 1 };
};
export const PUNGGOL_BRIDGES: readonly PunggolBridge[] = [
  bridge('jewel', 'Jewel Bridge', -190, 5, 'jewel'),
  bridge('punggol-road', 'Punggol Road bridge', -112, 17, 'road'),
  bridge('kelong', 'Kelong Bridge', -40, 5, 'timber'),
  bridge('adventure', 'Adventure Bridge', 24, 6, 'cable'),
  bridge('viaduct', 'Riviera crossing', 78, 5, 'plain'),
  bridge('punggol-way', 'Punggol Way bridge', 152, 17, 'road'),
  bridge('sunrise', 'Sunrise Bridge', 212, 6, 'arch'),
];
/** The Jewel Bridge's round deck, half way over. */
export const PUNGGOL_JEWEL = { x: -190, z: Math.round(waterwayAt(-190).z), half: 6 };

// The strait. The shore's line, west to east: it swells north to Punggol Point, where the jetty runs out.
export const PUNGGOL_SHORE: readonly PlanPoint[] = [[-300, -128], [-262, -134], [-225, -146], [-185, -158], [-140, -166], [-95, -172], [-50, -178], [-10, -186], [25, -194], [50, -198], [78, -198], [100, -192], [130, -182], [165, -174], [200, -168], [235, -164], [262, -160], [300, -158]];
export const PUNGGOL_SHORE_LINE: readonly PlanPoint[] = planPath({ path: PUNGGOL_SHORE }, 4);
export const PUNGGOL_SEA: readonly PlanPoint[] = [...PUNGGOL_SHORE_LINE, [300, -262], [-300, -262]];
export function shoreAt(x: number) {
  const line = PUNGGOL_SHORE_LINE;
  for (let i = 1; i < line.length; i++) if (x >= line[i - 1][0] && x <= line[i][0]) return line[i - 1][1] + (line[i][1] - line[i - 1][1]) * (x - line[i - 1][0]) / (line[i][0] - line[i - 1][0] || 1);
  return line[0][1];
}
/** The jetty at Punggol Point, and the lookout deck that stands out over the rocks west of it. */
export const PUNGGOL_JETTY = rect(61, -226, 67, -196);
export const PUNGGOL_LOOKOUT = rect(22, -203, 36, -192);
/** The lily pond of Punggol Point Park: a round pool with a kerb, too small to go into. */
export const PUNGGOL_LILY_POND = { x: 34, z: -160, radius: 8 };
export const PUNGGOL_LILY_POND_OUTLINE: readonly PlanPoint[] = Array.from({ length: 16 }, (_, i) => [r1(PUNGGOL_LILY_POND.x + Math.cos(i / 16 * Math.PI * 2) * PUNGGOL_LILY_POND.radius), r1(PUNGGOL_LILY_POND.z + Math.sin(i / 16 * Math.PI * 2) * PUNGGOL_LILY_POND.radius * .8)] as const);

/** The land: everything that is not the strait. The waterway and the lily pond are holes in it. */
export const PUNGGOL_LAND: readonly PlanPoint[] = [[-300, 262], [300, 262], [300, -158], ...[...PUNGGOL_SHORE_LINE].reverse()];
export const PUNGGOL_CLIP = { minX: -256, maxX: 256, minZ: -231, maxZ: 216 };
const cut = (rows: Rect[], hole: Rect) => rows.flatMap(row => row.maxZ <= hole.minZ || row.minZ >= hole.maxZ || row.maxX <= hole.minX || row.minX >= hole.maxX ? [row]
  : [...(row.minX < hole.minX - .3 ? [{ ...row, maxX: hole.minX }] : []), ...(row.maxX > hole.maxX + .3 ? [{ ...row, minX: hole.maxX }] : [])]);
/** Where nobody can walk because it is water: rows of rectangles, with the level decks, the jetty and the lookout
 * left out of them. The arch keeps its water under it. */
export function punggolWaterRows(): Rect[] {
  let channel: Rect[] = waterRows(PUNGGOL_WATERWAY_OUTLINE, 2, PUNGGOL_CLIP);
  for (const b of PUNGGOL_BRIDGES) if (b.kind !== 'arch') channel = cut(channel, rect(b.x - b.width / 2, b.from - 2, b.x + b.width / 2, b.to + 2));
  channel = cut(channel, rect(PUNGGOL_JEWEL.x - PUNGGOL_JEWEL.half, PUNGGOL_JEWEL.z - PUNGGOL_JEWEL.half, PUNGGOL_JEWEL.x + PUNGGOL_JEWEL.half, PUNGGOL_JEWEL.z + PUNGGOL_JEWEL.half));
  let sea: Rect[] = waterRows(PUNGGOL_SEA, 2, PUNGGOL_CLIP);
  for (const hole of [PUNGGOL_JETTY, PUNGGOL_LOOKOUT]) sea = cut(sea, hole);
  return [...channel, ...sea, ...waterRows(PUNGGOL_LILY_POND_OUTLINE, 2, PUNGGOL_CLIP)];
}
const inside = (outline: readonly PlanPoint[], x: number, z: number) => {
  let hit = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const a = outline[i], b = outline[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit; }
  return hit;
};
export const insidePunggolWater = (x: number, z: number) => inside(PUNGGOL_WATERWAY_OUTLINE, x, z) || inside(PUNGGOL_SEA, x, z) || inside(PUNGGOL_LILY_POND_OUTLINE, x, z);

// The town centre, on the south bank.
/** Waterway Point: two floors of shops round an open court, with Watertown's flats over its south side. */
export const PUNGGOL_MALL = rect(-30, -28, 50, 30);
export const PUNGGOL_MALL_COURT = rect(-16, -14, 36, 16);
export const PUNGGOL_MALL_FLOORS = [5, 10] as const;
export const PUNGGOL_TOWN_SQUARE = rect(-34, -37, 54, -28);
export const PUNGGOL_SAFRA = rect(-90, -26, -48, 4);
/** The LRT: a straight viaduct from Riviera station north of the waterway to Punggol station by the mall. */
export const PUNGGOL_LRT_X = 86;
export const PUNGGOL_STATION = rect(82, 16, 99, 44);
export const PUNGGOL_RIVIERA = rect(82, -112, 99, -86);
export const PUNGGOL_INTERCHANGE = rect(-4, 74, 72, 104);
/** One Punggol: the hawker centre's open hall, and the library and community club in one block east of it. */
export const PUNGGOL_HAWKER = rect(-88, 74, -52, 112);
export const PUNGGOL_HUB = rect(-48, 74, -20, 112);
export const PUNGGOL_SCHOOL = rect(-8, 146, 6, 184);
export const PUNGGOL_FIELD = rect(-84, 144, -14, 186);
/** The practice range stands on the school field, shooting west. */
export const PUNGGOL_RANGE = { x: -24, z: 165 };

// Punggol Point.
export const PUNGGOL_SETTLEMENT = rect(118, -162, 162, -148);
export const PUNGGOL_POINT_PLAZA = rect(50, -196, 80, -180);
export const PUNGGOL_PLAY = { x: 64, z: -165 };
/** The riding stable beside Old Punggol Road: a long barn north of the lane and a fenced paddock south of it. */
export const PUNGGOL_STABLE = rect(-76, -162, -44, -153);
export const PUNGGOL_PADDOCK = rect(-26, -149, 10, -137);

/** Multi-storey car parks with a garden on the roof, one to a precinct. */
export const PUNGGOL_CARPARKS: readonly (Rect & { id: string })[] = [
  { id: 'sw', ...rect(-190, 84, -166, 100) }, { id: 'se', ...rect(182, 84, 204, 98) }, { id: 'nw', ...rect(-222, -134.5, -196, -124) }, { id: 'south', ...rect(-178, 152, -152, 168) },
];
/** The courts between the flats: a playground on rubber, a fitness corner beside it and hedges on two sides. */
export const PUNGGOL_COURTS: readonly PlanPoint[] = [[-212, 90], [220, 90], [120, 4], [170, 164], [-66, 42]];

/** Paved ground. The town is grass from edge to edge under all of it (LEVEL-DESIGN principle 28). */
export const PUNGGOL_AREAS: readonly PlanArea[] = [
  { id: 'town-square', kind: 'plaza', name: 'Town square', smooth: false, outline: box(-34, -37, 54, -28) },
  { id: 'mall-floor', kind: 'plaza', name: 'Waterway Point', smooth: false, outline: box(-34, -28, 54, 34) },
  { id: 'mall-steps', kind: 'plaza', smooth: false, outline: box(22, 34, 38, 54) },
  { id: 'station-plaza', kind: 'plaza', name: 'Punggol station', smooth: false, outline: box(54, 8, 108, 52) },
  { id: 'interchange-floor', kind: 'plaza', name: 'Bus interchange', smooth: false, outline: box(-8, 70, 76, 108) },
  { id: 'hub-floor', kind: 'plaza', name: 'One Punggol', smooth: false, outline: box(-92, 70, -16, 116) },
  { id: 'safra-apron', kind: 'plaza', name: 'SAFRA Punggol', smooth: false, outline: box(-94, -30, -44, 8) },
  { id: 'point-plaza', kind: 'plaza', name: 'Punggol Point', smooth: false, outline: box(50, -196, 80, -180) },
  { id: 'settlement-terrace', kind: 'plaza', name: 'Punggol Settlement', smooth: false, outline: box(114, -168, 166, -144) },
  { id: 'riviera-apron', kind: 'plaza', smooth: false, outline: box(74, -114, 102, -84) },
];

const promenade = (side: 1 | -1) => waterwayOffset(x => side * (PUNGGOL_CHANNEL.top + punggolBasin(x) + PUNGGOL_CHANNEL.promenade / 2 + .5), planPath({ path: PUNGGOL_WATERWAY }, 2)).filter(([x]) => Math.abs(x) <= 256);
export const PUNGGOL_STREETS: readonly PlanStreet[] = [
  { id: 'punggol-central', name: 'Punggol Central', kind: 'road', width: 10, path: [[-287, 38], [-259, 38], [-252, 38], [-245, 38], [-237, 36.5], [-218, 30.5], [-200, 33], [-180, 40], [-140, 52], [-100, 58], [-60, 60], [-20, 62], [20, 63], [60, 62], [100, 58], [140, 50], [180, 40], [200, 33], [218, 30.5], [237, 36.5], [245, 38], [252, 38], [259, 38], [287, 38]] },
  { id: 'punggol-road', name: 'Punggol Road', kind: 'road', width: 10, path: [[-112, 222], [-112, 198], [-108, 160], [-102, 124], [-104, 84], [-100, 58], [-106, 20], [-112, -8], [-112, -22], [-112, -58], [-110, -76], [-104, -96]] },
  { id: 'punggol-way', name: 'Punggol Way', kind: 'road', width: 10, path: [[150, 222], [150, 198], [146, 160], [142, 124], [146, 84], [140, 50], [146, 14], [152, -20], [152, -48], [152, -84], [150, -104]] },
  { id: 'punggol-field', name: 'Punggol Field', kind: 'road', width: 10, path: [[-262, 186], [-190, 192], [-112, 198], [-40, 199], [20, 197], [80, 199], [150, 198], [210, 192], [262, 188]] },
  { id: 'edgefield-plains', name: 'Edgefield Plains', kind: 'road', width: 8, path: [[-287, 137], [-259, 137], [-252, 137], [-245, 137], [-237, 135.5], [-217, 129], [-195, 130], [-150, 128], [-102, 124], [-60, 130], [0, 136], [60, 132], [110, 126], [142, 124], [190, 130], [262, 126]] },
  { id: 'sentul-crescent', name: 'Sentul Crescent', kind: 'road', width: 8, path: [[-104, -96], [-70, -112], [-30, -124], [20, -130], [60, -128], [100, -118], [128, -108], [150, -104]] },
  { id: 'northshore-drive', name: 'Northshore Drive', kind: 'road', width: 8, path: [[-104, -96], [-140, -104], [-180, -110], [-220, -116], [-262, -114]] },
  { id: 'seventeenth-avenue', name: 'Punggol Seventeenth Avenue', kind: 'road', width: 8, path: [[150, -104], [185, -119], [220, -124], [262, -120]] },
  { id: 'north-promenade', name: 'Waterway promenade', kind: 'walk', width: PUNGGOL_CHANNEL.promenade, smooth: false, path: promenade(-1) },
  { id: 'south-promenade', name: 'Waterway promenade', kind: 'walk', width: PUNGGOL_CHANNEL.promenade, smooth: false, path: promenade(1) },
  { id: 'coast-promenade', name: 'Punggol Promenade', kind: 'walk', width: 5, smooth: false, path: planPath({ path: PUNGGOL_SHORE }, 2).filter(([x]) => Math.abs(x) <= 256).map(([x, z]) => [x, r1(z + 9)] as const) },
  { id: 'old-punggol-road', name: 'Old Punggol Road', kind: 'walk', width: 6, path: [[-104, -96], [-84, -122], [-56, -142], [-22, -156], [14, -170], [44, -180], [60, -186]] },
  { id: 'point-road', name: 'Punggol Point Road', kind: 'walk', width: 5, path: [[150, -104], [138, -124], [120, -138], [100, -152], [84, -170], [72, -184]] },
  { id: 'viaduct-walk', name: 'Park connector', kind: 'walk', width: 4, path: [[78, 190], [77, 150], [79, 110], [78, 70], [78, 30], [78, -30], [78, -84], [78, -116]] },
  { id: 'punggol-walk', name: 'Punggol Walk', kind: 'walk', width: 6, path: [[62, -34], [64, -8], [62, 20], [66, 54]] },
  { id: 'mall-west-lane', kind: 'walk', width: 5, path: [[-40, -36], [-39, -8], [-41, 20], [-38, 54]] },
  { id: 'kelong-walk', kind: 'walk', width: 4, path: [[-40, -94], [-44, -106], [-52, -116]] },
  { id: 'adventure-walk', kind: 'walk', width: 4, path: [[24, -88], [18, -104], [16, -122]] },
  { id: 'jewel-walk-north', kind: 'walk', width: 4, path: [[-190, -60], [-192, -80], [-188, -104]] },
  { id: 'jewel-walk-south', kind: 'walk', width: 4, path: [[-190, -16], [-186, 8], [-184, 34]] },
  { id: 'sunrise-walk-north', kind: 'walk', width: 4, path: [[212, -88], [209, -100], [206, -112]] },
  { id: 'sunrise-walk-south', kind: 'walk', width: 4, path: [[212, -22], [208, -4], [206, 22]] },
  { id: 'point-park-walk', kind: 'walk', width: 4, path: [[20, -136], [36, -146], [52, -150], [70, -150], [86, -146], [100, -152]] },
  { id: 'lily-walk', kind: 'walk', width: 3, path: [[46, -150], [48, -164], [44, -178]] },
  { id: 'interchange-walk', kind: 'walk', width: 5, path: [[10, 54], [10, 70]] },
  { id: 'checkpoint-walk', kind: 'walk', width: 4, path: [[20, 189], [20, 206]] },
  { id: 'linkway-sw', kind: 'walk', width: 3, path: [[-162, 50], [-160, 70], [-160, 100], [-166, 112], [-170, 124]] },
  { id: 'linkway-hub', kind: 'walk', width: 3, path: [[-70, 116], [-72, 122]] },
];

/** The roads a map, the lamps and the cars follow. A car cannot stand on the district's edge, so lines stop short of it. */
export const PUNGGOL_MAP_ROADS = PUNGGOL_STREETS.filter(street => street.kind === 'road')
  .map(street => ({ points: planPath(street, 3)
    .map(([x, z]) => ({ x: Math.round(Math.max(-247, Math.min(247, x)) * 10) / 10, z: Math.round(Math.max(-222, Math.min(207, z)) * 10) / 10 }))
    .filter((point, i, all) => !i || point.x !== all[i - 1].x || point.z !== all[i - 1].z) }));

/** A block of flats: its middle, its long side, its depth, its turn in degrees off the x axis (clockwise on the map)
 * and how many metres of flat stand over the void deck. `terrace` steps one end down in two green roofs, as the
 * Waterway Terraces do. */
export interface PunggolSlab { id: string; x: number; z: number; long: number; deep: number; turn: number; height: number; number: number; terrace?: 1 | -1 }
const slabs: readonly (readonly [string, number, number, number, number, number, number, (1 | -1)?])[] = [
  // Northshore, between the waterway and the strait in the west: the Waterway Terraces.
  ['nw-bank', -160, -72, 46, 13, -14, 42, 1], ['nw-west', -228, -93, 30, 13, 4, 36, -1], ['nw-shore', -158, -132, 48, 13, 8, 45, -1],
  // Sentul Crescent's blocks on the north bank, either side of the viaduct, and the block by the strait in the east.
  ['n-bank', 48, -104, 40, 13, 8, 48, 1], ['ne-bank', 187, -98, 26, 13, -6, 42, -1], ['ne-shore', 206, -143, 44, 13, 6, 45, 1],
  // The west bank south of the waterway, beyond Punggol Road.
  ['w-bank', -152, 12, 48, 13, -8, 45], ['w-far', -216, -2, 40, 13, -16, 39],
  // Round the town centre.
  ['e-bank', 181, 2, 34, 13, -12, 45], ['e-far', 236, -2, 28, 13, 84, 42],
  ['tw-court', -68, 22, 40, 13, 4, 48], ['te-bank', 118, -18, 36, 13, -8, 45], ['te-court', 117, 26, 26, 13, 6, 51],
  // South of Punggol Central: a precinct each side, and the block between the viaduct and Punggol Way.
  ['sw-north', -200, 68, 54, 13, 6, 48], ['sw-west', -242, 96, 36, 13, 88, 42], ['sw-south', -206, 111, 44, 13, -4, 51], ['sw-east', -146, 92, 38, 13, 94, 45],
  ['se-north', 200, 66, 54, 13, -6, 51], ['se-east', 243, 96, 36, 13, 90, 45], ['se-south', 206, 110, 44, 13, 4, 42], ['se-west', 168, 99, 32, 13, 86, 48],
  ['sc-east', 118, 92, 38, 13, 90, 48],
  // Between Edgefield Plains and Punggol Field.
  ['fs-west', -214, 162, 52, 13, 4, 45], ['fs-mid', 46, 164, 48, 13, -3, 48], ['fs-east', 120, 162, 36, 13, 90, 42], ['fs-far', 212, 162, 46, 13, -4, 51],
];
export const PUNGGOL_SLABS: readonly PunggolSlab[] = slabs.map(([id, x, z, long, deep, turn, height, terrace], i) => ({ id, x, z, long, deep, turn, height, number: 300 + i * 11, ...(terrace ? { terrace } : {}) }));
/** The void deck's height, and where things stand at the foot of every slab, along its length from the middle. */
export const PUNGGOL_SLAB_FOOT = { deck: 3.4, shopFrom: 8, lobby: [-1.5, 3.5] as const };

/**
 * How each road's edges are finished (kerbed-streets), within the plan's three metres of pavement. Punggol Central,
 * the town's main road past the station, the interchange and One Punggol, has kerbs painted black and white, a
 * clipped hedge in its verge and granite pavers. Punggol Road, Punggol Way and Punggol Field are the wide estate
 * roads: grey kerbs, a grass verge and a concrete path. Edgefield Plains and Sentul Crescent have grass verges too;
 * Sentul's kerbs are painted. Northshore Drive and the Seventeenth Avenue, the newest, have a concrete path to the
 * kerb and nothing planted. Old Punggol Road and Punggol Point Road are lanes in the park and keep no kerb.
 */
const FINISH: Record<string, HeartlandFinish> = {
  'punggol-central': { kerb: 'painted', verge: 'hedge', vergeWidth: 1.2, footway: 'pavers', outs: [roadOut('punggol-to-woodlands'), roadOut('punggol-to-changi')] },
  'punggol-road': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'punggol-way': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'punggol-field': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'edgefield-plains': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete', outs: [roadOut('punggol-to-upper-thomson')] },
  'sentul-crescent': { kerb: 'painted', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'northshore-drive': { kerb: 'plain', verge: 'none', footway: 'concrete' },
  'seventeenth-avenue': { kerb: 'plain', verge: 'none', footway: 'concrete' },
};
/** The roads at street level: carriageways a kerb below the pavements, the two road bridges' too, and the zebras where
 * the park connector, the interchange's walk and the walks to the bridges meet a road. */
export const PUNGGOL_KERBED: KerbedStreets = heartlandStreets(PUNGGOL_STREETS, FINISH, [
  ['punggol-central', 10, 63], ['punggol-central', 78, 61], ['punggol-central', -186, 38], ['edgefield-plains', 78, 130],
  ['sentul-crescent', -52, -119], ['sentul-crescent', 16, -130],
]);
/** Half the width of a road bridge's deck, parapet to parapet. */
export const roadBridgeHalf = (b: PunggolBridge) => b.width / 2 + .6;
/** The land the streets are cut out of: the waterway and the lily pond are left out, but not under the two road
 * bridges, where the streets run on over the water on their decks. */
export const PUNGGOL_STREET_LAND: readonly PlanPoint[] = (() => {
  const decks = PUNGGOL_BRIDGES.filter(b => b.kind === 'road').sort((a, b) => a.x - b.x);
  const edges = [-Infinity, ...decks.flatMap(b => [b.x - roadBridgeHalf(b), b.x + roadBridgeHalf(b)]), Infinity];
  const pieces: PlanPoint[][] = [];
  for (let i = 0; i < edges.length; i += 2) pieces.push(clipBetweenX(PUNGGOL_WATERWAY_OUTLINE, edges[i], edges[i + 1]));
  return withoutWater(PUNGGOL_LAND, [...pieces, PUNGGOL_LILY_POND_OUTLINE]);
})();
