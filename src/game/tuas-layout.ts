/** Tuas' shore, streets, open ground and landmark lots as built, from the `industrial-shore` plan
 * (src/plans/tuas-shore.ts, built on the owner's advance approval of 2026-12-16). The scene lays these out
 * and the map draws them; the plan file is the proposal and is not read by the game, so a later change to the drawing
 * does not move a built street. Where the build departs from the drawing is listed in docs/TUAS.md, "The plan, as
 * built". North is -z: the strait and the Second Link are along the west, and the port and the shipyard along the south. */
import { planPath, type PlanArea, type PlanPoint, type PlanStreet } from './level-plan';
import type { KerbedStreets } from './kerbed-streets';
import { heartlandStreets, type HeartlandFinish } from './heartland-streets';
import { roadOut } from './roads-out';
import { waterRows } from './yishun-layout';

export interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }
export const rect = (minX: number, minZ: number, maxX: number, maxZ: number): Rect => ({ minX, maxX, minZ, maxZ });
export const rectOutline = (r: Rect): PlanPoint[] => [[r.minX, r.minZ], [r.maxX, r.minZ], [r.maxX, r.maxZ], [r.minX, r.maxZ]];
const r1 = (n: number) => Math.round(n * 10) / 10;
const rounded = (points: readonly PlanPoint[]): PlanPoint[] => points.map(([x, z]) => [r1(x), r1(z)] as const);
/** A straight run from one point to another in steps of about twelve metres, without its last point. */
const straight = (a: PlanPoint, b: PlanPoint): PlanPoint[] => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12)); return Array.from({ length: n }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n] as const); };

// The sea. From the north-west round to the south-east: the checkpoint's landing, the marina's basin behind its
// breakwater, the seawall round the reclaimed corner, the port's straight quay, the basin between the port and the
// shipyard, and the shipyard's quay. The land wraps round both ends, so the water meets only the west and south edges.
const WEST: readonly PlanPoint[] = [[-316, -197], [-280, -197], [-256, -195], [-243, -186], [-239, -172], [-239, -146], [-234, -130], [-220, -122], [-211, -110], [-208, -88], [-209, -68], [-215, -57], [-227, -56], [-241, -65], [-254, -80], [-260, -84], [-264, -79], [-260, -69], [-248, -52], [-238, -38], [-235, -20], [-236, 10], [-237, 48], [-239, 84], [-235, 114], [-223, 140], [-203, 160], [-182, 173], [-164, 180]];
/** The two quays' lines. */
export const TUAS_QUAY = { z: 180, from: -164, to: 50 };
export const TUAS_YARD_QUAY = { z: 196, from: 78, to: 250 };
const EAST: readonly PlanPoint[] = [[250, 196], [261, 203], [269, 220], [273, 243.7]];
export const TUAS_SHORE: readonly PlanPoint[] = rounded([
  ...planPath({ path: WEST }, 4).slice(0, -1), ...straight([TUAS_QUAY.from, 180], [50, 180]), ...straight([50, 180], [50, 112]), ...straight([50, 112], [78, 112]), ...straight([78, 112], [78, 196]), ...straight([78, 196], [250, 196]), ...planPath({ path: EAST }, 4),
]);
/** The sea as one closed outline along the top of its banks: the shore, and the open water west and south of the
 * district out past the horizon, between the lines the edge scenery's ground follows at the two corners. */
export const TUAS_SEA: readonly PlanPoint[] = [...TUAS_SHORE, [296, 243.7], [1380, 1106.8], [-1400, 1106.8], [-1400, -1106.8], [-316, -243.7]];
/** The banks: how far the bank runs out from its top to the water's edge, where the water stands below the town and
 * how deep the bed lies. Nobody goes down the bank: a sea wall, a quay's edge or rocks line its top. The surface is
 * within 0.6 m of the town's level, which is what water-beds takes for open water over a basin the district carved. */
