/** Yishun's streets, open ground, water and blocks of flats as built, from the agreed `town` plan
 * (src/plans/yishun-town.ts, agreed in conversation on 2026-12-15). The scene lays these out and the map draws them;
 * the plan file is the proposal and is not read by the game, so a later change to the drawing does not move a built
 * street. Where the build departs from the drawing is listed in docs/YISHUN.md, "The town plan, as built". */
import { planOutline, planPath, type PlanArea, type PlanPoint, type PlanStreet } from './level-plan';
import type { KerbedStreets } from './kerbed-streets';
import { heartlandStreets, withoutWater, type HeartlandFinish } from './heartland-streets';
import { roadOut } from './roads-out';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Paved ground. The estate is grass from edge to edge under all of it (LEVEL-DESIGN principle 28). */
export const YISHUN_AREAS: readonly PlanArea[] = [
  { id: 'forecourt', kind: 'plaza', name: 'Northpoint forecourt', smooth: false, outline: box(-126, -112, -18, -52) },
  { id: 'hawker-square', kind: 'plaza', name: 'Hawker square', smooth: false, outline: box(-226, -110, -140, -98) },
  { id: 'market-floor', kind: 'plaza', smooth: false, outline: box(-227, -175, -161, -115) },
  { id: 'courts-paving', kind: 'plaza', name: 'Neighbourhood courts', smooth: false, outline: [[-52, 34], [10, 30], [14, 100], [-48, 106]] },
  { id: 'station-yard', kind: 'plaza', smooth: false, outline: box(6, -106, 40, -70) },
  { id: 'interchange-floor', kind: 'plaza', smooth: false, outline: box(40, -102, 88, -70) },
  { id: 'hospital-court', kind: 'plaza', smooth: false, outline: box(140, 58, 154, 80) },
  { id: 'bay-landing', kind: 'plaza', name: 'Rower’s Bay', outline: [[104, 193], [138, 186], [145, 198], [118, 204]] },
  { id: 'pool-deck', kind: 'plaza', name: 'Swimming pool', smooth: false, outline: box(-226, 172, -170, 206) },
  { id: 'play-chong-pang', kind: 'plaza', smooth: false, outline: box(-198, -36, -174, -16) },
  { id: 'play-nee-soon', kind: 'plaza', smooth: false, outline: box(120, -38, 144, -18) },
  { id: 'play-khatib', kind: 'plaza', smooth: false, outline: box(-184, 98, -160, 118) },
];

export const YISHUN_DAM = { from: [226, 64] as PlanPoint, to: [150, 170] as PlanPoint, width: 9, footway: 3 };

