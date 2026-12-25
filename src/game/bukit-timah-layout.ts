/** Bukit Timah's roads, trails, open ground, waters, shop rows, houses, flats and landmark lots as built, from the
 * `hill-and-corridor` plan (src/plans/bukit-timah-hill-and-corridor.ts, built on the owner's advance approval of
 * 2026-12-16). The scene lays these out and the map draws them; the plan file is the proposal and is not read by the
 * game, so a later change to the drawing does not move a built street. Where the build departs from the drawing is
 * listed in docs/BUKIT-TIMAH.md, "The plan, as built". North is -z: Upper Bukit Timah Road comes down from the
 * north-west to the Beauty World junction, the Rail Corridor runs beside it at the foot of the hill and on over
 * Bukit Timah Road to the old station, and the hill and its reserve fill the north. The ground's heights are in
 * bukit-timah-ground.ts. */
import { roadOut } from './roads-out';
import { planOutline, planPath, streetPavement, type PlanArea, type PlanPoint, type PlanStreet } from './level-plan';
import type { KerbedStreets } from './kerbed-streets';
import { heartlandStreets, withoutWater, type HeartlandFinish } from './heartland-streets';
import { slabPoint, waterRows } from './yishun-layout';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }
const rect = (minX: number, minZ: number, maxX: number, maxZ: number): Rect => ({ minX, maxX, minZ, maxZ });
const r1 = (n: number) => Math.round(n * 10) / 10;
const rounded = (points: readonly PlanPoint[]): PlanPoint[] => points.map(([x, z]) => [r1(x), r1(z)] as const);

export const insideOutline = (outline: readonly PlanPoint[], x: number, z: number) => {
  let hit = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const a = outline[i], b = outline[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit; }
  return hit;
};
/** How far a point is from a closed outline's edge. */
export const ringDistance = (ring: readonly PlanPoint[], x: number, z: number) => {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
};
/** How far a point is from an open line. */
export const lineDistance = (line: readonly PlanPoint[], x: number, z: number) => {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
};
const ringArea = (ring: readonly PlanPoint[]) => ring.reduce((sum, [x, z], i) => { const [nx, nz] = ring[(i + 1) % ring.length]; return sum + x * nz - nx * z; }, 0);
/** A closed outline set off by `d` metres: positive is outwards. */
export function offsetRing(ring: readonly PlanPoint[], d: number): PlanPoint[] {
  const turn = Math.sign(ringArea(ring)) || 1, n = ring.length;
  return ring.map(([x, z], i) => {
    const [ax, az] = ring[(i - 1 + n) % n], [bx, bz] = ring[(i + 1) % n], length = Math.hypot(bx - ax, bz - az) || 1;
    return [r1(x + (bz - az) / length * d * turn), r1(z - (bx - ax) / length * d * turn)] as const;
  });
}

// Waters. Hindhede Quarry's lake lies at the hill's western foot with the quarry's face behind it, and the Bukit
// Timah canal runs in its concrete channel along the south side of Bukit Timah Road, under the rail truss.
const QUARRY: readonly PlanPoint[] = [[-96, -170], [-102, -152], [-94, -137], [-78, -129], [-60, -131], [-48, -143], [-44, -158], [-50, -174], [-64, -184], [-82, -182]];
/** The quarry lake's outline along the top of its bank. */
export const BUKIT_TIMAH_QUARRY: readonly PlanPoint[] = rounded(planOutline({ outline: QUARRY }, 3));
/** The canal's outline: a channel ten metres wide that follows the road. It ends at a culvert's headwall at each end. */
export const BUKIT_TIMAH_CANAL: readonly PlanPoint[] = [[88, 114.4], [112, 111.6], [156, 115.6], [200, 123.6], [236, 126.2], [236, 136.2], [200, 133.6], [156, 125.6], [112, 121.6], [88, 124.4]];
export const BUKIT_TIMAH_WATERS = [BUKIT_TIMAH_QUARRY, BUKIT_TIMAH_CANAL] as const;
/** A water's bank: how far it runs out from its top to the water's edge, where the water stands below the town and
 * how deep the bed lies. Nobody goes down either: a rail lines each, and the water is collision from side to side. The
 * surfaces are within 0.6 m of the town's level, which is what water-beds takes for open water over a basin the
 * district carved itself. */
export const BUKIT_TIMAH_QUARRY_BANK = { run: 3, surface: -.55, bed: -2.2 };
export const BUKIT_TIMAH_CANAL_BANK = { run: 1.2, surface: -.55, bed: -1.5 };
export const insideBukitTimahQuarry = (x: number, z: number) => insideOutline(BUKIT_TIMAH_QUARRY, x, z);
export const insideBukitTimahWater = (x: number, z: number) => insideBukitTimahQuarry(x, z) || insideOutline(BUKIT_TIMAH_CANAL, x, z);
/** How far a point is from the nearest water's edge. */
export const shoreDistance = (x: number, z: number) => Math.min(ringDistance(BUKIT_TIMAH_QUARRY, x, z), ringDistance(BUKIT_TIMAH_CANAL, x, z));

/** The ways out over the water: level decks along one axis, cut out of the water's collision exactly. */
export interface BukitTimahDeck { id: string; name: string; axis: 'x' | 'z'; at: number; from: number; to: number; width: number }
export const BUKIT_TIMAH_DECKS: readonly BukitTimahDeck[] = [
  // The quarry's lookout, out from the south bank towards the face.
  { id: 'lookout', name: 'Quarry lookout', axis: 'z', at: -74, from: -146, to: -124, width: 7 },
  // The footbridge over the canal, from the road's pavement to the green.
  { id: 'footbridge', name: 'Canal footbridge', axis: 'z', at: 196, from: 120, to: 137, width: 4 },
];
export const deckRect = (b: BukitTimahDeck): Rect => b.axis === 'z' ? rect(b.at - b.width / 2, Math.min(b.from, b.to), b.at + b.width / 2, Math.max(b.from, b.to)) : rect(Math.min(b.from, b.to), b.at - b.width / 2, Math.max(b.from, b.to), b.at + b.width / 2);