export const TUAS_BANK = { run: 3, surface: -.55, bed: -2 };

export const insideOutline = (outline: readonly PlanPoint[], x: number, z: number) => {
  let hit = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const a = outline[i], b = outline[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit; }
  return hit;
};
export const insideTuasWater = (x: number, z: number) => insideOutline(TUAS_SEA, x, z);
export const lineDistance = (line: readonly PlanPoint[], x: number, z: number) => {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
};
/** How far a point is from the nearest bank's top. */
export const shoreDistance = (x: number, z: number) => lineDistance(TUAS_SHORE, x, z);
const ringArea = (ring: readonly PlanPoint[]) => ring.reduce((sum, [x, z], i) => { const [nx, nz] = ring[(i + 1) % ring.length]; return sum + x * nz - nx * z; }, 0);
/** A closed outline set off by `d` metres: positive is outwards. */
export function offsetRing(ring: readonly PlanPoint[], d: number): PlanPoint[] {
  const turn = Math.sign(ringArea(ring)) || 1, n = ring.length;
  return ring.map(([x, z], i) => {
    const [ax, az] = ring[(i - 1 + n) % n], [bx, bz] = ring[(i + 1) % n], length = Math.hypot(bx - ax, bz - az) || 1;
    return [r1(x + (bz - az) / length * d * turn), r1(z - (bx - ax) / length * d * turn)] as const;
  });
}
/** An open line set off to its left as it runs (positive) or its right. */
export function offsetLine(line: readonly PlanPoint[], d: number): PlanPoint[] {
  return line.map(([x, z], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [r1(x + (b[1] - a[1]) / l * d), r1(z - (b[0] - a[0]) / l * d)] as const; });
}

/** The ways out over the water: level decks, cut out of the water's collision exactly. A deck along x has its edges
 * on even metres, where the collision's rows meet. */
export interface TuasDeck { id: string; name: string; axis: 'x' | 'z'; at: number; from: number; to: number; width: number; kind: 'bridge' | 'pontoon' }
export const TUAS_DECKS: readonly TuasDeck[] = [
  // The Second Link's first spans, as far as the district goes. The bridge itself carries on over the strait.
  { id: 'second-link', name: 'Second Link', axis: 'x', at: -160, from: -282, to: -236, width: 20, kind: 'bridge' },
  // The marina: a long pontoon out from the quay, and a cross arm along the berths.
  { id: 'marina-pontoon', name: 'Marina pontoon', axis: 'x', at: -94, from: -240, to: -206, width: 4, kind: 'pontoon' },
  { id: 'marina-arm', name: 'Marina pontoon', axis: 'z', at: -230, from: -112, to: -74, width: 4, kind: 'pontoon' },
];
export const deckRect = (b: TuasDeck): Rect => b.axis === 'z' ? rect(b.at - b.width / 2, b.from, b.at + b.width / 2, b.to) : rect(b.from, b.at - b.width / 2, b.to, b.at + b.width / 2);
export const TUAS_CLIP = { minX: -282, maxX: 262, minZ: -218, maxZ: 218 };
const cut = (rows: Rect[], hole: Rect) => rows.flatMap(row => row.maxZ <= hole.minZ || row.minZ >= hole.maxZ || row.maxX <= hole.minX || row.minX >= hole.maxX ? [row]
  : [...(row.minX < hole.minX - .3 ? [{ ...row, maxX: hole.minX }] : []), ...(row.maxX > hole.maxX + .3 ? [{ ...row, minX: hole.maxX }] : [])]);
