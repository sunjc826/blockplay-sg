/** Woodlands' strait, causeway, streets, open ground, blocks of flats and landmark lots as built, from the `town`
 * plan (src/plans/woodlands-town.ts, built on the owner's advance approval of 2026-12-16). The scene lays these out
 * and the map draws them; the plan file is the proposal and is not read by the game, so a later change to the
 * drawing does not move a built street. Where the build departs from the drawing is listed in docs/WOODLANDS.md,
 * "The town plan, as built". North is -z: the Johor Strait runs along the north edge. */
import { planPath, type PlanArea, type PlanPoint, type PlanStreet } from './level-plan';
import type { KerbedStreets } from './kerbed-streets';
import { heartlandStreets, withoutWater, type HeartlandFinish } from './heartland-streets';
import { roadOut } from './roads-out';
import { waterRows } from './yishun-layout';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }
const rect = (minX: number, minZ: number, maxX: number, maxZ: number): Rect => ({ minX, maxX, minZ, maxZ });
const r1 = (n: number) => Math.round(n * 10) / 10;
const rounded = (points: readonly PlanPoint[]): PlanPoint[] => points.map(([x, z]) => [r1(x), r1(z)] as const);

// The Causeway: an embankment straight out across the strait, the road down its west side and the railway on its
// east shoulder.
export const WOODLANDS_CAUSEWAY = { x: -150, west: -162, east: -126, rail: -134, far: -218 };

// The strait. The Singapore shore, west to east, either side of the causeway: it swells north where Woodlands
// Waterfront Park is, and Sungei Cina's mouth cuts into it at Admiralty Park.
const SHORE_WEST: readonly PlanPoint[] = [[-300, -146], [-262, -148], [-228, -152], [-192, -152], [WOODLANDS_CAUSEWAY.west, -150]];
const SHORE_EAST: readonly PlanPoint[] = [[WOODLANDS_CAUSEWAY.east, -150], [-96, -154], [-60, -162], [-22, -168], [16, -170], [50, -166], [84, -158], [116, -150], [140, -142],
  [152, -128], [160, -112], [172, -104], [186, -106], [196, -120], [206, -138], [232, -150], [262, -154], [300, -156]];
export const WOODLANDS_SHORE_WEST: readonly PlanPoint[] = rounded(planPath({ path: SHORE_WEST }, 4));
export const WOODLANDS_SHORE_EAST: readonly PlanPoint[] = rounded(planPath({ path: SHORE_EAST }, 4));
/** The strait's two sheets, each a closed outline along the top of its banks: the Singapore shore, the far shore and
 * the causeway's side. */
export const WOODLANDS_STRAIT_WEST: readonly PlanPoint[] = [...WOODLANDS_SHORE_WEST, [WOODLANDS_CAUSEWAY.west, WOODLANDS_CAUSEWAY.far], [-230, -219], [-300, -220]];
export const WOODLANDS_STRAIT_EAST: readonly PlanPoint[] = [...WOODLANDS_SHORE_EAST, [300, -222], [150, -218], [0, -221], [WOODLANDS_CAUSEWAY.east, WOODLANDS_CAUSEWAY.far]];
export const WOODLANDS_STRAITS = [WOODLANDS_STRAIT_WEST, WOODLANDS_STRAIT_EAST] as const;
/** The strait's banks: how far the bank runs out from its top to the water's edge, where the water stands below the
 * town and how deep the bed lies. Nobody goes down the bank: rocks or a rail line its top, and the water is too deep
 * to wade. The surface is within 0.6 m of the town's level, which is what water-beds takes for open water over a
 * basin the district carved itself. */
export const WOODLANDS_BANK = { run: 3, surface: -.55, bed: -2 };
/** The pond of Marsiling Park: an oval pool inside a stone kerb, too small to go into. */
export const WOODLANDS_POND = { x: -118, z: 64, rx: 15, rz: 10 };
export const WOODLANDS_POND_OUTLINE: readonly PlanPoint[] = Array.from({ length: 20 }, (_, i) => [r1(WOODLANDS_POND.x + Math.cos(i / 20 * Math.PI * 2) * WOODLANDS_POND.rx), r1(WOODLANDS_POND.z + Math.sin(i / 20 * Math.PI * 2) * WOODLANDS_POND.rz)] as const);