export const BUKIT_TIMAH_CLIP = { minX: -255, maxX: 255, minZ: -210, maxZ: 210 };
const cut = (rows: Rect[], hole: Rect) => rows.flatMap(row => row.maxZ <= hole.minZ || row.minZ >= hole.maxZ || row.maxX <= hole.minX || row.minX >= hole.maxX ? [row]
  : [...(row.minX < hole.minX - .3 ? [{ ...row, maxX: hole.minX }] : []), ...(row.maxX > hole.maxX + .3 ? [{ ...row, minX: hole.maxX }] : [])]);
/** Where nobody can walk because it is water: rows of rectangles, with the decks left out of them. */
export function bukitTimahWaterRows(): Rect[] {
  let rows: Rect[] = [...waterRows(BUKIT_TIMAH_QUARRY, 2, BUKIT_TIMAH_CLIP), ...waterRows(BUKIT_TIMAH_CANAL, 1, BUKIT_TIMAH_CLIP)];
  for (const deck of BUKIT_TIMAH_DECKS) rows = cut(rows, deckRect(deck));
  return rows;
}
/** An outline as bands of `step` metres from north to south, each `[x, z, width, depth]`: how the map draws it. */
export function bukitTimahBands(outline: readonly PlanPoint[], step: number): [number, number, number, number][] {
  return waterRows(outline, step, BUKIT_TIMAH_CLIP).map(row => [row.minX, row.minZ, r1(row.maxX - row.minX), step]);
}

/** The land: the whole district, with the waters holes in it. */
export const BUKIT_TIMAH_LAND: readonly PlanPoint[] = [[-320, -280], [320, -280], [320, 280], [-320, 280]];

// The hill. Its foot is this outline: the Rail Corridor's side on the south-west, the houses of Jalan Kampong Chantek
// on the south, the bungalows' grounds on the east and the district's edge on the north. Inside it the ground rises
// (bukit-timah-ground.ts) and the forest stands; the quarry is cut into its western foot.
export const BUKIT_TIMAH_HILL_FOOT: readonly PlanPoint[] = [[-134, -207], [-121, -166], [-98, -126], [-22, -122], [-16, -78], [-24, -50], [-6, -30], [30, -34], [80, -30], [124, -36], [140, -50], [150, -72], [152, -120], [150, -207]];
/** The summit: its place, its height over the town and the level clearing on it. */
export const BUKIT_TIMAH_SUMMIT = { x: 60, z: -120, height: 34, clearing: 10 };
/** Level stopping places on the hill: a rain shelter stands on each. Each is levelled at the height the slope has there. */
export const BUKIT_TIMAH_HILL_PADS: readonly { id: string; name: string; x: number; z: number; r: number; shelter: boolean }[] = [
  { id: 'west-shelter', name: 'Summit Road shelter', x: 9, z: -127, r: 5, shelter: true },
  { id: 'east-shelter', name: 'Cave Path shelter', x: 109, z: -113, r: 5, shelter: true },
  // Two clearings where a path crosses a shoulder of the hill, half way round it from each other: open ground with
  // a bench and a board at its edge.
  { id: 'south-clearing', name: 'South View clearing', x: 60, z: -70, r: 7.5, shelter: false },
  { id: 'north-clearing', name: 'Jungle Fall clearing', x: 64, z: -156, r: 7.5, shelter: false },
];
/** The forest: the hill, the reserve's ground between the corridor and its foot, and the wooded grounds east of it. */
export const BUKIT_TIMAH_FOREST: readonly PlanPoint[] = [[-142, -212], [-128, -168], [-104, -126], [-96, -118], [-72, -120], [-22, -122], [-16, -78], [-24, -50], [-6, -30], [30, -34], [80, -30], [124, -36], [140, -50], [152, -62], [196, -62], [240, -70], [257, -70], [257, -212]];
export const insideBukitTimahForest = (x: number, z: number) => insideOutline(BUKIT_TIMAH_FOREST, x, z);

// The raised line. The railway crossed Bukit Timah Road on a steel truss with the road passing under it: the corridor
// climbs a bank to the bridge from the north-west, and south of the canal the old station stands on the same level.
/** The level the railway kept over the road. */
export const BUKIT_TIMAH_RAIL_LEVEL = 6;
/** The truss bridge: a straight deck over the road and the canal between two stone abutments. */
export const BUKIT_TIMAH_TRUSS = { x: 110, northZ: 89.4, southZ: 124.2, width: 7 };
/** The station's yard: the top of this outline's bank is level with the truss. */
export const BUKIT_TIMAH_STATION_YARD: readonly PlanPoint[] = [[92, 127], [112, 124.2], [150, 128.4], [172, 132.4], [178, 162], [172, 204], [100, 206], [90, 170]];
/** The slope of the banks, as rise over run. */
export const BUKIT_TIMAH_BANK_SLOPE = .6;