export const YISHUN_STREETS: readonly PlanStreet[] = [
  { id: 'ring-north', name: 'Yishun Ring Road', kind: 'road', width: 10, path: [[-240, -30], [-232, -66], [-204, -86], [-160, -92], [-134, -70], [-110, -44], [-60, -40], [-14, -46], [26, -56], [70, -58], [104, -72], [140, -86], [180, -88], [216, -82], [238, -58], [244, -16], [238, 20], [236, 46], [226, 64]] },
  { id: 'dam-road', name: 'Yishun Dam', kind: 'road', width: YISHUN_DAM.width, pavement: YISHUN_DAM.footway, smooth: false, path: [YISHUN_DAM.from, YISHUN_DAM.to] },
  { id: 'ring-south', name: 'Yishun Ring Road', kind: 'road', width: 10, path: [[150, 170], [142, 180], [114, 187], [70, 188], [24, 186], [-10, 180], [-60, 162], [-110, 156], [-170, 156], [-212, 146], [-234, 112], [-240, 60], [-242, 10], [-240, -30]] },
  { id: 'avenue-2', name: 'Yishun Avenue 2', kind: 'road', width: 10, path: [[-4, -220], [-4, -170], [-6, -120], [-8, -80], [-12, -48]] },
  { id: 'khatib-road', kind: 'road', width: 10, path: [[0, 255], [0, 224], [0, 217], [0, 210], [-0.5, 205], [-2.6, 197], [-8, 182]] },
  { id: 'avenue-1', name: 'Yishun Avenue 1', kind: 'road', width: 8, path: [[260, 10], [240, 10], [200, 14], [160, 22], [120, 30], [80, 24], [48, 6], [23, -4], [0, -2], [-36, 6], [-58, 6]] },
  { id: 'gambas', name: 'Gambas Avenue', kind: 'road', width: 8, path: [[-292, 30], [-264, 30], [-257, 30], [-250, 30], [-241, 30]] },
  { id: 'central-street', name: 'Yishun Central', kind: 'road', width: 8, path: [[-56, -40], [-46, -18], [-58, 6], [-50, 28]] },
  { id: 'pond-walk', kind: 'walk', width: 4, path: [[44, 90], [60, 70], [90, 66], [118, 78], [126, 106], [116, 132], [98, 148], [72, 150], [50, 140], [40, 112], [44, 90]] },
  { id: 'park-track', kind: 'walk', width: 3, path: [[168, -100], [184, -120], [176, -146], [200, -162], [222, -142], [210, -114], [228, -96]] },
  { id: 'bay-walk', kind: 'walk', width: 3, path: [[146, 82], [134, 124], [136, 160], [128, 184]] },
  { id: 'shore-walk', kind: 'walk', width: 3, path: [[160, 52], [184, 56], [200, 50]] },
  { id: 'station-walk', kind: 'walk', width: 4, path: [[8, -108], [-8, -98], [-18, -80]] },
  { id: 'market-linkway', kind: 'walk', width: 3, path: [[-194, -98], [-186, -74], [-190, -64]] },
  { id: 'khatib-linkway', kind: 'walk', width: 3, path: [[-130, 104], [-106, 86], [-78, 78], [-52, 72]] },
  { id: 'courts-south-walk', kind: 'walk', width: 3, path: [[-4, 104], [8, 122], [6, 150], [2, 184]] },
  { id: 'courts-pond', kind: 'walk', width: 3, path: [[14, 60], [30, 52], [46, 58], [56, 72]] },
  { id: 'central-walk', kind: 'walk', width: 3, path: [[-140, -30], [-116, -36], [-104, -38]] },
];

/** The roads a map, the lamps and the cars follow. A car cannot stand on the district's edge, so lines stop short of it. */
export const YISHUN_MAP_ROADS = YISHUN_STREETS.filter(street => street.kind === 'road')
  .map(street => ({ points: planPath(street, 3)
    .map(([x, z]) => ({ x: Math.round(Math.max(-252, Math.min(252, x)) * 10) / 10, z: Math.round(Math.max(-212, Math.min(212, z)) * 10) / 10 }))
    .filter((point, i, all) => !i || point.x !== all[i - 1].x || point.z !== all[i - 1].z) }));

/** A block of flats: its middle, its long side, its depth, how many metres of flat stand over the void deck, and its
 * turn in degrees off the x axis (clockwise on the map, as the plan's `slab` turns). `court` is the side the court
 * lies on, along the block's own depth axis, so the shop and the lobby face the lawn. */
export interface YishunSlab { id: string; x: number; z: number; long: number; deep: number; turn: number; height: number; number: number }
const slabs: readonly (readonly [string, number, number, number, number, number, number])[] = [
  ['cp-north', -190, -56, 58, 13, 4, 40], ['cp-west', -216, -24, 46, 13, 90, 44], ['cp-south', -182, 4, 56, 13, -6, 37], ['cp-east', -154, -28, 34, 13, 98, 44],
  ['yc-north', -84, -22, 50, 14, -8, 37], ['yc-south', -96, 12, 44, 14, 6, 44], ['yc-east', -22, -22, 22, 14, 98, 40], ['yc-west', -128, -8, 40, 13, 86, 51],
  ['ne-north', 130, -56, 60, 13, -5, 44], ['ne-east', 166, -26, 46, 13, 94, 37], ['ne-south', 134, -2, 56, 13, 6, 51], ['ne-west', 98, -28, 36, 13, 84, 40],
  ['kh-north', -176, 80, 60, 13, 5, 44], ['kh-west', -208, 112, 44, 13, 86, 37], ['kh-south', -166, 134, 56, 13, -6, 40], ['kh-east', -136, 106, 36, 13, 96, 51],
  ['courts-west', -84, 66, 56, 13, 90, 44], ['courts-south', -30, 138, 60, 13, -4, 37],
  ['town-a', 84, -150, 50, 14, 0, 42], ['town-b', 120, -136, 44, 13, 90, 36],
];
export const YISHUN_SLABS: readonly YishunSlab[] = slabs.map(([id, x, z, long, deep, turn, height], i) => ({ id, x, z, long, deep, turn, height, number: 600 + i }));