const inside = (outline: readonly PlanPoint[], x: number, z: number) => {
  let hit = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const a = outline[i], b = outline[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit; }
  return hit;
};
const ringDistance = (ring: readonly PlanPoint[], x: number, z: number) => {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
};
export const insideWoodlandsStrait = (x: number, z: number) => WOODLANDS_STRAITS.some(strait => inside(strait, x, z));
export const insideWoodlandsWater = (x: number, z: number) => insideWoodlandsStrait(x, z) || inside(WOODLANDS_POND_OUTLINE, x, z);
/** How far a point is from the nearest bank's top. */
export const shoreDistance = (x: number, z: number) => Math.min(...WOODLANDS_STRAITS.map(strait => ringDistance(strait, x, z)));
const ringArea = (ring: readonly PlanPoint[]) => ring.reduce((sum, [x, z], i) => { const [nx, nz] = ring[(i + 1) % ring.length]; return sum + x * nz - nx * z; }, 0);
/** A closed outline set off by `d` metres: positive is outwards. */
export function offsetRing(ring: readonly PlanPoint[], d: number): PlanPoint[] {
  const turn = Math.sign(ringArea(ring)) || 1, n = ring.length;
  return ring.map(([x, z], i) => {
    const [ax, az] = ring[(i - 1 + n) % n], [bx, bz] = ring[(i + 1) % n], length = Math.hypot(bx - ax, bz - az) || 1;
    return [r1(x + (bz - az) / length * d * turn), r1(z - (bx - ax) / length * d * turn)] as const;
  });
}

/** The ways out over the water: level decks along one axis, cut out of the water's collision exactly. */
export interface WoodlandsDeck { id: string; name: string; axis: 'x' | 'z'; at: number; from: number; to: number; width: number; kind: 'jetty' | 'boardwalk' }
export const WOODLANDS_DECKS: readonly WoodlandsDeck[] = [
  // The jetty of Woodlands Waterfront Park, out from the middle of the promenade towards Johor.
  { id: 'jetty', name: 'Woodlands jetty', axis: 'z', at: 16, from: -204, to: -166, width: 10, kind: 'jetty' },
  // The boardwalk across the mouth of Sungei Cina, among the mangroves of Admiralty Park.
  { id: 'mangrove', name: 'Mangrove boardwalk', axis: 'x', at: -129, from: 144, to: 208, width: 6, kind: 'boardwalk' },
];
export const deckRect = (b: WoodlandsDeck): Rect => b.axis === 'z' ? rect(b.at - b.width / 2, b.from, b.at + b.width / 2, b.to) : rect(b.from, b.at - b.width / 2, b.to, b.at + b.width / 2);

export const WOODLANDS_CLIP = { minX: -262, maxX: 262, minZ: -227, maxZ: 172 };
const cut = (rows: Rect[], hole: Rect) => rows.flatMap(row => row.maxZ <= hole.minZ || row.minZ >= hole.maxZ || row.maxX <= hole.minX || row.minX >= hole.maxX ? [row]
  : [...(row.minX < hole.minX - .3 ? [{ ...row, maxX: hole.minX }] : []), ...(row.maxX > hole.maxX + .3 ? [{ ...row, minX: hole.maxX }] : [])]);
/** Where nobody can walk because it is water: rows of rectangles, with the jetty and the boardwalk left out of them. */
export function woodlandsWaterRows(): Rect[] {
  let sea: Rect[] = WOODLANDS_STRAITS.flatMap(strait => waterRows(strait, 2, WOODLANDS_CLIP));
  for (const deck of WOODLANDS_DECKS) sea = cut(sea, deckRect(deck));
  return [...sea, ...waterRows(WOODLANDS_POND_OUTLINE, 2, WOODLANDS_CLIP)];
}
/** An outline as bands of `step` metres from north to south, each `[x, z, width, depth]`: how the map draws the water. */
export function woodlandsWaterBands(outline: readonly PlanPoint[], step: number): [number, number, number, number][] {
  return waterRows(outline, step, WOODLANDS_CLIP).map(row => [row.minX, row.minZ, r1(row.maxX - row.minX), step]);
}