// Roads. Upper Bukit Timah Road comes down from the north-west to the Beauty World junction, where Bukit Timah Road
// goes on east, Jalan Jurong Kechil west and Jalan Anak Bukit south.
export const BUKIT_TIMAH_STREETS: readonly PlanStreet[] = [
  { id: 'upper-bukit-timah-road', name: 'Upper Bukit Timah Road', kind: 'road', width: 14, path: [[-196, -250], [-188, -196], [-168, -140], [-140, -90], [-108, -44], [-74, -4], [-40, 34], [-14, 62], [0, 84]] },
  { id: 'bukit-timah-road', name: 'Bukit Timah Road', kind: 'road', width: 14, path: [[0, 84], [34, 98], [74, 104], [112, 100], [156, 104], [200, 112], [285, 118]] },
  { id: 'jalan-jurong-kechil', name: 'Jalan Jurong Kechil', kind: 'road', width: 8, path: [[0, 84], [-36, 92], [-80, 84], [-124, 92], [-170, 84], [-216, 90], [-285, 88]] },
  { id: 'jalan-anak-bukit', name: 'Jalan Anak Bukit', kind: 'road', width: 10, path: [[0, 84], [6, 120], [-3, 158], [-14.5, 180], [-20, 194], [-20, 200], [-20, 203], [-20, 207], [-20, 214], [-20, 240]] },
  { id: 'hindhede-drive', name: 'Hindhede Drive', kind: 'road', width: 7, path: [[-108, -44], [-86, -58], [-66, -74], [-58, -84], [-56, -92]] },
  { id: 'rifle-range-road', name: 'Rifle Range Road', kind: 'road', width: 10, path: [[156, 104], [150, 60], [150, 14], [164, -26], [188, -49], [210, -56], [230, -50], [242, -44.7], [249, -44], [255, -44], [262, -44], [285, -44]] },
  { id: 'cheong-chin-nam-road', name: 'Cheong Chin Nam Road', kind: 'road', width: 7, path: [[-74, -4], [-100, 8], [-150, 22]] },
  { id: 'toh-yi-drive', name: 'Toh Yi Drive', kind: 'road', width: 7, path: [[-124, 92], [-136, 56], [-150, 22], [-172, -14], [-190, -56], [-192, -100], [-168, -140]] },
  { id: 'chun-tin-road', name: 'Chun Tin Road', kind: 'road', width: 6, path: [[-80, 84], [-90, 118], [-104, 150], [-124, 180], [-130, 250]] },
  { id: 'yuk-tong-avenue', name: 'Yuk Tong Avenue', kind: 'road', width: 6, path: [[-170, 84], [-176, 120], [-166, 156], [-124, 180]] },
  { id: 'jalan-kampong-chantek', name: 'Jalan Kampong Chantek', kind: 'road', width: 6, path: [[150, 14], [118, 8], [86, 14], [62, 8]] },
  { id: 'sixth-avenue', name: 'Sixth Avenue', kind: 'road', width: 7, path: [[60, 102], [52, 140], [55, 168], [61, 184], [66.4, 194], [68, 200], [68, 203], [68, 207], [68, 214], [68, 250]] },
  // The Rail Corridor: a gravel path on the old line. It is cut where Hindhede Drive crosses it, climbs the bank to
  // the truss and comes down past the station.
  { id: 'rail-corridor-north', name: 'Rail Corridor', kind: 'walk', width: 5, path: [[-150, -250], [-144, -200], [-130, -162], [-103, -113], [-80, -79]] },
  { id: 'rail-corridor', kind: 'walk', width: 5, path: [[-69, -65], [-41, -33], [-7.5, 4.5], [18, 32], [50, 54]] },
  { id: 'rail-corridor-bank', name: 'Rail Corridor', kind: 'walk', width: 5, path: [[50, 54], [84, 64], [104, 74], [110, 89.4]] },
  { id: 'rail-corridor-station', kind: 'walk', width: 5, path: [[110, 124.2], [111, 150], [116, 180], [122, 204], [124, 250]] },
  // The reserve: the road up to the summit, the paths off it and the walk round the quarry.
  { id: 'summit-road', name: 'Summit Road', kind: 'walk', width: 5, path: [[-22, -96], [-8, -96], [8, -104], [18, -122], [22, -140], [36, -148], [50, -140], [56, -130], [60, -120]] },
  { id: 'south-view-path', name: 'South View Path', kind: 'walk', width: 3, path: [[-22, -84], [0, -74], [24, -70], [46, -68], [60, -70], [64, -94], [60, -120]] },
  { id: 'cave-path', name: 'Cave Path', kind: 'walk', width: 3, path: [[60, -120], [82, -118], [104, -104], [120, -82], [130, -58]] },
  { id: 'kampong-trail', name: 'Kampong Trail', kind: 'walk', width: 3, path: [[57, 2], [54, -20], [56, -40], [72, -50], [102, -52], [130, -58], [146, -46], [158, -34]] },
  { id: 'jungle-fall-path', name: 'Jungle Fall Path', kind: 'walk', width: 3, path: [[60, -120], [64, -138], [64, -156], [52, -174], [28, -180], [4, -182], [-22, -184], [-40, -194]] },
  { id: 'quarry-path', kind: 'walk', width: 3, path: [[-40, -194], [-70, -196], [-100, -186], [-112, -158], [-104, -132], [-84, -121], [-62, -116]] },
  // A way round the hill half way up it, between the two shelters and the two clearings, and the steps that go
  // straight up to the summit from the road's first bend.
  { id: 'rock-path', name: 'Rock Path', kind: 'walk', width: 3, path: [[20, -128], [30, -146], [46, -156], [64, -156]] },
  { id: 'catchment-path', name: 'Catchment Path', kind: 'walk', width: 3, path: [[104, -104], [100, -126], [86, -146], [64, -156]] },
  { id: 'tiup-tiup-path', name: 'Tiup Tiup Path', kind: 'walk', width: 3, path: [[10, -106], [24, -90], [42, -76], [60, -70]] },
  { id: 'keruing-path', name: 'Keruing Path', kind: 'walk', width: 3, path: [[112, -94], [98, -78], [80, -70], [60, -70]] },
  { id: 'summit-steps', name: 'Summit steps', kind: 'walk', width: 3, path: [[16, -118], [30, -122], [46, -122], [56, -120]] },
  { id: 'kampong-link', kind: 'walk', width: 3, path: [[72, -50], [70, -60], [62, -66]] },
  // The town's lanes and walks.
  { id: 'beauty-world-lane', name: 'Beauty World lane', kind: 'walk', width: 10, smooth: false, path: [[-102, 39.5], [-102, 80]] },
  { id: 'chantek-link', kind: 'walk', width: 3, path: [[58, 13], [50, 28], [38, 38], [28, 39]] },
  { id: 'swiss-club-lane', kind: 'walk', width: 4, path: [[203, -61], [203, -70], [174, -72]] },
  { id: 'swiss-club-lane-east', kind: 'walk', width: 4, smooth: false, path: [[203, -70], [246, -70]] },
  { id: 'station-drive', kind: 'walk', width: 4, path: [[62, 169], [80, 166], [100, 160], [116, 160]] },
  { id: 'green-station-walk', kind: 'walk', width: 3, path: [[196, 139], [190, 150], [172, 156], [150, 154]] },
  { id: 'bank-steps', kind: 'walk', width: 3, path: [[128, 90], [122, 80], [112, 76]] },
  { id: 'green-walk', kind: 'walk', width: 3, path: [[196, 139], [210, 146], [244, 148]] },
  { id: 'toh-yi-walk', kind: 'walk', width: 3, path: [[-200, -90], [-218, -60], [-212, -20], [-206, 20], [-198, 50]] },
  { id: 'toh-yi-east-walk', kind: 'walk', width: 3, path: [[-184, -76], [-170, -72], [-160, -50], [-140, -24], [-128, -22]] },
  { id: 'condo-drive', kind: 'walk', width: 5, path: [[-200, -174], [-222, -170], [-244, -176]] },
];