/** Where nobody can walk because it is water: rows of rectangles, with the bridge and the pontoons left out of them. */
export function tuasWaterRows(): Rect[] {
  let sea: Rect[] = waterRows(TUAS_SEA, 2, TUAS_CLIP);
  for (const deck of TUAS_DECKS) sea = cut(sea, deckRect(deck));
  return sea;
}
/** The sea as bands of `step` metres from north to south, each `[x, z, width, depth]`: how the map draws it. */
export function tuasWaterBands(step: number): [number, number, number, number][] {
  return waterRows(TUAS_SEA, step, TUAS_CLIP).map(row => [row.minX, row.minZ, r1(row.maxX - row.minX), step]);
}
/** The land: the whole district, with the sea left out of its west and south sides. */
export const TUAS_LAND: readonly PlanPoint[] = [[330, 275], [330, -275], [-316, -275], ...TUAS_SHORE, [273, 275]];

export const TUAS_STREETS: readonly PlanStreet[] = [
  // The expressway along the north, into the checkpoint and on over the strait.
  { id: 'expressway', name: 'Ayer Rajah Expressway', kind: 'road', width: 14, path: [[320, -178], [250, -181], [190, -187], [120, -190], [50, -188], [-20, -181], [-80, -172], [-130, -164], [-164, -160]] },
  { id: 'tuas-west-road', name: 'Tuas West Road', kind: 'road', width: 10, path: [[-20, -181], [-24, -150], [-25, -110], [-24, -74], [-17, -42], [0, -14], [27, 8], [62, 20]] },
  { id: 'pioneer-road', name: 'Pioneer Road', kind: 'road', width: 10, path: [[62, 20], [100, 24], [150, 23], [200, 26], [226, 26], [242, 19.7], [250, 18], [257, 18], [264, 18], [274, 18], [292, 18], [320, 18]] },
  { id: 'tuas-avenue-12', name: 'Tuas Avenue 12', kind: 'road', width: 10, path: [[116, 24], [113, -10], [117, -50], [115, -96], [119, -140], [120, -190]] },
  { id: 'tuas-crescent', name: 'Tuas Crescent', kind: 'road', width: 8, path: [[-25, -102], [14, -104], [58, -100], [115, -99], [166, -101], [202, -88], [218, -58], [221, -20], [216, 26]] },
  { id: 'tuas-south-boulevard', name: 'Tuas South Boulevard', kind: 'road', width: 8, path: [[-140, -163], [-152, -138], [-170, -112], [-182, -82], [-188, -48], [-200, -14], [-211, 18], [-211, 50], [-194, 72], [-160, 80], [-110, 78], [-50, 81], [4, 77], [40, 64], [66, 42], [72, 21]] },
  { id: 'tuas-view-crescent', name: 'Tuas View Crescent', kind: 'road', width: 8, path: [[-21, -56], [-56, -48], [-100, -52], [-144, -44], [-189, -46]] },
  // The seawall's walk, from the marina past the boulevard's stretch and round the reclaimed corner to the port's fence.
  { id: 'seawall-walk', name: 'Seawall walk', kind: 'walk', width: 4, path: [[-222, -46], [-228, -30], [-229, -4], [-230, 30], [-231, 70], [-230, 100], [-222, 126], [-206, 146], [-186, 160], [-170, 166]] },
  { id: 'marina-walk', name: 'Marina walk', kind: 'walk', width: 4, path: [[-200, -112], [-202, -92], [-202, -70], [-208, -52], [-222, -46]] },
  { id: 'breakwater-walk', name: 'Breakwater', kind: 'walk', width: 3, path: [[-222, -46], [-238, -53], [-250, -66], [-257, -76]] },
  { id: 'point-walk', kind: 'walk', width: 3, path: [[-204, 78], [-212, 96], [-214, 114], [-222, 126]] },
  { id: 'dormitory-walk', name: 'Dormitory walk', kind: 'walk', width: 4, path: [[-52, -112], [-80, -110], [-112, -112], [-146, -108], [-164, -104]] },
];
const street = (id: string) => TUAS_STREETS.find(s => s.id === id)!;