/** The land: the whole district and the far shore, with the strait's two sheets holes in it. */
export const WOODLANDS_LAND: readonly PlanPoint[] = [[-320, -420], [320, -420], [320, 230], [-320, 230]];

// The MRT. The North-South Line's viaduct runs straight across the middle, with Marsiling station by the park and
// Woodlands station at the town centre. The Thomson-East Coast Line is underground: three entrances stand for it.
export const WOODLANDS_VIADUCT = { z: 20, half: 5.5, deck: 12.6, from: -276, to: 276 };
export const WOODLANDS_MARSILING_STATION = { x: -118, name: 'MARSILING' };
export const WOODLANDS_STATION = { x: 14, name: 'WOODLANDS' };
/** The Thomson-East Coast Line's entrances: Woodlands North by Admiralty Park, Woodlands in the station's plaza and
 * Woodlands South by the road to Upper Thomson. */
export const WOODLANDS_TEL: readonly { id: string; name: string; lot: Rect; door: 'x' | 'z' }[] = [
  { id: 'te1', name: 'TE1  WOODLANDS NORTH', lot: rect(126, -72, 136, -60), door: 'x' },
  { id: 'te2', name: 'TE2  WOODLANDS', lot: rect(8, 84, 20, 92), door: 'z' },
  { id: 'te3', name: 'TE3  WOODLANDS SOUTH', lot: rect(16, 128, 28, 138), door: 'x' },
];

// The checkpoint, where Woodlands Centre Road runs out onto the Causeway.
/** The lanes under the canopy: the road, with a row of booths on the pavement each side. */
export const WOODLANDS_LANES = rect(-178, -136, -124, -92);
export const WOODLANDS_CHECKPOINT_HALL = rect(-236, -136, -178, -92);
export const WOODLANDS_TRAIN_CHECKPOINT = rect(-124, -140, -102, -100);
export const WOODLANDS_MOSQUE = rect(-240, -74, -208, -48);

// The waterfront.
export const WOODLANDS_JETTY_PLAZA = rect(2, -164, 30, -140);
export const WOODLANDS_PAVILION = rect(36, -154, 58, -138);
export const WOODLANDS_PLAY = { x: -52, z: -134 };
export const WOODLANDS_FITNESS = { x: -80, z: -138 };
export const WOODLANDS_EVENT_LAWN = rect(66, -148, 104, -116);
// Admiralty Park, round Sungei Cina's mouth.
export const WOODLANDS_SLIDES = { x: 240, z: -124 };
export const WOODLANDS_PARK_CAFE = rect(213, -116, 227, -102);

// The town centre, south of the viaduct.
/** Causeway Point: two galleries of shops round an open court. */
export const WOODLANDS_MALL = rect(30, 30, 90, 90);
export const WOODLANDS_MALL_RING = 11;
export const WOODLANDS_MALL_FLOORS = [5, 10] as const;
export const WOODLANDS_STATION_PLAZA = rect(-2, 26, 30, 94);
export const WOODLANDS_CIVIC = rect(-44, 34, -2, 64);
export const WOODLANDS_CIVIC_SQUARE = rect(-34, 66, -2, 92);
export const WOODLANDS_INTERCHANGE = rect(-48, -22, 6, 8);
export const WOODLANDS_WOODS_SQUARE: readonly Rect[] = [rect(40, -20, 62, 8), rect(74, -20, 98, 8)];
export const WOODLANDS_MARSILING_MALL = rect(-152, -20, -98, 8);
export const WOODLANDS_STAND = rect(126, 42, 142, 88);
/** The stadium's field, which carries the practice range, shooting west. */
export const WOODLANDS_FIELD = rect(148, 38, 240, 94);
export const WOODLANDS_RANGE = { x: 226, z: 66 };
export const WOODLANDS_888_PLAZA = rect(190, 122, 244, 144);
// Marsiling Park, south of Marsiling station.
export const WOODLANDS_PARK = rect(-164, 30, -72, 94);
export const WOODLANDS_PARK_TOWER = { x: -90, z: 44 };
export const WOODLANDS_PARK_PAVILION = rect(-99, 79, -87, 87);