/** The roads a map, the lamps and the cars follow. A car cannot stand on the district's edge, so lines stop short of it. */
export const BUKIT_TIMAH_MAP_ROADS = BUKIT_TIMAH_STREETS.filter(street => street.kind === 'road')
  .map(street => ({ points: planPath(street, 3)
    .map(([x, z]) => ({ x: Math.round(Math.max(-247, Math.min(247, x)) * 10) / 10, z: Math.round(Math.max(-202, Math.min(202, z)) * 10) / 10 }))
    .filter((point, i, all) => !i || point.x !== all[i - 1].x || point.z !== all[i - 1].z) }));

// Things that stand along a road are given in the road's own frame: a middle, and a turn in degrees off the x axis
// (clockwise on the map) of the side they present to the road. `slabPoint(thing, u, v)` gives a point `u` along that
// side and `v` out from the middle towards the road.
export interface Turned { x: number; z: number; turn: number }
/** A turned rectangle's corners: `long` along its front and `deep` across, with `out` more on the road's side. */
export const turnedOutline = (t: Turned, long: number, deep: number, out = 0, back = 0): PlanPoint[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => slabPoint(t, a * long / 2, b > 0 ? deep / 2 + out : -deep / 2 - back));
const street = (id: string) => BUKIT_TIMAH_STREETS.find(s => s.id === id)!;
const linePoint = (line: readonly PlanPoint[], d: number): PlanPoint => { let left = d; for (let i = 1; i < line.length; i++) { const l = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); if (left <= l) return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * left / l, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * left / l]; left -= l; } return line[line.length - 1]; };
/** How far along a road's line the point nearest to `x, z` is. */
function arcAt(id: string, x: number, z: number) {
  const line = planPath(street(id), 8); let best = Infinity, arc = 0, run = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; arc = run + l * t; }
    run += l;
  }
  return arc;
}
/** Lots along one side of a road, from `from` to `to` metres along it: each `front` wide with `gap` between, its middle
 * `depth / 2 + set` back from the pavement, and turned to face the road. `side` is 1 for the right of the road's
 * direction of travel and -1 for the left. */
function along(id: string, side: 1 | -1, from: number, to: number, front: number, depth: number, set = 1, gap = 1.5): Turned[] {
  const s = street(id), line = planPath(s, 8), out: Turned[] = [], reach = s.width / 2 + streetPavement(s) + set + depth / 2;
  for (let d = from; d + front <= to + .01; d += front + gap) {
    const [ax, az] = linePoint(line, d), [bx, bz] = linePoint(line, d + front), l = Math.hypot(bx - ax, bz - az) || 1, tx = (bx - ax) / l, tz = (bz - az) / l;
    // The right of travel is (-tz, tx); the lot's own `v` axis points back at the road.
    const nx = -tz * side, nz = tx * side, vx = -nx, vz = -nz;
    out.push({ x: r1((ax + bx) / 2 + nx * reach), z: r1((az + bz) / 2 + nz * reach), turn: Math.round(Math.atan2(-vx, vz) * 180 / Math.PI) });
  }
  return out;
}
/** One lot `long` wide on a road's side, its middle opposite the point of the road nearest to `x, z`. */
const facing = (id: string, side: 1 | -1, x: number, z: number, long: number, deep: number, set = 1): Turned => { const mid = arcAt(id, x, z); return along(id, side, mid - long / 2, mid + long / 2, long, deep, set, 0)[0]; };