// The railway: a viaduct beside Pioneer Road and Tuas West Road, round the bend between them to Tuas Link.
/** Twin tracks on single piers: the deck's top, its half width, and how far it stands off the road's middle. */
export const TUAS_VIADUCT = { deck: 10.4, half: 4.6, off: 15 };
/** Tuas Link: the platforms' half length and half width round their middle, and the concourse over them. */
export const TUAS_LINK = { x: -43, z: -118, long: 30, half: 9, platform: 11, concourse: 17 };
export const TUAS_VIADUCT_LINE: readonly PlanPoint[] = rounded((() => {
  const road: PlanPoint[] = [...planPath(street('pioneer-road'), 4)].reverse().slice(0, -1).concat([...planPath(street('tuas-west-road'), 4)].reverse()).filter(p => p[0] < 300 && p[1] > -96);
  // South of Pioneer Road and west of Tuas West Road: on the left as the line runs in from the east.
  return [...offsetLine(road, TUAS_VIADUCT.off), [-42.6, -100], [-43, -126], [-43, -154]] as PlanPoint[];
})());

// The port.
/** The container yard: four blocks of seven rows under two rail gantries. `stacks` are the blocks' middles. */
export const TUAS_YARD = { z: 130, stacks: [-109, -75, -41, -7] as const, cranes: [-92, -24] as const, rows: 7, tall: 4 };
/** The quay cranes: their middles along the quay, and the rails their legs stand on. */
export const TUAS_QUAY_CRANES = { xs: [-94, -22, 28] as const, land: 161, sea: 176.5, girder: 30, walk: 13 };
/** The ship alongside the port, and the one on the blocks in the dry dock. */
export const TUAS_SHIP = { x: -58, z: 199, long: 150, wide: 26 };
// The shipyard. The dock's floor is at the town's level and its sides stand over it, reached by stairs.
export const TUAS_DOCK = { x: 165, half: 18, minZ: 98, maxZ: 188, side: 12, level: 4.4, gate: 4, portal: rect(135, 125, 195, 135) };
export const TUAS_HULL = { x: 165, half: 8.8, minZ: 108, maxZ: 162, keel: 3.2, deck: 8.3 };
export const TUAS_SLIP = { x: 111, half: 9, minZ: 112, maxZ: 190 };