/** The courts between the flats: a playground on rubber, a fitness corner beside it and hedges on two sides. */
export const WOODLANDS_COURTS: readonly PlanPoint[] = [[52, -58], [-86, 157], [-232, 104]];

/** Paved ground. The district is grass from edge to edge under all of it (LEVEL-DESIGN principle 28). */
export const WOODLANDS_AREAS: readonly PlanArea[] = [
  { id: 'checkpoint-apron', kind: 'plaza', name: 'Woodlands Checkpoint', smooth: false, outline: box(-240, -140, -98, -88) },
  { id: 'mosque-court', kind: 'plaza', name: 'Masjid An-Nur', smooth: false, outline: box(-244, -78, -204, -44) },
  { id: 'jetty-plaza', kind: 'plaza', name: 'Jetty plaza', smooth: false, outline: box(2, -164, 30, -140) },
  { id: 'pavilion-terrace', kind: 'plaza', smooth: false, outline: box(32, -156, 62, -136) },
  { id: 'park-cafe-terrace', kind: 'plaza', smooth: false, outline: box(208, -120, 230, -100) },
  { id: 'north-station-forecourt', kind: 'plaza', name: 'Woodlands North station', smooth: false, outline: box(124, -76, 142, -56) },
  { id: 'marsiling-mall-floor', kind: 'plaza', name: 'Marsiling Mall', smooth: false, outline: box(-156, -24, -94, 12) },
  { id: 'marsiling-forecourt', kind: 'plaza', name: 'Marsiling station', smooth: false, outline: box(-142, 12, -94, 38) },
  { id: 'interchange-floor', kind: 'plaza', name: 'Bus interchange', smooth: false, outline: box(-52, -26, 10, 12) },
  { id: 'woods-square-floor', kind: 'plaza', name: 'Woods Square', smooth: false, outline: box(36, -22, 102, 12) },
  { id: 'station-plaza', kind: 'plaza', name: 'Woodlands station', smooth: false, outline: box(-2, 12, 30, 94) },
  { id: 'mall-floor', kind: 'plaza', name: 'Causeway Point', smooth: false, outline: box(28, 28, 100, 94) },
  { id: 'civic-floor', kind: 'plaza', name: 'Civic Centre', smooth: false, outline: box(-46, 30, -2, 66) },
  { id: 'civic-square', kind: 'plaza', name: 'Civic square', smooth: false, outline: box(-34, 66, -2, 92) },
  { id: 'stand-apron', kind: 'plaza', name: 'Woodlands Stadium', smooth: false, outline: box(124, 38, 146, 92) },
  { id: 'plaza-888', kind: 'plaza', name: '888 Plaza', smooth: false, outline: box(186, 118, 248, 147) },
  { id: 'south-station-forecourt', kind: 'plaza', name: 'Woodlands South station', smooth: false, outline: box(10, 120, 32, 142) },
  { id: 'park-tower-court', kind: 'plaza', smooth: false, outline: box(-98, 36, -82, 52) },
];