// Shophouses. Two storeys over a five-foot way, in rows along Cheong Chin Nam Road (the eating street), along the
// east side of Upper Bukit Timah Road with their backs to the corridor, and The Rail Mall's single storey up the road.
export interface BukitTimahShopRow extends Turned { id: string; name: string; units: number; unit: number; deep: number; floors: 1 | 2 | 3 }
export const BUKIT_TIMAH_FIVE_FOOT = 3.2;
const shopRow = (id: string, name: string, road: string, side: 1 | -1, x: number, z: number, units: number, unit = 7, deep = 15, floors: 1 | 2 | 3 = 2, set = 1): BukitTimahShopRow =>
  ({ ...facing(road, side, x, z, units * unit, deep, set), id, name, units, unit, deep, floors });
export const BUKIT_TIMAH_SHOP_ROWS: readonly BukitTimahShopRow[] = [
  shopRow('chin-nam-north', 'Cheong Chin Nam Road shophouses', 'cheong-chin-nam-road', 1, -117, 12, 6, 7, 15, 2, 1.4),
  shopRow('chin-nam-south', 'Cheong Chin Nam Road shophouses', 'cheong-chin-nam-road', -1, -112, 11, 5, 7, 15, 2, 1.4),
  shopRow('upper-east-north', 'Upper Bukit Timah Road shophouses', 'upper-bukit-timah-road', -1, -57, 15, 5, 7, 15, 3),
  shopRow('upper-east-south', 'Upper Bukit Timah Road shophouses', 'upper-bukit-timah-road', -1, -28, 47, 4),
  shopRow('rail-mall', 'The Rail Mall', 'upper-bukit-timah-road', -1, -154, -115, 6, 7.5, 14, 1),
];

// Beauty World, west of the junction.
/** Beauty World Centre: shops round an arcade that crosses it, four floors of them, and the food centre on its roof. */
export const BUKIT_TIMAH_BEAUTY_WORLD = rect(-97, 38, -57, 76);
export const BUKIT_TIMAH_BEAUTY_WORLD_ARCADE = { z: 57, half: 4.5 };
/** Bukit Timah Shopping Centre: a slab of flats over a podium of shops, across the lane from Beauty World Centre. */
export const BUKIT_TIMAH_SHOPPING_CENTRE = rect(-121, 42, -107, 76);
/** The way through the shopping centre's podium from Toh Yi Drive to the lane, in line with Beauty World Centre's arcade. */
export const BUKIT_TIMAH_SHOPPING_PASSAGE = { z: 57, half: 4 };
/** Beauty World station's two entrances: one on the forecourt west of the road, one east of it by the fire station. */
export const BUKIT_TIMAH_STATION_ENTRANCES: readonly Rect[] = [rect(-45, 66, -33, 75), rect(8, 50, 20, 59)];
/** The forecourt between Beauty World Centre and Upper Bukit Timah Road. */
export const BUKIT_TIMAH_FORECOURT: readonly PlanPoint[] = [[-57, 34], [-52, 34], [-20, 70], [-16, 79], [-57, 79]];
/** Bukit Timah Market and Food Centre, on the corner of Jalan Jurong Kechil and Jalan Anak Bukit: one roof on columns. */
export const BUKIT_TIMAH_FOOD_CENTRE = rect(-58, 102, -16, 130);
/** Bukit Timah Plaza on Jalan Anak Bukit: a podium of shops with a tower of flats on it. */
export const BUKIT_TIMAH_PLAZA = rect(-72, 144, -30, 184);
/** The old fire station on Upper Bukit Timah Road: three red doors and a hose tower. */
export const BUKIT_TIMAH_FIRE_STATION: Turned & { long: number; deep: number } = { ...facing('upper-bukit-timah-road', -1, -89, -21, 30, 16, 5), long: 30, deep: 16 };
export const BUKIT_TIMAH_COMMUNITY_CLUB = rect(-196, 46, -150, 72);

// The reserve's foot.
/** The visitor centre at the end of Hindhede Drive, with its court. */
export const BUKIT_TIMAH_VISITOR_CENTRE = rect(-48, -118, -28, -102);
export const BUKIT_TIMAH_VISITOR_COURT = rect(-72, -119, -22, -80);
/** Hindhede Nature Park's lawn, south of the quarry. */
export const BUKIT_TIMAH_NATURE_PARK = rect(-96, -127, -50, -119);

// The old railway station, on the yard's level.
export const BUKIT_TIMAH_RAILWAY_STATION = rect(120, 140, 136, 176);
/** The station master's quarters, now a cafe, south of the station. */
export const BUKIT_TIMAH_QUARTERS = rect(142, 178, 160, 192);
/** The retained track and its platform: the track's middle is the corridor's line. */
export const BUKIT_TIMAH_PLATFORM = rect(114, 138, 120, 178);

/** King Albert Park green, east of the station, which carries the practice range, shooting south. */
export const BUKIT_TIMAH_FIELD = rect(184, 144, 250, 206);
export const BUKIT_TIMAH_RANGE = { x: 217, z: 190 };

/** Paved ground. The district is grass from edge to edge under all of it (LEVEL-DESIGN principle 28). */
export const BUKIT_TIMAH_AREAS: readonly PlanArea[] = [
  { id: 'beauty-world-forecourt', kind: 'plaza', name: 'Beauty World forecourt', smooth: false, outline: BUKIT_TIMAH_FORECOURT },
  { id: 'beauty-world-floor', kind: 'plaza', name: 'Beauty World Centre', smooth: false, outline: box(-98, 36, -57, 79) },
  { id: 'shopping-centre-floor', kind: 'plaza', name: 'Bukit Timah Shopping Centre', smooth: false, outline: box(-123, 40, -107, 78) },
  { id: 'food-centre-floor', kind: 'plaza', name: 'Bukit Timah Food Centre', smooth: false, outline: box(-64, 100, -9, 136) },
  { id: 'plaza-forecourt', kind: 'plaza', name: 'Bukit Timah Plaza', smooth: false, outline: box(-74, 138, -24, 188) },
  { id: 'east-entrance-court', kind: 'plaza', name: 'Beauty World station', smooth: false, outline: [[2, 44], [24, 44], [30, 62], [12, 70], [2, 60]] },
  { id: 'visitor-court', kind: 'plaza', name: 'Bukit Timah Nature Reserve', smooth: false, outline: box(-49, -119, -22, -80) },
  { id: 'visitor-car-park', kind: 'pavement', name: 'Visitor car park', smooth: false, outline: box(-74, -118, -50, -96) },
  { id: 'club-court', kind: 'plaza', name: 'Bukit Timah Community Club', smooth: false, outline: box(-199, 42, -147, 75) },
];