export interface TuasBlock { id: string; name: string; lot: Rect; height: number }
const lot = (id: string, name: string, height: number, minX: number, minZ: number, maxX: number, maxZ: number): TuasBlock => ({ id, name, height, lot: rect(minX, minZ, maxX, maxZ) });
export const TUAS_BLOCKS: readonly TuasBlock[] = [
  // The checkpoint: the canopy over its lanes, and the offices beside it.
  lot('checkpoint', 'Tuas Checkpoint', 13, -226, -178, -184, -142),
  lot('checkpoint-offices', 'Checkpoint offices', 20, -224, -208, -180, -190),
  // The marina's clubhouse.
  lot('marina-club', 'Tuas Marina', 9, -200, -132, -178, -118),
  // The dormitory: four slabs round two courts, the canteen and the minimart between them.
  lot('dormitory-1', 'Dormitory block 1', 17, -124, -150, -76, -138),
  lot('dormitory-2', 'Dormitory block 2', 17, -146, -96, -134, -62),
  lot('dormitory-3', 'Dormitory block 3', 17, -84, -98, -72, -64),
  lot('dormitory-4', 'Dormitory block 4', 17, -134, -134, -122, -118),
  lot('dormitory-canteen', 'Canteen', 6, -122, -102, -94, -84),
  lot('dormitory-shops', 'Minimart', 5, -108, -132, -82, -122),
  // The tank farm and the process plant's control room.
  lot('control-room', 'Control room', 7, -56, -31, -42, -17),
  // The terrace workshops, north of the crescent, and the lorry park's office.
  lot('terrace-north', 'Terrace workshops', 9, 8, -170, 104, -156),
  lot('terrace-south', 'Terrace workshops', 9, 48, -126, 104, -112),
  // The workshop block: two halls to walk through, the canteen between them and the units on Pioneer Road.
  lot('hall-west', 'Machine workshop', 12, 8, -86, 38, -34),
  lot('hall-east', 'Steel workshop', 12, 68, -86, 100, -34),
  lot('units', 'Loading units', 11, 46, -12, 100, 6),
  // The factories east of Tuas Avenue 12.
  lot('factory-west', 'Factory', 15, 134, -168, 180, -120),
  lot('factory-east', 'Factory', 15, 192, -166, 248, -132),
  lot('warehouse', 'Warehouse', 13, 232, -92, 254, -30),
  // The bend's own corner: a canteen and a fuel station.
  lot('industrial-canteen', 'Tuas canteen', 6, -10, 34, 14, 50),
  // The port's gate office and workshop.
  lot('port-office', 'Port office', 11, 22, 92, 42, 104),
  lot('port-workshop', 'Port workshop', 9, -158, 94, -140, 122),
  // The shipyard.
  lot('fabrication-hall', 'Fabrication hall', 18, 204, 96, 234, 160),
  lot('yard-office', 'Shipyard office', 13, 86, 56, 112, 68),
  lot('pipe-shop', 'Pipe shop', 9, 206, 60, 240, 74),
];
export const block = (id: string) => TUAS_BLOCKS.find(b => b.id === id)!.lot;
/** The tank farm: its bund wall, broad enough to walk along, and the tanks inside. */
export const TUAS_BUND = { lot: rect(-186, -28, -106, 58), wide: 2.6, level: 1.6, cross: 14 };
export const TUAS_TANKS = [[-166, -8, 13, 16], [-128, -8, 13, 20], [-166, 38, 13, 20], [-128, 38, 11, 14]] as const;
/** The process plant: columns between two decks, the rack through it, and the flare in its corner. */
export const TUAS_PLANT = rect(-98, -34, -40, 66);
export const TUAS_FLARE = { x: -30, z: 56 };
/** The laydown yard: open hardstanding inside the crescent, with the practice range. */
export const TUAS_LAYDOWN = rect(130, -80, 190, 8);
export const TUAS_LORRY_PARK = rect(0, -150, 44, -114);
export const TUAS_COURT = rect(-122, -78, -92, -62);
export const TUAS_FUEL = rect(22, 38, 44, 52);

/** Paved ground. The district is grass from edge to edge under all of it (LEVEL-DESIGN principle 28). */
export const TUAS_AREAS: readonly PlanArea[] = [
  { id: 'checkpoint-apron', kind: 'plaza', name: 'Tuas Checkpoint', smooth: false, outline: [[-238, -180], [-172, -180], [-162, -170], [-160, -150], [-172, -140], [-238, -140]] },
  { id: 'marina-court', kind: 'plaza', name: 'Tuas Marina', smooth: false, outline: [[-206, -116], [-198, -134], [-174, -134], [-178, -112], [-190, -84], [-194, -62], [-204, -62], [-204, -88]] },
  { id: 'dormitory-court', kind: 'plaza', name: 'Dormitory', smooth: false, outline: [[-146, -152], [-60, -152], [-60, -60], [-172, -58], [-166, -100], [-150, -124]] },
  { id: 'tank-farm-yard', kind: 'plaza', name: 'Tank farm', smooth: false, outline: rectOutline(rect(-190, -34, -100, 64)) },
  { id: 'plant-yard', kind: 'plaza', name: 'Process plant', smooth: false, outline: rectOutline(TUAS_PLANT) },
  { id: 'station-forecourt', kind: 'plaza', name: 'Tuas Link', smooth: false, outline: rectOutline(rect(-58, -160, -33, -76)) },
  { id: 'terrace-lane', kind: 'plaza', name: 'Terrace workshops', smooth: false, outline: rectOutline(rect(-6, -172, 106, -111)) },
  { id: 'workshop-yard', kind: 'plaza', name: 'Workshops', smooth: false, outline: [[-8, -90], [104, -90], [104, 8], [50, 8], [36, 0], [12, -18], [-4, -44]] },
  { id: 'factory-yard', kind: 'plaza', name: 'Factories', smooth: false, outline: [[130, -172], [252, -170], [252, -112], [210, -112], [196, -114], [130, -114]] },
  { id: 'warehouse-yard', kind: 'plaza', name: 'Warehouse', smooth: false, outline: rectOutline(rect(230, -96, 256, -12)) },
  { id: 'laydown-yard', kind: 'plaza', name: 'Laydown yard', smooth: false, outline: [[128, -84], [182, -84], [198, -74], [206, -52], [208, -20], [204, 10], [128, 10]] },
  { id: 'canteen-court', kind: 'plaza', name: 'Canteen', smooth: false, outline: [[-14, 30], [16, 28], [48, 37], [46, 53], [20, 62], [-14, 66]] },
  { id: 'port-yard', kind: 'plaza', name: 'Container port', smooth: false, outline: rectOutline(rect(-162, 90, 49, 179)) },
  { id: 'shipyard-floor', kind: 'plaza', name: 'Shipyard', smooth: false, outline: [[80, 54], [252, 54], [252, 195], [79, 195], [79, 111], [60, 111], [60, 70]] },
];