const pondWalk: PlanPoint[] = Array.from({ length: 21 }, (_, i) => [r1(WOODLANDS_POND.x + Math.cos(i / 20 * Math.PI * 2) * (WOODLANDS_POND.rx + 6)), r1(WOODLANDS_POND.z + Math.sin(i / 20 * Math.PI * 2) * (WOODLANDS_POND.rz + 6))] as const);
export const WOODLANDS_STREETS: readonly PlanStreet[] = [
  { id: 'woodlands-centre-road', name: 'Woodlands Centre Road and the Causeway', kind: 'road', width: 10, path: [[-206, 210], [-200, 150], [-191, 98], [-182, 56], [-172, 10], [-166, -30], [-158, -66], [-153, -90], [-150, -112], [-150, -150], [-150, -190], [-150, -240]] },
  { id: 'admiralty-road-west', name: 'Admiralty Road West', kind: 'road', width: 8, path: [[-158, -66], [-120, -76], [-76, -92], [-30, -104], [20, -108], [70, -102], [112, -94], [150, -86], [196, -86], [240, -92], [285, -94]] },
  { id: 'woodlands-avenue-3', name: 'Woodlands Avenue 3', kind: 'road', width: 10, path: [[-285, -28], [-240, -32], [-200, -28], [-166, -30], [-112, -36], [-60, -40], [-10, -36], [40, -32], [90, -36], [114, -38], [150, -40], [195, -35], [226, -30], [242, -22.7], [250, -21], [257, -21], [264, -21], [292, -21]] },
  { id: 'woodlands-avenue-5', name: 'Woodlands Avenue 5', kind: 'road', width: 8, path: [[-191, 98], [-150, 104], [-100, 110], [-60, 108], [-32, 106], [20, 104], [70, 108], [114, 110], [160, 114], [200, 110.5], [228, 110], [242, 103.6], [250, 102], [257, 102], [264, 102], [292, 102]] },
  { id: 'woodlands-square', name: 'Woodlands Square', kind: 'road', width: 8, path: [[-60, -40], [-64, -8], [-62, 24], [-58, 56], [-46, 88], [-32, 106], [-20, 122], [-13.5, 138], [-10.3, 151], [-9, 160], [-9, 167], [-9, 174], [-9, 205]] },
  { id: 'woodlands-avenue-7', name: 'Woodlands Avenue 7', kind: 'road', width: 8, path: [[112, -94], [116, -64], [114, -38], [110, -4], [108, 22], [112, 60], [116, 90], [114, 110], [112, 140], [114, 210]] },
  // Woodlands Waterfront Park: the promenade along the sea wall, and the walks down to it from Admiralty Road West.
  { id: 'promenade', name: 'Waterfront promenade', kind: 'walk', width: 5, path: [[-120, -143], [-96, -147], [-60, -155], [-22, -161], [16, -163], [50, -159], [84, -151], [116, -143], [138, -135], [146, -129]] },
  { id: 'promenade-east', name: 'Admiralty Park shore walk', kind: 'walk', width: 4, path: [[206, -129], [214, -137], [232, -143], [256, -147]] },
  { id: 'jetty-walk', kind: 'walk', width: 5, path: [[17, -114], [16, -128], [16, -140]] },
  { id: 'park-walk-west', kind: 'walk', width: 4, path: [[-76, -99], [-70, -118], [-58, -144], [-56, -153]] },
  { id: 'park-walk-east', kind: 'walk', width: 4, path: [[86, -106], [90, -124], [106, -140], [110, -143]] },
  { id: 'park-connector', name: 'Park connector', kind: 'walk', width: 3, path: [[-90, -128], [-78, -120], [-40, -118], [-6, -126], [2, -134]] },
  { id: 'park-connector-east', kind: 'walk', width: 3, path: [[30, -134], [44, -128], [64, -112], [100, -110], [124, -122], [136, -132]] },
  { id: 'checkpoint-walk', kind: 'walk', width: 4, path: [[-91, -110], [-90, -128], [-103, -144], [-118, -146]] },
  { id: 'inlet-walk', kind: 'walk', width: 4, path: [[130, -98], [134, -116], [140, -130]] },
  { id: 'admiralty-walk', kind: 'walk', width: 4, path: [[204, -94], [205, -112], [207, -127]] },
  { id: 'slides-walk', kind: 'walk', width: 3, path: [[210, -122], [222, -126], [240, -136], [250, -144]] },
  // Under the viaduct's south side: the park connector to Marsiling station, and the one east to the Yishun road.
  { id: 'viaduct-walk-west', name: 'Park connector', kind: 'walk', width: 4, path: [[-256, 32], [-220, 31], [-186, 32]] },
  { id: 'viaduct-walk-east', name: 'Park connector', kind: 'walk', width: 4, path: [[122, 31], [170, 33], [222, 32], [246, 32]] },
  // Marsiling Park: the walk round the pond and the ways in.
  { id: 'pond-walk', name: 'Marsiling Park', kind: 'walk', width: 3, smooth: false, path: pondWalk },
  { id: 'park-gate-north', kind: 'walk', width: 4, path: [[-118, 38], [-118, 48]] },
  { id: 'park-gate-east', kind: 'walk', width: 4, path: [[-67, 60], [-84, 62], [-97, 64]] },
  { id: 'park-gate-west', kind: 'walk', width: 4, path: [[-175, 72], [-156, 68], [-139, 64]] },
  { id: 'park-gate-south', kind: 'walk', width: 3, path: [[-112, 102], [-116, 90], [-118, 80]] },
  // The precincts' covered walks.
  { id: 'linkway-north', kind: 'walk', width: 3, path: [[35, -41], [30, -62], [36, -80], [37, -98]] },
  { id: 'linkway-west', kind: 'walk', width: 3, path: [[-84, -45], [-88, -62], [-90, -80]] },
  { id: 'linkway-south', kind: 'walk', width: 3, path: [[-78, 117], [-78, 130], [-80, 140]] },
  { id: 'linkway-mid', kind: 'walk', width: 3, path: [[62, 115], [63, 140], [60, 164]] },
  { id: 'south-station-walk', kind: 'walk', width: 4, path: [[-8, 123], [4, 123], [14, 124]] },
  { id: 'square-walk', kind: 'walk', width: 5, path: [[14, 94], [14, 97]] },
];

