/** Sentosa's shores, hills, roads, paths, open ground, buildings and beaches as built, from the `island` plan
 * (src/plans/sentosa-island.ts, built on the owner's advance approval of 2026-12-16). The scene lays these out and the
 * map draws them; the plan file is the proposal and is not read by the game, so a later change to the drawing does not
 * move a built street. Where the build departs from the drawing is listed in docs/SENTOSA.md, "The plan, as built".
 * North is -z: the boardwalk from HarbourFront lands on the north shore beside Resorts World, Imbiah's wooded hill
 * stands behind it, Fort Siloso is on its own hill at the north-west end, and Siloso, Palawan and Tanjong beaches lie
 * in three bays along the south, with Sentosa Cove's marina at the east end. Heights are in sentosa-ground.ts. */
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
/** How far a point is from an open line. */
export const lineDistance = (line: readonly PlanPoint[], x: number, z: number) => {
  // The nearest place on it by squares, and only its own distance measured: the ground asks this a million times.
  let best = Infinity, px = Infinity, pz = 0;
  for (let i = 1; i < line.length; i++) {
    const from = line[i - 1], to = line[i], ax = from[0], az = from[1], dx = to[0] - ax, dz = to[1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const ox = x - ax - dx * t, oz = z - az - dz * t, square = ox * ox + oz * oz;
    if (square < best) { best = square; px = ox; pz = oz; }
  }
  return Math.hypot(px, pz);
};
/** How far a point is from a closed outline's edge. */
export const ringDistance = (ring: readonly PlanPoint[], x: number, z: number) => lineDistance([...ring, ring[0]], x, z);
const ringArea = (ring: readonly PlanPoint[]) => ring.reduce((sum, [x, z], i) => { const [nx, nz] = ring[(i + 1) % ring.length]; return sum + x * nz - nx * z; }, 0);
/** A closed outline set off by `d` metres: positive is outwards. */
export function offsetRing(ring: readonly PlanPoint[], d: number): PlanPoint[] {
  const turn = Math.sign(ringArea(ring)) || 1, n = ring.length;
  return ring.map(([x, z], i) => {
    const [ax, az] = ring[(i - 1 + n) % n], [bx, bz] = ring[(i + 1) % n], length = Math.hypot(bx - ax, bz - az) || 1;
    return [r1(x + (bz - az) / length * d * turn), r1(z - (bx - ax) / length * d * turn)] as const;
  });
}

// The north shore, west to east: a quay and rocks along the strait, with the boardwalk's landing on its one straight
// stretch. The strait runs on past the horizon to the north.
const NORTH: readonly PlanPoint[] = [[-330, -196], [-285, -198], [-250, -199], [-214, -198], [-176, -192], [-138, -180], [-100, -172], [-62, -171], [-24, -177], [14, -184], [52, -184], [84, -187], [98, -189.7], [118, -189.7], [140, -192], [180, -190], [216, -194], [250, -198], [285, -199], [330, -198]];
export const SENTOSA_NORTH_SHORE: readonly PlanPoint[] = rounded(planPath({ path: NORTH }, 4));
export const SENTOSA_STRAIT: readonly PlanPoint[] = [...SENTOSA_NORTH_SHORE, [1400, -1100], [-1400, -1100]];
/** The strait's bank: how far it runs out to the water's edge, where the water stands below the island and how deep the
 * bed lies: the same as HarbourFront's harbour at the other end of the boardwalk. Nobody goes down it: a rail lines
 * its top, and the water is collision except under the boardwalk. */
export const SENTOSA_STRAIT_BANK = { run: 3, surface: -.55, bed: -2 };

// The south shore, west to east, along the water's edge: a headland, Siloso's bay, a headland, Palawan's bay, a
// headland, Tanjong's bay, and the headland that shelters Sentosa Cove's marina.
const SOUTH: readonly PlanPoint[] = [[-330, 172], [-290, 176], [-262, 186], [-244, 189], [-230, 183], [-212, 170], [-188, 160], [-158, 156], [-134, 160], [-114, 172], [-102, 185], [-90, 192], [-78, 189], [-64, 176], [-42, 159], [-14, 149], [14, 149], [38, 158], [56, 173], [68, 187], [80, 193], [91, 188], [104, 175], [120, 166], [135, 167], [146, 177], [154, 191], [166, 202], [182, 207.6], [195.4, 208.6]];
export const SENTOSA_SOUTH_SHORE: readonly PlanPoint[] = rounded(planPath({ path: SOUTH }, 4));
/** Sentosa Cove's marina: a basin behind quay walls, open to the sea on the south. */
export const SENTOSA_MARINA: Rect = rect(196, 88, 241, 209);
const EAST_COAST: readonly PlanPoint[] = [[241, 209], [262, 210], [290, 206], [330, 204]];
/** The south sea along the water's edge, out past the horizon. */
export const SENTOSA_SEA: readonly PlanPoint[] = [...SENTOSA_SOUTH_SHORE, [196, 209], [196, 88], [241, 88], ...EAST_COAST, [1500, 650], [1500, 1600], [-1500, 1600], [-1500, 650]];
/** Low land out in the bays: Palawan's islet, at the far end of the suspension bridge, and the breakwater islets that
 * shelter the three beaches. Each is an ellipse of sand; `rise` is how high its middle stands over the beach. */
export interface SentosaIslet { id: string; x: number; z: number; rx: number; rz: number; rise: number }
export const SENTOSA_ISLETS: readonly SentosaIslet[] = [
  { id: 'palawan', x: 0, z: 192, rx: 27, rz: 12, rise: 1 },
  { id: 'siloso-west', x: -206, z: 205, rx: 13, rz: 6, rise: 1.4 }, { id: 'siloso-east', x: -124, z: 208, rx: 15, rz: 6, rise: 1.6 },
  { id: 'palawan-west', x: -50, z: 214, rx: 13, rz: 6, rise: 1.4 }, { id: 'palawan-east', x: 50, z: 214, rx: 13, rz: 6, rise: 1.4 },
  { id: 'tanjong', x: 98, z: 216, rx: 14, rz: 6, rise: 1.6 },
];
const isletOutline = (i: SentosaIslet, out = 0, n = 24): PlanPoint[] => Array.from({ length: n }, (_, k) => [r1(i.x + Math.cos(k / n * Math.PI * 2) * (i.rx + out)), r1(i.z + Math.sin(k / n * Math.PI * 2) * (i.rz + out))] as const);
export const SENTOSA_ISLET_OUTLINES: readonly (readonly PlanPoint[])[] = SENTOSA_ISLETS.map(i => isletOutline(i));
export const insideSentosaStrait = (x: number, z: number) => insideOutline(SENTOSA_STRAIT, x, z);
export const insideSentosaSea = (x: number, z: number) => insideOutline(SENTOSA_SEA, x, z) && !SENTOSA_ISLET_OUTLINES.some(o => insideOutline(o, x, z));
export const insideMarina = (x: number, z: number, margin = 0) => x > SENTOSA_MARINA.minX - margin && x < SENTOSA_MARINA.maxX + margin && z > SENTOSA_MARINA.minZ - margin && z < SENTOSA_MARINA.maxZ;
const seaEdge: PlanPoint[] = [...SENTOSA_SOUTH_SHORE, [196, 209], [196, 88], [241, 88], ...EAST_COAST];
/** How far out to sea a point is from the nearest edge of the land: negative on land. */
export function seaDistance(x: number, z: number) {
  let best = lineDistance(seaEdge, x, z);
  for (const [i, o] of SENTOSA_ISLET_OUTLINES.entries()) if (Math.hypot(x - SENTOSA_ISLETS[i].x, z - SENTOSA_ISLETS[i].z) < best + 34) best = Math.min(best, ringDistance(o, x, z));
  return insideSentosaSea(x, z) ? best : -best;
}
/** Palawan's lagoon, between the beach and its islet: it is shallow from side to side. */
export const inLagoon = (x: number, z: number) => Math.abs(x) < 58 && z > 140 && z < 194;

/** The marina's pontoons, over its water. */
export const SENTOSA_PONTOONS: readonly Rect[] = [rect(216.5, 84, 220.5, 190), rect(203, 112, 216.5, 114.4), rect(203, 136, 216.5, 138.4), rect(203, 160, 216.5, 162.4), rect(220.5, 122, 234, 124.4), rect(220.5, 146, 234, 148.4), rect(220.5, 170, 234, 172.4)];
export const SENTOSA_PONTOON_LEVEL = .4;

export const SENTOSA_CLIP = { minX: -255, maxX: 255, minZ: -214, maxZ: 213 };
const cut = (rows: Rect[], hole: Rect) => rows.flatMap(row => row.maxZ <= hole.minZ || row.minZ >= hole.maxZ || row.maxX <= hole.minX || row.minX >= hole.maxX ? [row]
  : [...(row.minX < hole.minX - .3 ? [{ ...row, maxX: hole.minX }] : []), ...(row.maxX > hole.maxX + .3 ? [{ ...row, minX: hole.maxX }] : [])]);
/** The boardwalk's deck over the strait, cut out of the water's collision exactly (boardwalk-connection.ts). */
export const SENTOSA_BOARDWALK: Rect = rect(101, -250, 115, -186);
/** Where nobody can walk because it is the strait: rows of rectangles with the boardwalk left out of them. */
export const sentosaStraitRows = (): Rect[] => cut(waterRows(SENTOSA_STRAIT, 2, SENTOSA_CLIP), SENTOSA_BOARDWALK);
/** An outline as bands of `step` metres from north to south, each `[x, z, width, depth]`: how the map draws it. */
export function sentosaBands(outline: readonly PlanPoint[], step: number): [number, number, number, number][] {
  return waterRows(outline, step, { minX: -250, maxX: 250, minZ: -210, maxZ: 210 }).map(row => [row.minX, row.minZ, r1(row.maxX - row.minX), step]);
}

/** Studio park's lagoon: a basin with a low wall round it. */
export const SENTOSA_PARK_LAGOON: readonly PlanPoint[] = rounded(planOutline({ outline: [[190, -52], [198, -66], [214, -70], [230, -64], [235, -50], [226, -38], [208, -34], [194, -40]] }, 3));
export const SENTOSA_WATERS = [SENTOSA_STRAIT, SENTOSA_SEA, SENTOSA_PARK_LAGOON] as const;
export const insideSentosaWater = (x: number, z: number) => insideSentosaStrait(x, z) || insideSentosaSea(x, z) || insideOutline(SENTOSA_PARK_LAGOON, x, z);

/** The land the streets' ground is cut out of. Along the beaches it stops on the dry sand, which rises over it. */
const southEdge = (inset: number): PlanPoint[] => {
  const line = SENTOSA_SOUTH_SHORE, at = (i: number) => line[Math.max(0, Math.min(line.length - 1, i))];
  return line.map(([x, z], i) => { const [ax, az] = at(i - 1), [bx, bz] = at(i + 1), l = Math.hypot(bx - ax, bz - az) || 1; return [r1(x + (bz - az) / l * inset), r1(z - (bx - ax) / l * inset)] as const; });
};
export const SENTOSA_LAND: readonly PlanPoint[] = [...SENTOSA_NORTH_SHORE, [330, 200.6], [290, 202.6], [262, 206.6], [242, 206], [242, 87], [195, 87], [195, 200], ...southEdge(4).filter(([x]) => x < 194).reverse()];

// The high ground. Imbiah's hill fills the middle of the island between Artillery Avenue and the beach road; Fort
// Siloso's stands apart at the north-west end over the strait and Siloso beach.
export const SENTOSA_IMBIAH_FOOT: readonly PlanPoint[] = [[-128, -80], [-104, -94], [-66, -99], [-20, -101], [14, -95], [24, -70], [21, -36], [27, 0], [22, 40], [-4, 68], [-42, 82], [-80, 95], [-118, 92], [-131, 64], [-126, 30], [-121, -8], [-127, -46]];
export const SENTOSA_FORT_FOOT: readonly PlanPoint[] = [[-247, -176], [-222, -187], [-190, -184], [-167, -168], [-158, -138], [-158, -106], [-162, -80], [-178, -62], [-208, -56], [-236, -64], [-247, -92]];
/** Each hill's top: its place, its height over the shore and the level ground on it. */
export const SENTOSA_LOOKOUT = { x: -48, z: -14, height: 26, clearing: 13 };
export const SENTOSA_BATTERY = { x: -204, z: -118, height: 17, clearing: 14 };
/** Level places on the slopes, each levelled at the height the slope has there. */
export const SENTOSA_HILL_PADS: readonly { id: string; hill: 'imbiah' | 'fort'; name: string; x: number; z: number; r: number }[] = [
  { id: 'cable-station', hill: 'imbiah', name: 'Imbiah cable car station', x: -30, z: -60, r: 12 },
  { id: 'luge-start', hill: 'imbiah', name: 'Luge start', x: -86, z: 14, r: 9 },
  { id: 'east-lookout', hill: 'imbiah', name: 'Beach view terrace', x: -6, z: 24, r: 7.5 },
  { id: 'west-shelter', hill: 'imbiah', name: 'Nature trail shelter', x: -96, z: -42, r: 7.5 },
  { id: 'lower-battery', hill: 'fort', name: 'Lower gun battery', x: -185, z: -84, r: 9 },
  { id: 'north-battery', hill: 'fort', name: 'Strait gun battery', x: -194, z: -158, r: 9 },
];
/** The fort's tunnel: a level way through the hill under the upper battery, from the drive to the sea path. */
export const SENTOSA_TUNNEL = { z: -118, half: 2.6, level: 10.4, from: -217, to: -191 };
export const insideImbiah = (x: number, z: number) => insideOutline(SENTOSA_IMBIAH_FOOT, x, z);
export const insideFort = (x: number, z: number) => insideOutline(SENTOSA_FORT_FOOT, x, z);
export const insideSentosaForest = (x: number, z: number) => insideImbiah(x, z) || insideFort(x, z) || insideOutline(SENTOSA_WEST_WOOD, x, z);
/** The low wood between the two hills and Siloso's hotel. */
export const SENTOSA_WEST_WOOD: readonly PlanPoint[] = [[-252, -88], [-236, -62], [-208, -54], [-178, -60], [-162, -76], [-156, -52], [-149, -8], [-155, 34], [-162, 62], [-252, 62]];

// Roads. The boardwalk's traffic comes ashore on Gateway Avenue; Artillery Avenue and Siloso Road go round Imbiah's
// hill on the north and the west, Beach View on the east, and the beach road joins their feet behind the sand.
export const SENTOSA_STREETS: readonly PlanStreet[] = [
  { id: 'gateway-avenue', name: 'Gateway Avenue', kind: 'road', width: 10, path: [[108, -168], [108, -150], [106, -128], [98, -100], [84, -74]] },
  { id: 'artillery-avenue', name: 'Artillery Avenue', kind: 'road', width: 8, path: [[84, -74], [62, -92], [26, -108], [-20, -111], [-66, -109], [-104, -104], [-126, -97], [-137, -84]] },
  { id: 'siloso-road', name: 'Siloso Road', kind: 'road', width: 8, path: [[-137, -84], [-145, -66], [-146, -44], [-139, -8], [-145, 34], [-151, 74], [-142, 111]] },
  { id: 'siloso-beach-walk', name: 'Siloso Beach Walk', kind: 'road', width: 7, path: [[-184, 107], [-164, 113], [-142, 111], [-104, 115], [-72, 111], [-40, 104], [-8, 101], [24, 102], [54, 106], [84, 112]] },
  { id: 'palawan-beach-walk', name: 'Palawan Beach Walk', kind: 'road', width: 7, path: [[84, 112], [114, 115], [142, 107], [166, 92]] },
  { id: 'beach-view', name: 'Beach View', kind: 'road', width: 8, path: [[84, -74], [91, -36], [83, 4], [89, 44], [84, 80], [84, 112]] },
  { id: 'allanbrooke-road', name: 'Allanbrooke Road', kind: 'road', width: 8, path: [[84, -74], [116, -66], [146, -44], [167, -12], [173, 30], [166, 64], [166, 92]] },
  { id: 'cove-drive', name: 'Cove Drive', kind: 'road', width: 7, path: [[173, 30], [204, 41], [240, 38], [285, 43]] },
  { id: 'ocean-drive', name: 'Ocean Drive', kind: 'road', width: 6, path: [[166, 92], [163, 118], [159, 142], [163, 168]] },
  { id: 'resort-drive', name: 'Resort Drive', kind: 'road', width: 7, path: [[106, -128], [140, -124], [178, -120], [214, -110], [285, -108]] },
  // Imbiah: the road up to the cable car and the lookout, steps from the Express's station, the luge's track down to
  // the beach, and trails through the wood.
  { id: 'imbiah-road', name: 'Imbiah Road', kind: 'walk', width: 5, path: [[-14, -104], [-8, -86], [-18, -70], [-30, -60], [-48, -52], [-60, -34], [-48, -14]] },
  { id: 'imbiah-steps', name: 'Imbiah steps', kind: 'walk', width: 4, path: [[-1, -19], [-12, -21], [-28, -18], [-48, -14]] },
  { id: 'luge-track', name: 'Luge track', kind: 'walk', width: 5, path: [[-86, 14], [-106, 26], [-106, 44], [-84, 50], [-62, 48], [-54, 60], [-66, 74], [-84, 84], [-86, 104]] },
  { id: 'hilltop-walk', name: 'Hilltop walk', kind: 'walk', width: 4, path: [[-48, -14], [-66, 0], [-86, 14]] },
  { id: 'nature-trail', name: 'Imbiah Nature Trail', kind: 'walk', width: 3, path: [[-138, -48], [-116, -48], [-96, -42], [-74, -32], [-48, -14]] },
  { id: 'dragon-trail', name: 'Dragon Trail', kind: 'walk', width: 3, path: [[-96, -42], [-88, -66], [-66, -80], [-42, -76], [-30, -60]] },
  { id: 'beach-trail', name: 'Beach trail', kind: 'walk', width: 3, path: [[-48, -14], [-28, 8], [-6, 24], [0, 44], [-14, 64], [-22, 94]] },
  { id: 'luge-trail', name: 'Siloso trail', kind: 'walk', width: 3, path: [[-86, 14], [-104, 6], [-120, 8], [-132, 4]] },
  // Fort Siloso: the drive up to the guns, the tunnel walk, steps between the batteries and the sea path.
  { id: 'fort-drive', name: 'Fort drive', kind: 'walk', width: 5, path: [[-147, -76.6], [-157, -82], [-168, -92], [-172, -110], [-168, -130], [-176, -148], [-194, -158], [-208, -148], [-208, -130.5]] },
  { id: 'fort-tunnel', name: 'Fort tunnel', kind: 'walk', width: 5, smooth: false, path: [[-170.5, -118], [-237, -118]] },
  { id: 'fort-steps', name: 'Battery steps', kind: 'walk', width: 3, path: [[-185, -84], [-200, -90], [-207, -98], [-206, -104]] },
  { id: 'fort-lower-walk', kind: 'walk', width: 3, path: [[-171, -100], [-178, -90], [-185, -84]] },
  { id: 'fort-sea-path', name: 'Sea path', kind: 'walk', width: 3, path: [[-194, -158], [-216, -164], [-234, -148], [-238, -118], [-230, -92], [-210, -78], [-185, -84]] },
  { id: 'siloso-point-walk', name: 'Siloso Point walk', kind: 'walk', width: 4, path: [[-149, -20], [-160, -18], [-178, -15], [-194, -6], [-208, 14], [-206, 44], [-196, 62]] },
  // The garden walk, from Resorts World down past Imbiah's station to the beach, where the old Merlion's walk ran.
  { id: 'garden-walk', name: 'Garden walk', kind: 'walk', width: 9, path: [[26, -100], [32, -82], [34, -50], [33, -18], [34, 12], [32, 42], [32, 66], [34, 95]] },
  // Along the sand, in front of the bars.
  { id: 'siloso-promenade', name: 'Siloso promenade', kind: 'walk', width: 4, path: [[-196, 134], [-164, 130], [-134, 131], [-108, 140], [-94, 158]] },
  { id: 'palawan-promenade', name: 'Palawan promenade', kind: 'walk', width: 4, path: [[-94, 158], [-72, 150], [-46, 130], [-16, 122], [16, 122], [44, 130], [70, 154], [84, 164], [96, 153], [114, 143], [144, 144]] },
  { id: 'siloso-crossing-walk', kind: 'walk', width: 4, smooth: false, path: [[-136, 118], [-136, 131]] },
  { id: 'station-beach-walk', kind: 'walk', width: 5, smooth: false, path: [[34, 109], [34, 126]] },
  { id: 'palawan-beach-path', kind: 'walk', width: 4, smooth: false, path: [[-22, 107], [-22, 123]] },
  { id: 'tanjong-path', kind: 'walk', width: 4, smooth: false, path: [[112, 121], [112, 142]] },
  // Resorts World's waterfront and the walks off it.
  { id: 'waterfront-walk', name: 'Waterfront promenade', kind: 'walk', width: 6, path: [[-130, -104.5], [-141, -122], [-141, -146], [-124, -162], [-98, -162], [-62, -161.5], [-26, -167], [14, -174], [52, -175], [88, -178]] },
  { id: 'east-waterfront-walk', kind: 'walk', width: 5, path: [[126, -181], [150, -183], [182, -181], [216, -185], [246, -189]] },
  // Sentosa Cove's quays.
  { id: 'marina-quay', name: 'Marina quay', kind: 'walk', width: 5, smooth: false, path: [[192, 200], [192, 80], [246, 80], [246, 204]] },
];

/** The roads a map, the lamps and the cars follow. A car cannot stand on the district's edge, so lines stop short of it. */
export const SENTOSA_MAP_ROADS = SENTOSA_STREETS.filter(street => street.kind === 'road')
  .map(street => ({ points: planPath(street, 3)
    .map(([x, z]) => ({ x: Math.round(Math.max(-242, Math.min(242, x)) * 10) / 10, z: Math.round(Math.max(-202, Math.min(202, z)) * 10) / 10 }))
    .filter((point, i, all) => !i || point.x !== all[i - 1].x || point.z !== all[i - 1].z) }));

// Things that stand along a road are given in the road's own frame: a middle, and a turn in degrees off the x axis
// (clockwise on the map) of the side they present to the road. `slabPoint(thing, u, v)` gives a point `u` along that
// side and `v` out from the middle towards the road.
export interface Turned { x: number; z: number; turn: number }
/** A turned rectangle's corners: `long` along its front and `deep` across, with `out` more on the road's side. */
export const turnedOutline = (t: Turned, long: number, deep: number, out = 0, back = 0): PlanPoint[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => slabPoint(t, a * long / 2, b > 0 ? deep / 2 + out : -deep / 2 - back));
const street = (id: string) => SENTOSA_STREETS.find(s => s.id === id)!;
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

// Resorts World, on the north shore either side of Gateway Avenue.
/** The globe plaza: the globe in its fountain, stalls, and the shops under the hotel. */
export const SENTOSA_GLOBE = { x: 24, z: -148, r: 5.2 };
export const SENTOSA_OCEANARIUM = rect(-56, -158, -4, -124);
/** The way through the oceanarium between its tanks, from the globe plaza to the garden hotel's court. */
export const SENTOSA_TANK_TUNNEL = { z: -141, half: 4.5 };
export const SENTOSA_PLAZA_SHOPS = rect(2, -128, 40, -119);
export const SENTOSA_PLAZA_HOTEL = rect(66, -166, 92, -132);
/** The garden hotel, in the trees west of the oceanarium. */
export const SENTOSA_GARDEN_HOTEL = rect(-128, -150, -82, -134);
/** The two shore hotels east of the landing, with the pool garden between them and Resort Drive. */
export const SENTOSA_SHORE_HOTELS: readonly Rect[] = [rect(128, -174, 184, -158), rect(198, -178, 242, -162)];
export const SENTOSA_HOTEL_POOL = rect(146, -152, 176, -141);

// Studio park, south of Resort Drive: a gate, a covered street of shop fronts, stages, a lagoon and a coaster.
export const SENTOSA_PARK: readonly PlanPoint[] = [[124, -111], [150, -112.5], [180, -108], [206, -101], [250, -99], [250, 8], [187, 8], [180, -14], [160, -50], [134, -64], [122, -74]];
export const SENTOSA_PARK_GATE = { x: 157, z: -106, half: 9 };
export const SENTOSA_PARK_STREET = rect(149, -102, 165, -66);
export const SENTOSA_STAGES: readonly (Rect & { id: string; name: string; height: number })[] = [
  { id: 'stage-west', name: 'Studio stage', height: 13, ...rect(127, -103, 149, -76) }, { id: 'stage-east', name: 'Studio stage', height: 12, ...rect(165, -100, 184, -74) },
  { id: 'stage-north', name: 'Theatre', height: 15, ...rect(206, -96, 244, -80) }, { id: 'stage-south', name: 'Studio stage', height: 11, ...rect(196, -18, 222, 2) },
];
export const SENTOSA_COASTER = { station: rect(230, -30, 246, -20) };

// The stations of the Sentosa Express. The track runs straight down the island beside the garden walk
// (rail-routes.ts); each platform is on its west side at the train's floor, with a stair up to it
// beside it, from the first `stair` value (on the ground) to the second.
export const SENTOSA_PLATFORM = { minX: 44.7, maxX: 49.2, level: 9 };
export const SENTOSA_STATIONS: readonly { id: string; name: string; z: number; stair: readonly [number, number] }[] = [
  { id: 'waterfront', name: 'WATERFRONT STATION', z: -126, stair: [-156.4, -134] },
  { id: 'imbiah', name: 'IMBIAH STATION', z: -18, stair: [12.4, -10] },
  { id: 'beach', name: 'BEACH STATION', z: 72, stair: [93.4, 71] },
];
/** The footbridge from Imbiah's station over the garden walk to the hill, level with the platform. */
export const SENTOSA_STATION_BRIDGE = { z: -19, half: 2, toX: 4, hillX: 0 };

// Siloso, at the west end.
/** The beach hotel at the end of the beach road: two wings that turn towards the sea round a pool. */
export const SENTOSA_BEACH_HOTEL: readonly (Turned & { id: string; long: number; deep: number; height: number })[] = [
  { id: 'beach-hotel-west', x: -229, z: 82, turn: 20, long: 36, deep: 14, height: 30 }, { id: 'beach-hotel-east', x: -187, z: 84, turn: -16, long: 32, deep: 14, height: 24 },
];
export const SENTOSA_BEACH_HOTEL_POOL = rect(-228, 112, -206, 122);
/** The Skywalk: a stair tower in the wood by Siloso Road, and its deck through the treetops to the fort's upper battery. */
export const SENTOSA_SKYWALK = { x: -197, towerZ: -22, fromZ: -28, toZ: -105.5, width: 3.6 };

// The middle of the island, east of Beach View.
/** The golf course's lawn, which carries the practice range, shooting north. */
export const SENTOSA_FIELD = rect(98, 4, 156, 89);
export const SENTOSA_RANGE = { x: 127, z: 76 };
export const SENTOSA_CLUBHOUSE = rect(100, -30, 130, -14);

/** Paved ground. The island is grass from edge to edge under all of it (LEVEL-DESIGN principle 28). */
export const SENTOSA_AREAS: readonly PlanArea[] = [
  { id: 'landing', kind: 'plaza', name: 'Boardwalk landing', smooth: false, outline: box(94, -188, 122, -170) },
  { id: 'globe-plaza', kind: 'plaza', name: 'Globe plaza', smooth: false, outline: [[2, -172], [52, -172], [93, -175], [94, -128], [64, -112], [44, -117], [2, -118]] },
  { id: 'oceanarium-court', kind: 'plaza', name: 'Oceanarium', smooth: false, outline: box(-78, -158, 2, -119) },
  { id: 'garden-hotel-court', kind: 'plaza', name: 'Garden hotel', smooth: false, outline: box(-130, -134, -78, -116) },
  { id: 'shore-hotel-court', kind: 'plaza', name: 'Shore hotels', smooth: false, outline: [[126, -158], [244, -162], [244, -118], [214, -119], [178, -129], [126, -134]] },
  { id: 'park-gate-court', kind: 'plaza', name: 'Studio park', smooth: false, outline: [[124, -111], [150, -112.5], [184, -107], [184, -74], [166, -62], [148, -62], [127, -74]] },
  { id: 'park-lagoon-walk', kind: 'plaza', name: 'Studio park lagoon', smooth: false, outline: [[166, -74], [184, -78], [206, -80], [244, -78], [246, 5], [193, 5], [188, -20], [172, -54]] },
  { id: 'imbiah-station-court', kind: 'plaza', name: 'Imbiah station', smooth: false, outline: box(36, -40, 58, 14) },
  { id: 'beach-station-court', kind: 'plaza', name: 'Beach station', smooth: false, outline: box(28, 62, 74, 95) },
  { id: 'fort-court', kind: 'plaza', name: 'Fort Siloso', smooth: false, outline: [[-151, -92], [-151, -62], [-159, -64], [-160, -84], [-157, -94]] },
  { id: 'skywalk-court', kind: 'plaza', name: 'Fort Siloso Skywalk', smooth: false, outline: box(-208, -34, -180, -9) },
  { id: 'beach-hotel-court', kind: 'plaza', name: 'Siloso beach hotel', smooth: false, outline: [[-244, 98], [-206, 92], [-180, 97], [-188, 106], [-186, 116], [-200, 128], [-240, 128]] },
  { id: 'palawan-court', kind: 'plaza', name: 'Palawan plaza', smooth: false, outline: box(-18, 107.5, 26, 121) },
  { id: 'tanjong-court', kind: 'plaza', name: 'Tanjong beach club', smooth: false, outline: box(116, 121, 149, 139) },
  { id: 'clubhouse-court', kind: 'plaza', name: 'Golf clubhouse', smooth: false, outline: box(97, -34, 134, -8) },
  { id: 'marina-court', kind: 'plaza', name: 'Sentosa Cove marina', smooth: false, outline: [[186, 70], [250, 70], [250, 206], [241, 206], [241, 88], [196, 88], [196, 206], [189.5, 206], [189.5, 84], [186, 84]] },
];

/** A villa at Sentosa Cove: its middle and the turn of its front. Its frontage is 13 m and it is 12 m deep, with a
 * garden of 4 m between it and the road's pavement. */
export interface SentosaVilla extends Turned { street: string }
export const SENTOSA_VILLA = { front: 13, deep: 12, garden: 4 };
/** A villa's lot, garden and all, as its corners. */
export const villaLot = (h: Turned): PlanPoint[] => turnedOutline(h, SENTOSA_VILLA.front, SENTOSA_VILLA.deep, SENTOSA_VILLA.garden);
const roadLines = SENTOSA_STREETS.filter(s => s.kind === 'road').map(s => ({ id: s.id, half: s.width / 2 + streetPavement(s), line: planPath(s, 6) }));
const edgePoints = (o: readonly PlanPoint[]) => o.flatMap((a, i) => { const b = o[(i + 1) % o.length]; return Array.from({ length: 8 }, (_, k) => [a[0] + (b[0] - a[0]) * k / 8, a[1] + (b[1] - a[1]) * k / 8] as const); });
const overlap = (a: readonly PlanPoint[], b: readonly PlanPoint[]) => edgePoints(a).some(p => insideOutline(b, p[0], p[1])) || edgePoints(b).some(p => insideOutline(a, p[0], p[1]));
/** The villas along one side of a road between the points of it nearest to two given points. One is left out where its
 * lot would stand on another road, on another lot, on anything in `keepOut`, on the sand or past the edge. */
function villas(taken: PlanPoint[][], id: string, side: 1 | -1, a: PlanPoint, b: PlanPoint): SentosaVilla[] {
  const H = SENTOSA_VILLA, from = Math.min(arcAt(id, a[0], a[1]), arcAt(id, b[0], b[1])), to = Math.max(arcAt(id, a[0], a[1]), arcAt(id, b[0], b[1])), out: SentosaVilla[] = [];
  for (let d = from; d + H.front <= to + .01;) {
    const h = along(id, side, d, d + H.front, H.front, H.deep, H.garden + .8, 0)[0], lot = villaLot(h), points = edgePoints(lot);
    const fits = !points.some(([x, z]) => Math.abs(x) > 247 || insideSentosaWater(x, z))
      && !roadLines.some(r => points.some(([x, z]) => lineDistance(r.line, x, z) < r.half + .2)) && !taken.some(other => overlap(lot, other));
    if (fits) { taken.push(lot); out.push({ ...h, street: id }); d += H.front + 1.4; } else d += 1.5;
  }
  return out;
}
export const SENTOSA_VILLAS: readonly SentosaVilla[] = (taken => [
  ...villas(taken, 'cove-drive', 1, [186, 34], [246, 38]), ...villas(taken, 'cove-drive', -1, [186, 34], [246, 38]),
  ...villas(taken, 'ocean-drive', -1, [165, 102], [163, 168]), ...villas(taken, 'ocean-drive', 1, [165, 102], [163, 160]),
])(SENTOSA_AREAS.map(a => [...a.outline]).concat([[...SENTOSA_PARK], box(146, 121, 150, 150)]));

const outlineRect = (points: readonly PlanPoint[]): Rect => rect(Math.min(...points.map(p => p[0])), Math.min(...points.map(p => p[1])), Math.max(...points.map(p => p[0])), Math.max(...points.map(p => p[1])));
export const rectOutline = (r: Rect): PlanPoint[] => box(r.minX, r.minZ, r.maxX, r.maxZ);
/** Every building's footprint with its height, for the plan and the checks. */
export const SENTOSA_BLOCKS: readonly { id: string; name: string; outline: readonly PlanPoint[]; lot: Rect; height: number }[] = ([
  { id: 'oceanarium', name: 'Oceanarium', outline: rectOutline(SENTOSA_OCEANARIUM), height: 13 },
  { id: 'plaza-shops', name: 'Plaza shops', outline: rectOutline(SENTOSA_PLAZA_SHOPS), height: 7 },
  { id: 'plaza-hotel', name: 'Plaza hotel', outline: rectOutline(SENTOSA_PLAZA_HOTEL), height: 44 },
  { id: 'garden-hotel', name: 'Garden hotel', outline: rectOutline(SENTOSA_GARDEN_HOTEL), height: 28 },
  ...SENTOSA_SHORE_HOTELS.map((r, i) => ({ id: `shore-hotel-${i + 1}`, name: 'Shore hotel', outline: rectOutline(r), height: i ? 32 : 38 })),
  ...SENTOSA_STAGES.map(s => ({ id: s.id, name: s.name, outline: rectOutline(s), height: s.height })),
  ...SENTOSA_BEACH_HOTEL.map(w => ({ id: w.id, name: 'Siloso beach hotel', outline: turnedOutline(w, w.long, w.deep), height: w.height })),
  { id: 'clubhouse', name: 'Golf clubhouse', outline: rectOutline(SENTOSA_CLUBHOUSE), height: 8 },
] as const).map(b => ({ ...b, outline: rounded(b.outline), lot: outlineRect(b.outline) }));

/**
 * How each road's edges are finished (kerbed-streets), within the plan's three metres of pavement. Gateway Avenue and
 * Resort Drive, the resort's own roads, have a clipped hedge in their verge and granite paving, as the island's spine
 * had before the rebuild; Beach View has painted kerbs and paving past Beach Station. Artillery Avenue, Siloso Road
 * and Allanbrooke Road run past the woods with a grass verge and a concrete path. The beach road and Ocean Drive have
 * plain kerbs and no verge, and Cove Drive a hedge.
 */
const FINISH: Record<string, HeartlandFinish> = {
  'gateway-avenue': { kerb: 'plain', verge: 'hedge', vergeWidth: 1.2, footway: 'pavers' },
  'resort-drive': { kerb: 'plain', verge: 'hedge', vergeWidth: 1.2, footway: 'pavers' },
  'beach-view': { kerb: 'painted', verge: 'grass', vergeWidth: 1.2, footway: 'pavers' },
  'artillery-avenue': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'siloso-road': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'allanbrooke-road': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'siloso-beach-walk': { kerb: 'plain', verge: 'none', footway: 'concrete' },
  'palawan-beach-walk': { kerb: 'plain', verge: 'none', footway: 'concrete' },
  'cove-drive': { kerb: 'plain', verge: 'hedge', vergeWidth: 1.2, footway: 'concrete' },
  'ocean-drive': { kerb: 'plain', verge: 'none', footway: 'concrete' },
};
/** The roads at street level: carriageways a kerb below the pavements, and the zebras where the walks, the stations'
 * courts, the trails and the hotels' doors meet a road. */
export const SENTOSA_KERBED: KerbedStreets = heartlandStreets(SENTOSA_STREETS, FINISH, [
  ['gateway-avenue', 108, -154], ['gateway-avenue', 93, -90],
  ['artillery-avenue', 26, -108], ['artillery-avenue', -8, -111], ['artillery-avenue', -84, -107],
  ['siloso-road', -145, -62], ['siloso-road', -141, -20], ['siloso-road', -148, 52],
  ['siloso-beach-walk', -118, 114], ['siloso-beach-walk', -86, 113], ['siloso-beach-walk', -22, 102], ['siloso-beach-walk', 34, 103],
  ['palawan-beach-walk', 112, 115], ['beach-view', 90, -46], ['beach-view', 86, 62],
  ['allanbrooke-road', 128, -58], ['allanbrooke-road', 170, 52], ['cove-drive', 200, 41], ['ocean-drive', 163, 116], ['resort-drive', 156, -122],
]);
/** The land the streets are cut out of. */
export const SENTOSA_STREET_LAND: readonly PlanPoint[] = withoutWater(SENTOSA_LAND, [SENTOSA_PARK_LAGOON]);