/** A block of flats: its middle, its long side, its depth, its turn and how many metres of flat stand over the void deck. */
export interface BukitTimahSlab { id: string; x: number; z: number; long: number; deep: number; turn: number; height: number; number: number }
const slabs: readonly (readonly [string, number, number, number, number, number, number])[] = [
  // Toh Yi, between Toh Yi Drive and Upper Bukit Timah Road.
  ['ty-2', -150, -48, 44, 13, 56, 42],
  // Toh Yi, west of the drive.
  ['ty-4', -224, -92, 44, 13, 84, 39], ['ty-5', -228, -30, 46, 13, 96, 42], ['ty-6', -224, 30, 44, 13, 86, 36],
];
export const BUKIT_TIMAH_SLABS: readonly BukitTimahSlab[] = slabs.map(([id, x, z, long, deep, turn, height], i) => ({ id, x, z, long, deep, turn, height, number: 15 + i * 2 }));
/** The void deck's height, and where things stand at the foot of every slab, along its length from the middle. */
export const BUKIT_TIMAH_SLAB_FOOT = { deck: 3.4, shopFrom: 8, lobby: [-1.5, 3.5] as const };
/** The courts between the flats: a playground on rubber, a fitness corner and hedges on two sides. */
export const BUKIT_TIMAH_COURTS: readonly PlanPoint[] = [[-177.5, -92]];

/** A condominium's tower: a point block, its middle, its side and its height. */
export interface BukitTimahTower extends Turned { id: string; side: number; height: number }
/** A condominium: its grounds inside a wall, its towers, its pool and the gate with its guardhouse on the road. */
export interface BukitTimahCondo { id: string; name: string; grounds: Rect; towers: readonly BukitTimahTower[]; pool: Rect; gate: { x: number; z: number; axis: 'x' | 'z'; out: 1 | -1 } }
export const BUKIT_TIMAH_CONDOS: readonly BukitTimahCondo[] = [
  // East of Rifle Range Road, on the slope's foot.
  { id: 'rifle-range', name: 'Rifle Range Road condominium', grounds: rect(164, -6, 250, 92), pool: rect(196, 34, 222, 46),
    towers: [{ id: 'rr-1', x: 188, z: 12, turn: 0, side: 20, height: 48 }, { id: 'rr-2', x: 230, z: 20, turn: 20, side: 20, height: 54 }, { id: 'rr-3', x: 200, z: 70, turn: -15, side: 20, height: 45 }, { id: 'rr-4', x: 236, z: 68, turn: 0, side: 18, height: 42 }],
    gate: { x: 164, z: 44, axis: 'z', out: -1 } },
  // Up the road in the north-west, beyond Toh Yi.
  // Between the corridor and Jalan Kampong Chantek's end, under the hill.
  { id: 'chantek', name: 'Chantek Hill condominium', grounds: rect(8, -27, 51, 22), pool: rect(36, -21, 45, -6),
    towers: [{ id: 'ch-1', x: 24, z: -12, turn: 0, side: 18, height: 39 }, { id: 'ch-2', x: 24, z: 12, turn: 0, side: 14, height: 30 }],
    gate: { x: 51, z: 8, axis: 'z', out: 1 } },
  { id: 'hillview', name: 'Hillview condominium', grounds: rect(-250, -206, -212, -136), pool: rect(-246.5, -171, -241, -158),
    towers: [{ id: 'hv-1', x: -231, z: -190, turn: 0, side: 20, height: 51 }, { id: 'hv-2', x: -232, z: -146, turn: 0, side: 16, height: 42 }],
    gate: { x: -212, z: -170, axis: 'z', out: 1 } },
];
/** The condominium on the strip between Upper Bukit Timah Road and the corridor, by Hindhede Drive: one long low block. */
export const BUKIT_TIMAH_HINDHEDE_BLOCK: Turned & { long: number; deep: number; height: number } = { ...facing('upper-bukit-timah-road', -1, -124, -67, 40, 15, 4), long: 40, deep: 15, height: 21 };

/** A landed house: its middle and the turn of its front. Its frontage is 11 m and it is 13 m deep, with a garden of
 * 5 m between it and the road's pavement. */
export interface BukitTimahHouse extends Turned { street: string }
export const BUKIT_TIMAH_HOUSE = { front: 11, deep: 13, garden: 5 };
/** A house's lot, garden and all, as its corners. */
export const houseLot = (h: Turned): PlanPoint[] => turnedOutline(h, BUKIT_TIMAH_HOUSE.front, BUKIT_TIMAH_HOUSE.deep, BUKIT_TIMAH_HOUSE.garden);
const roadLines = BUKIT_TIMAH_STREETS.filter(s => s.kind === 'road').map(s => ({ id: s.id, half: s.width / 2 + streetPavement(s), line: planPath(s, 6) }));
const edgePoints = (o: readonly PlanPoint[]) => o.flatMap((a, i) => { const b = o[(i + 1) % o.length]; return Array.from({ length: 8 }, (_, k) => [a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8] as const); });
const overlap = (a: readonly PlanPoint[], b: readonly PlanPoint[]) => edgePoints(a).some(p => insideOutline(b, p[0], p[1])) || edgePoints(b).some(p => insideOutline(a, p[0], p[1]));
/** The houses along one side of a road between the points of it nearest to two given points. A house is left out
 * where its lot would stand on another road, on another house's lot, on anything in `keepOut`, or past the edge. */