/** The roads a map, the lamps and the cars follow. A car cannot stand on the district's edge, so lines stop short of it. */
export const WOODLANDS_MAP_ROADS = WOODLANDS_STREETS.filter(street => street.kind === 'road')
  .map(street => ({ points: planPath(street, 3)
    .map(([x, z]) => ({ x: Math.round(Math.max(-252, Math.min(252, x)) * 10) / 10, z: Math.round(Math.max(-217, Math.min(162, z)) * 10) / 10 }))
    .filter((point, i, all) => !i || point.x !== all[i - 1].x || point.z !== all[i - 1].z) }));

/** A block of flats: its middle, its long side, its depth, its turn in degrees off the x axis (clockwise on the map)
 * and how many metres of flat stand over the void deck. */
export interface WoodlandsSlab { id: string; x: number; z: number; long: number; deep: number; turn: number; height: number; number: number }
const slabs: readonly (readonly [string, number, number, number, number, number, number])[] = [
  // Marsiling Rise and Woodlands Street 13, between Admiralty Road West and Avenue 3.
  ['mn-west', -114, -55, 40, 13, -3, 36], ['mn-a', -60, -72, 40, 13, -14, 42], ['mn-b', 6, -84, 44, 13, 0, 39], ['mn-c', 66, -78, 40, 13, 8, 45], ['mn-d', -8, -58, 34, 13, 3, 36],
  // Woodlands North, east of Avenue 7.
  ['ne-west', 168, -63, 42, 13, 2, 39], ['ne-east', 222, -60, 40, 13, -6, 45], ['ea-north', 166, -8, 50, 13, 4, 42],
  // Marsiling Drive, down the west edge.
  ['mw-north', -226, -4, 44, 13, 2, 39], ['mw-mid', -238, 60, 40, 13, 88, 36], ['mw-row', -214, 66, 34, 13, 96, 42], ['sw-edge', -232, 140, 36, 13, 4, 39],
  // Marsiling Lane, south of Avenue 5.
  ['ms-west', -160, 132, 44, 13, 4, 42], ['ms-mid', -108, 136, 44, 13, -3, 36], ['ms-back', -134, 158, 48, 13, 2, 45], ['ms-east', -50, 140, 40, 13, 5, 39],
  // Woodlands South and Woodlands Drive 50.
  ['ss-west', 34, 152, 44, 13, 3, 39], ['ss-east', 86, 142, 36, 13, 90, 45], ['se-west', 152, 146, 44, 13, -4, 42], ['se-back', 214, 158, 46, 13, 2, 36],
];
export const WOODLANDS_SLABS: readonly WoodlandsSlab[] = slabs.map(([id, x, z, long, deep, turn, height], i) => ({ id, x, z, long, deep, turn, height, number: 301 + i * 13 }));
/** The void deck's height, and where things stand at the foot of every slab, along its length from the middle. */
export const WOODLANDS_SLAB_FOOT = { deck: 3.4, shopFrom: 8, lobby: [-1.5, 3.5] as const };