/** The roads a map, the lamps and the cars follow. A car cannot stand on the district's edge, so lines stop short of it. */
export const TUAS_MAP_ROADS = TUAS_STREETS.filter(s => s.kind === 'road')
  .map(s => ({ points: planPath(s, 3)
    .map(([x, z]) => ({ x: r1(Math.max(-272, Math.min(252, x))), z: r1(Math.max(-207, Math.min(207, z))) }))
    .filter((point, i, all) => !i || point.x !== all[i - 1].x || point.z !== all[i - 1].z) }));

/**
 * How each road's edges are finished (kerbed-streets), within the plan's three metres of pavement, each as the
 * district's streets had it before the rebuild: grey kerbs and plain concrete footways, a grass verge with tall trees
 * on the avenues as Tuas Avenue 12 has, and kerbs painted black and white on the two roads the lorries turn in from.
 */
const FINISH: Record<string, HeartlandFinish> = {
  expressway: { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'tuas-west-road': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'pioneer-road': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete', outs: [roadOut('tuas-to-jurong-lake')] },
  'tuas-avenue-12': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'tuas-crescent': { kerb: 'painted', verge: 'none', footway: 'concrete' },
  'tuas-south-boulevard': { kerb: 'plain', verge: 'none', footway: 'concrete' },
  'tuas-view-crescent': { kerb: 'painted', verge: 'none', footway: 'concrete' },
};
/** The roads at street level: carriageways a kerb below the pavements, and the zebras where the gates, the walks and
 * the station's stairs meet a road. */
export const TUAS_KERBED: KerbedStreets = heartlandStreets(TUAS_STREETS, FINISH, [
  ['expressway', 206, -185], ['expressway', -60, -175],
  ['tuas-west-road', -25, -128], ['tuas-west-road', -23, -76], ['tuas-west-road', 12, -4],
  ['pioneer-road', 92, 23], ['pioneer-road', 166, 24], ['pioneer-road', 230, 25],
  ['tuas-avenue-12', 119, -144], ['tuas-avenue-12', 117, -56], ['tuas-avenue-12', 113, -6],
  ['tuas-crescent', 22, -103], ['tuas-crescent', 86, -99], ['tuas-crescent', 150, -101], ['tuas-crescent', 220, -34],
  ['tuas-south-boulevard', -170, -112], ['tuas-south-boulevard', -204, -2], ['tuas-south-boulevard', -211, 40], ['tuas-south-boulevard', -130, 78], ['tuas-south-boulevard', 14, 74],
  ['tuas-view-crescent', -64, -48], ['tuas-view-crescent', -124, -48],
]);