/** World position of a point given along a slab's length (`u`) and across its depth (`v`). */
export function slabPoint(slab: { x: number; z: number; turn: number }, u: number, v: number): PlanPoint {
  const c = Math.cos(slab.turn * Math.PI / 180), s = Math.sin(slab.turn * Math.PI / 180);
  return [Math.round((slab.x + u * c - v * s) * 100) / 100, Math.round((slab.z + u * s + v * c) * 100) / 100];
}
/** Where things stand at the foot of every slab, along its length from the middle. Between them the void deck is open. */
export const SLAB_FOOT = { shopFrom: 7, lobby: [-1.5, 3.5] as const, benchFrom: -18, benchTo: -7 };

// Water. The pond keeps its place and loses its corners. The reservoir is two sheets, one each side of the dam,
// and the dam is the strip of ground left between them. The sea side runs on past the district's edge.
export const YISHUN_POND: readonly PlanPoint[] = planOutline({ outline: [[52, 92], [66, 78], [90, 76], [110, 86], [116, 106], [108, 126], [96, 140], [74, 142], [56, 132], [48, 112]] }, 4);
export const YISHUN_BAY: readonly PlanPoint[] = [[214.9, 66.6], [204, 70], [190, 75], [178, 82], [168, 88], [160, 94], [152, 101], [148, 110], [146, 120], [146, 132], [147, 146], [148, 160]];
const SEA_SHORE: readonly PlanPoint[] = [[38, 220], [40, 219], [70, 210], [110, 207], [144, 209], [149, 197], [151.3, 181], [237.7, 60.6], [252, 66], [260, 66]];
/** The sea side of the dam, out to the district's edge: the edge scenery carries the water on to the east
 * (district-boundaries.ts, `coast`) and stands the reservoir's far bank along the south. */
export const YISHUN_SEA: readonly PlanPoint[] = [...SEA_SHORE, [260, 220]];
/** The ground: everything out to the edge of the modelled world that is not the sea. The pond and the bay are holes in it. */
export const YISHUN_LAND: readonly PlanPoint[] = [[-310, -270], [310, -270], [310, 66], ...[...SEA_SHORE].reverse(), [38, 270], [-310, 270]];
export const YISHUN_WATERS = [YISHUN_POND, YISHUN_BAY, YISHUN_SEA] as const;

/** Rows of rectangles that fill an outline, for collision: a footprint has to be convex and a shore is not. */
export function waterRows(outline: readonly PlanPoint[], step = 2, clip = { minX: -260, maxX: 260, minZ: -220, maxZ: 220 }) {
  const rows: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [];
  const minZ = Math.max(clip.minZ, Math.min(...outline.map(p => p[1]))), maxZ = Math.min(clip.maxZ, Math.max(...outline.map(p => p[1])));
  for (let z = Math.floor(minZ / step) * step; z < maxZ; z += step) {
    const mid = z + step / 2, crossings: number[] = [];
    outline.forEach((a, i) => { const b = outline[(i + 1) % outline.length]; if (a[1] > mid !== b[1] > mid) crossings.push(a[0] + (b[0] - a[0]) * (mid - a[1]) / (b[1] - a[1])); });
    crossings.sort((a, b) => a - b);
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      const from = Math.max(clip.minX, crossings[i]), to = Math.min(clip.maxX, crossings[i + 1]);
      if (to - from > 0.5) rows.push({ minX: Math.round(from * 10) / 10, maxX: Math.round(to * 10) / 10, minZ: z, maxZ: z + step });
    }
  }
  return rows;
}
export const insideYishunWater = (x: number, z: number) => YISHUN_WATERS.some(outline => {
  let hit = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const a = outline[i], b = outline[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit; }
  return hit;
});