/**
 * How each road's edges are finished (kerbed-streets), within the plan's three metres of pavement. Woodlands Centre
 * Road is the approach to the checkpoint and runs on over the Causeway: grey kerbs, no verge and a concrete path, as
 * the causeway's road had before the rebuild. Woodlands Square, the town centre's street, has kerbs painted black
 * and white, a clipped hedge in the verge and granite pavers, as the road past Causeway Point had. Avenue 7 has
 * painted kerbs and a concrete path against the mall's taxi stand. Admiralty Road West along the parks, and Avenues 3
 * and 5 between the precincts, have grey kerbs, a grass verge and a concrete path.
 */
const FINISH: Record<string, HeartlandFinish> = {
  'woodlands-centre-road': { kerb: 'plain', verge: 'none', footway: 'concrete' },
  'admiralty-road-west': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'woodlands-avenue-3': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete', outs: [roadOut('woodlands-to-yishun')] },
  'woodlands-avenue-5': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete', outs: [roadOut('woodlands-to-punggol')] },
  'woodlands-square': { kerb: 'painted', verge: 'hedge', vergeWidth: 1.2, footway: 'pavers', outs: [roadOut('woodlands-to-upper-thomson')] },
  'woodlands-avenue-7': { kerb: 'painted', verge: 'none', footway: 'concrete' },
};
/** The roads at street level: carriageways a kerb below the pavements, and the zebras where the parks' walks, the
 * stations' forecourts, the town centre's squares and the precincts' covered walks meet a road. */
export const WOODLANDS_KERBED: KerbedStreets = heartlandStreets(WOODLANDS_STREETS, FINISH, [
  ['woodlands-centre-road', -177, 32], ['woodlands-centre-road', -196, 128],
  ['admiralty-road-west', -76, -92], ['admiralty-road-west', 18, -108], ['admiralty-road-west', 86, -100], ['admiralty-road-west', 130, -90], ['admiralty-road-west', 204, -87],
  ['woodlands-avenue-3', -224, -30], ['woodlands-avenue-3', -112, -36], ['woodlands-avenue-3', -22, -37], ['woodlands-avenue-3', 36, -32], ['woodlands-avenue-3', 172, -38],
  ['woodlands-avenue-5', -78, 109], ['woodlands-avenue-5', 14, 104], ['woodlands-avenue-5', 62, 107], ['woodlands-avenue-5', 150, 113], ['woodlands-avenue-5', 216, 110],
  ['woodlands-square', -63, 8], ['woodlands-square', -57, 60], ['woodlands-square', -11, 144],
  ['woodlands-avenue-7', 115, -66], ['woodlands-avenue-7', 109, 6], ['woodlands-avenue-7', 113, 66], ['woodlands-avenue-7', 113, 130],
]);
/** The land the streets are cut out of: the strait is left out of it. */
export const WOODLANDS_STREET_LAND: readonly PlanPoint[] = withoutWater(WOODLANDS_LAND, [WOODLANDS_STRAIT_WEST, WOODLANDS_STRAIT_EAST, WOODLANDS_POND_OUTLINE]);