function houses(taken: PlanPoint[][], id: string, side: 1 | -1, a: PlanPoint, b: PlanPoint): BukitTimahHouse[] {
  const H = BUKIT_TIMAH_HOUSE, from = Math.min(arcAt(id, a[0], a[1]), arcAt(id, b[0], b[1])), to = Math.max(arcAt(id, a[0], a[1]), arcAt(id, b[0], b[1])), out: BukitTimahHouse[] = [];
  for (let d = from; d + H.front <= to + .01;) {
    const h = along(id, side, d, d + H.front, H.front, H.deep, H.garden + .8, 0)[0], lot = houseLot(h), points = edgePoints(lot);
    const fits = !points.some(([x, z]) => Math.abs(x) > 249 || Math.abs(z) > 204 || insideBukitTimahWater(x, z))
      && !roadLines.some(r => points.some(([x, z]) => lineDistance(r.line, x, z) < r.half + .2)) && !taken.some(other => overlap(lot, other));
    if (fits) { taken.push(lot); out.push({ ...h, street: id }); d += H.front + 1; } else d += 1.5;
  }
  return out;
}
const rectPoints = (r: Rect): PlanPoint[] => box(r.minX, r.minZ, r.maxX, r.maxZ);
/** What a house's lot keeps off: the paved squares, the hill, the station's yard, the green and the condominiums. */
const KEEP_OUT: PlanPoint[][] = [...BUKIT_TIMAH_AREAS.map(a => [...a.outline]), box(60, 162, 92, 174), [...BUKIT_TIMAH_HILL_FOOT], [...BUKIT_TIMAH_STATION_YARD], rectPoints(BUKIT_TIMAH_FIELD),
  ...BUKIT_TIMAH_CONDOS.map(c => rectPoints(c.grounds)), rectPoints({ minX: BUKIT_TIMAH_PLAZA.minX - 4, maxX: BUKIT_TIMAH_PLAZA.maxX + 4, minZ: BUKIT_TIMAH_PLAZA.minZ - 4, maxZ: BUKIT_TIMAH_PLAZA.maxZ + 4 })];
export const BUKIT_TIMAH_HOUSES: readonly BukitTimahHouse[] = (taken => [
  // Jalan Kampong Chantek, at the hill's foot: a row each side.
  ...houses(taken, 'jalan-kampong-chantek', 1, [140, 12], [64, 8]), ...houses(taken, 'jalan-kampong-chantek', -1, [140, 12], [64, 8]),
  // Chun Tin Road and Yuk Tong Avenue, south of Jalan Jurong Kechil.
  ...houses(taken, 'chun-tin-road', 1, [-84, 100], [-130, 204]), ...houses(taken, 'chun-tin-road', -1, [-84, 100], [-130, 204]),
  ...houses(taken, 'yuk-tong-avenue', 1, [-174, 100], [-134, 176]), ...houses(taken, 'yuk-tong-avenue', -1, [-174, 100], [-134, 176]),
  // Sixth Avenue, south of Bukit Timah Road.
  ...houses(taken, 'sixth-avenue', 1, [58, 116], [60, 181]), ...houses(taken, 'sixth-avenue', -1, [58, 116], [60, 181]),
  // Jalan Jurong Kechil's north side, west of Toh Yi Drive, and Toh Yi Drive's own west side.
  ...houses(taken, 'jalan-jurong-kechil', 1, [-204, 88], [-250, 88]),
])(KEEP_OUT.map(o => [...o]));

/** A black-and-white bungalow on its piers: its middle, with its verandah to the south. */
export const BUKIT_TIMAH_BUNGALOWS: readonly PlanPoint[] = [[174, -92], [206, -96], [236, -92]];
export const BUKIT_TIMAH_BUNGALOW = { long: 26, deep: 20, verandah: 9 };