/** The practice range stands on the stadium pitch, shooting west. */
export const YISHUN_PITCH = { x: -118, z: 196, halfX: 34, halfZ: 15 };
export const YISHUN_GRANDSTAND = { x: -118, z: 171, width: 68, depth: 10, deck: 5 };
export const YISHUN_LOOKOUT = { x: 100, z: 158, size: 10, deck: 6, stairFromX: 62 };
export const YISHUN_PAVILION = { x: 206, z: 44, width: 20, depth: 10 };
export const YISHUN_INTERCHANGE = { minX: 40, maxX: 88, minZ: -102, maxZ: -70 };

/**
 * How each road's edges are finished (kerbed-streets). Ring Road is an estate road: grey kerbs, a grass verge with
 * rain trees and a concrete footpath. Avenue 2 past the mall and the station, and Yishun Central, are the town
 * centre's streets: kerbs painted black and white, and granite pavers to the kerb. Avenue 1 has a clipped hedge in
 * its verge. The dam has grey kerbs and a concrete footway to each parapet, with nothing planted on it.
 */
const FINISH: Record<string, HeartlandFinish> = {
  'ring-north': { kerb: 'plain', verge: 'grass', vergeWidth: 1.5, footway: 'concrete', footwayWidth: 1.8 },
  'ring-south': { kerb: 'plain', verge: 'grass', vergeWidth: 1.5, footway: 'concrete', footwayWidth: 1.8 },
  'khatib-road': { kerb: 'plain', verge: 'grass', vergeWidth: 1.5, footway: 'concrete', footwayWidth: 1.8, outs: [roadOut('yishun-to-upper-thomson')] },
  'dam-road': { kerb: 'plain', verge: 'none', footway: 'concrete', footwayWidth: 2.7 },
  'avenue-2': { kerb: 'painted', verge: 'none', footway: 'pavers', footwayWidth: 3 },
  'avenue-1': { kerb: 'plain', verge: 'hedge', vergeWidth: 1.2, footway: 'concrete', footwayWidth: 1.8 },
  gambas: { kerb: 'plain', verge: 'grass', vergeWidth: 1.5, footway: 'concrete', footwayWidth: 1.8, outs: [roadOut('yishun-to-woodlands')] },
  'central-street': { kerb: 'painted', verge: 'none', footway: 'pavers', footwayWidth: 3 },
};
/** A straight line (the dam) in steps of about ten metres, as the curved ones are. */
const stepped = (line: PlanPoint[]): PlanPoint[] => line.length > 2 ? line : Array.from({ length: 14 }, (_, i) => [line[0][0] + (line[1][0] - line[0][0]) * i / 13, line[0][1] + (line[1][1] - line[0][1]) * i / 13] as const);
/** The roads at street level: carriageways a kerb below the pavements, and the zebras where the linkways, the
 * station, the stadium and the hospital meet a road. */
export const YISHUN_KERBED: KerbedStreets = heartlandStreets(YISHUN_STREETS, FINISH, [
  ['avenue-2', -6.6, -98], ['ring-north', -188, -88], ['ring-north', 38, -57], ['ring-south', -110, 156], ['ring-south', 40, 187],
  ['avenue-1', 132, 28], ['central-street', -47, -18],
], { line: street => stepped(planPath(street)) });

/** The stadium's swimming pool, a hole in the ground as the pond is. */
export const YISHUN_POOL = { minX: -218, maxX: -178, minZ: 180, maxZ: 198 };
export const YISHUN_POOL_OUTLINE: readonly PlanPoint[] = [[YISHUN_POOL.minX, YISHUN_POOL.minZ], [YISHUN_POOL.maxX, YISHUN_POOL.minZ], [YISHUN_POOL.maxX, YISHUN_POOL.maxZ], [YISHUN_POOL.minX, YISHUN_POOL.maxZ]];
/** The land the streets are cut out of: the ground with the pond, the bay and the pool left out, so nothing of the
 * streets' bed lies under the water. */
export const YISHUN_STREET_LAND: readonly PlanPoint[] = withoutWater(YISHUN_LAND, [YISHUN_POND, YISHUN_BAY, YISHUN_POOL_OUTLINE]);