const outlineRect = (points: readonly PlanPoint[]): Rect => rect(Math.min(...points.map(p => p[0])), Math.min(...points.map(p => p[1])), Math.max(...points.map(p => p[0])), Math.max(...points.map(p => p[1])));
const rectOutline = (r: Rect): PlanPoint[] => box(r.minX, r.minZ, r.maxX, r.maxZ);
/** Every building's footprint with its height, for the plan and the checks. */
export const BUKIT_TIMAH_BLOCKS: readonly { id: string; name: string; outline: readonly PlanPoint[]; lot: Rect; height: number }[] = ([
  ...BUKIT_TIMAH_SHOP_ROWS.map(r => ({ id: `shops-${r.id}`, name: r.name, outline: turnedOutline(r, r.units * r.unit, r.deep), height: r.floors * 3.6 + 1.6 })),
  { id: 'beauty-world', name: 'Beauty World Centre', outline: rectOutline(BUKIT_TIMAH_BEAUTY_WORLD), height: 22 },
  { id: 'shopping-centre', name: 'Bukit Timah Shopping Centre', outline: rectOutline(BUKIT_TIMAH_SHOPPING_CENTRE), height: 44 },
  ...BUKIT_TIMAH_STATION_ENTRANCES.map((r, i) => ({ id: `station-${i ? 'east' : 'west'}`, name: 'Beauty World station', outline: rectOutline(r), height: 5 })),
  { id: 'food-centre', name: 'Bukit Timah Food Centre', outline: rectOutline(BUKIT_TIMAH_FOOD_CENTRE), height: 8 },
  { id: 'plaza', name: 'Bukit Timah Plaza', outline: rectOutline(BUKIT_TIMAH_PLAZA), height: 40 },
  { id: 'fire-station', name: 'Old Bukit Timah fire station', outline: turnedOutline(BUKIT_TIMAH_FIRE_STATION, BUKIT_TIMAH_FIRE_STATION.long, BUKIT_TIMAH_FIRE_STATION.deep), height: 9 },
  { id: 'club', name: 'Bukit Timah Community Club', outline: rectOutline(BUKIT_TIMAH_COMMUNITY_CLUB), height: 12 },
  { id: 'visitor-centre', name: 'Reserve visitor centre', outline: rectOutline(BUKIT_TIMAH_VISITOR_CENTRE), height: 6 },
  { id: 'railway-station', name: 'Bukit Timah Railway Station', outline: rectOutline(BUKIT_TIMAH_RAILWAY_STATION), height: 8 },
  { id: 'quarters', name: 'Station master\'s quarters', outline: rectOutline(BUKIT_TIMAH_QUARTERS), height: 7 },
  { id: 'hindhede-block', name: 'Hindhede condominium', outline: turnedOutline(BUKIT_TIMAH_HINDHEDE_BLOCK, BUKIT_TIMAH_HINDHEDE_BLOCK.long, BUKIT_TIMAH_HINDHEDE_BLOCK.deep), height: BUKIT_TIMAH_HINDHEDE_BLOCK.height },
  ...BUKIT_TIMAH_CONDOS.flatMap(c => c.towers.map(t => ({ id: t.id, name: c.name, outline: turnedOutline(t, t.side, t.side), height: t.height }))),
  ...BUKIT_TIMAH_BUNGALOWS.map(([x, z], i) => ({ id: `bungalow-${i + 1}`, name: 'Black-and-white bungalow', outline: box(x - 13, z - 10, x + 13, z + 10), height: 13 })),
] as const).map(b => ({ ...b, outline: rounded(b.outline), lot: outlineRect(b.outline) }));

/**
 * How each road's edges are finished (kerbed-streets), within the plan's three metres of pavement. Bukit Timah Road,
 * under the rail truss, and Upper Bukit Timah Road are four-lane roads with grey kerbs, a grass verge and a concrete
 * path, as the road under the truss had before the rebuild. Cheong Chin Nam Road, in front of its shophouses, and
 * Jalan Jurong Kechil past the market have kerbs painted black and white and no verge. Jalan Anak Bukit has a clipped
 * hedge in its verge. Hindhede Drive, along the reserve, has grey kerbs and no verge. Rifle Range Road, the way out to Toa Payoh,
 * is finished as Jalan Toa Payoh is, which it runs into at the border (passages.ts). The
 * estates' roads past the landed houses have grey kerbs, a grass verge and a concrete path.
 */
const FINISH: Record<string, HeartlandFinish> = {
  'upper-bukit-timah-road': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete', centre: false },
  'bukit-timah-road': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete', centre: false },
  'jalan-jurong-kechil': { kerb: 'painted', verge: 'none', footway: 'concrete' },
  'jalan-anak-bukit': { kerb: 'plain', verge: 'hedge', vergeWidth: 1.2, footway: 'concrete', outs: [roadOut('bukit-timah-to-queenstown')] },
  'hindhede-drive': { kerb: 'plain', verge: 'none', footway: 'concrete' },
  'rifle-range-road': { kerb: 'plain', verge: 'hedge', vergeWidth: 1.2, footway: 'concrete', outs: [roadOut('bukit-timah-to-toa-payoh')] },
  'cheong-chin-nam-road': { kerb: 'painted', verge: 'none', footway: 'concrete' },
  'toh-yi-drive': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'chun-tin-road': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'yuk-tong-avenue': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'jalan-kampong-chantek': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'sixth-avenue': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete', outs: [roadOut('bukit-timah-to-botanic-gardens')] },
};
/** The roads at street level: carriageways a kerb below the pavements, and the zebras where the corridor, the lanes,
 * the station's entrances, the market, the trails and the estates' walks meet a road. */
export const BUKIT_TIMAH_KERBED: KerbedStreets = heartlandStreets(BUKIT_TIMAH_STREETS, FINISH, [
  ['hindhede-drive', -75, -67],
  ['upper-bukit-timah-road', -27, 48], ['upper-bukit-timah-road', -90, -24], ['upper-bukit-timah-road', -152, -112], ['upper-bukit-timah-road', -192, -180],
  ['bukit-timah-road', 126, 101], ['bukit-timah-road', 196, 111], ['bukit-timah-road', 38, 99],
  ['jalan-jurong-kechil', -40, 92], ['jalan-jurong-kechil', -101, 87], ['jalan-jurong-kechil', -196, 88],
  ['jalan-anak-bukit', 4, 132], ['jalan-anak-bukit', -10, 172],
  ['rifle-range-road', 150, 40], ['rifle-range-road', 204, -52],
  ['cheong-chin-nam-road', -113, 10], ['toh-yi-drive', -182, -34], ['toh-yi-drive', -142, 42],
  ['chun-tin-road', -96, 134], ['yuk-tong-avenue', -176, 114], ['jalan-kampong-chantek', 72, 12], ['sixth-avenue', 55, 169],
]);
/** The land the streets are cut out of: the waters are left out of it. */
export const BUKIT_TIMAH_STREET_LAND: readonly PlanPoint[] = withoutWater(BUKIT_TIMAH_LAND, [BUKIT_TIMAH_QUARRY, BUKIT_TIMAH_CANAL]);
