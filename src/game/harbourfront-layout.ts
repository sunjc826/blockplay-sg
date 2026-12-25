/** HarbourFront's harbour, streets, open ground, blocks of flats and landmark lots as built, from the `harbour` plan
 * (src/plans/harbourfront-harbour.ts, built on the owner's advance approval of 2026-12-16). The scene lays these out
 * and the map draws them; the plan file is the proposal and is not read by the game, so a later change to the
 * drawing does not move a built street. Where the build departs from the drawing is listed in docs/HARBOURFRONT.md,
 * "The harbour plan, as built". North is -z: Mount Faber is to the north and the harbour, with Sentosa beyond it, to
 * the south. Mount Faber's shoulder itself, with its stair and its contour path, is in harbourfront-sentosa-ground.ts
 * and did not move. */
import { roadOut } from './roads-out';
import { planPath, type PlanArea, type PlanPoint, type PlanStreet } from './level-plan';
import type { KerbedStreets } from './kerbed-streets';
import { heartlandStreets, type HeartlandFinish } from './heartland-streets';
import { waterRows } from './yishun-layout';
import { HARBOURFRONT_RAIL_END, STRAIT_CABLE } from './strait-links';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }
const rect = (minX: number, minZ: number, maxX: number, maxZ: number): Rect => ({ minX, maxX, minZ, maxZ });
const r1 = (n: number) => Math.round(n * 10) / 10;
const rounded = (points: readonly PlanPoint[]): PlanPoint[] => points.map(([x, z]) => [r1(x), r1(z)] as const);

// The harbour. The shore, west to east: the west bank of Keppel Bay's marina under the Reflections towers, the head
// of the marina, its east bank, the straight quay of the ferry terminal and the cruise centre, the promenade that
// swells out in front of VivoCity, the Sentosa Boardwalk's landing, the cove by St James Power Station and the west
// face of Keppel wharf. The land wraps round both ends, so the water meets only the district's south edge.
const SHORE: readonly PlanPoint[] = [[-216, 240], [-216, 200], [-215, 160], [-216, 124], [-214, 108], [-206, 100], [-192, 98], [-178, 100], [-170, 108], [-168, 122], [-165, 131],
  [-154, 135], [-140, 134], [-100, 134], [-50, 134], [-4, 134], [10, 135], [26, 139], [56, 142], [86, 139], [99, 134.5], [109, 134], [119, 133], [128, 128.5], [140, 127], [151, 130], [156, 138],
  [157, 152], [157, 200], [157, 240]];
export const HARBOURFRONT_SHORE: readonly PlanPoint[] = rounded(planPath({ path: SHORE }, 4));
/** The harbour as one closed outline along the top of its banks: the shore, and the open water south of the district
 * out past the horizon, between the lines the edge scenery's ground follows on either side. */
export const HARBOURFRONT_HARBOUR: readonly PlanPoint[] = [...HARBOURFRONT_SHORE, [285, 240], [1400, 1180], [-1400, 1180], [-285, 240]];
/** The harbour's banks: how far the bank runs out from its top to the water's edge, where the water stands below the
 * town and how deep the bed lies. Nobody goes down the bank: a quay wall, a rail or rocks line its top, and the water
 * is too deep to wade. The surface is within 0.6 m of the town's level, which is what water-beds takes for open water
 * over a basin the district carved itself. */
export const HARBOURFRONT_BANK = { run: 3, surface: -.55, bed: -2 };

const inside = (outline: readonly PlanPoint[], x: number, z: number) => {
  let hit = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const a = outline[i], b = outline[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit; }
  return hit;
};
export const insideHarbourfrontWater = (x: number, z: number) => inside(HARBOURFRONT_HARBOUR, x, z);
/** How far a point is from the nearest bank's top. */
export const shoreDistance = (x: number, z: number) => {
  let best = Infinity;
  for (let i = 1; i < HARBOURFRONT_SHORE.length; i++) {
    const [ax, az] = HARBOURFRONT_SHORE[i - 1], [bx, bz] = HARBOURFRONT_SHORE[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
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

/** The ways out over the water: level decks along z, cut out of the water's collision exactly. */
export interface HarbourfrontDeck { id: string; name: string; at: number; from: number; to: number; width: number; kind: 'boardwalk' | 'jetty' | 'pontoon' }
export const HARBOURFRONT_DECKS: readonly HarbourfrontDeck[] = [
  // The Sentosa Boardwalk, from VivoCity's promenade to the district's south edge and on (boardwalk-connection.ts).
  { id: 'boardwalk', name: 'Sentosa Boardwalk', at: 109, from: 130, to: 218, width: 14, kind: 'boardwalk' },
  // The ferry terminal's jetty, west of the cruise berth, where the Batam ferry lies.
  { id: 'ferry-jetty', name: 'Ferry jetty', at: -116, from: 130, to: 170, width: 8, kind: 'jetty' },
  // The marina's main pontoon, down the middle of Keppel Bay from its head.
  { id: 'marina-pontoon', name: 'Marina pontoon', at: -192, from: 96, to: 150, width: 4, kind: 'pontoon' },
];
export const deckRect = (b: HarbourfrontDeck): Rect => rect(b.at - b.width / 2, b.from, b.at + b.width / 2, b.to);

export const HARBOURFRONT_CLIP = { minX: -257, maxX: 257, minZ: -217, maxZ: 217 };
const cut = (rows: Rect[], hole: Rect) => rows.flatMap(row => row.maxZ <= hole.minZ || row.minZ >= hole.maxZ || row.maxX <= hole.minX || row.minX >= hole.maxX ? [row]
  : [...(row.minX < hole.minX - .3 ? [{ ...row, maxX: hole.minX }] : []), ...(row.maxX > hole.maxX + .3 ? [{ ...row, minX: hole.maxX }] : [])]);
/** Where nobody can walk because it is water: rows of rectangles, with the boardwalk, the jetty and the pontoon left
 * out of them. */
export function harbourfrontWaterRows(): Rect[] {
  let sea: Rect[] = waterRows(HARBOURFRONT_HARBOUR, 2, HARBOURFRONT_CLIP);
  for (const deck of HARBOURFRONT_DECKS) sea = cut(sea, deckRect(deck));
  return sea;
}
/** The harbour as bands of `step` metres from north to south, each `[x, z, width, depth]`: how the map draws it. */
export function harbourfrontWaterBands(step: number): [number, number, number, number][] {
  return waterRows(HARBOURFRONT_HARBOUR, step, HARBOURFRONT_CLIP).map(row => [row.minX, row.minZ, r1(row.maxX - row.minX), step]);
}

/** The land: the whole district, with the harbour left out of its south side. */
export const HARBOURFRONT_LAND: readonly PlanPoint[] = [[-320, -270], [320, -270], [320, 240], ...[...HARBOURFRONT_SHORE].reverse(), [-320, 240]];

// The West Coast Highway. Its viaduct runs straight across the district along the north side of Telok Blangah Road.
export const HARBOURFRONT_VIADUCT = { z: -31, half: 6, deck: 12.6, from: -276, to: 276 };
/** The cable car, from Mount Faber (beyond the north-west corner) over the lookout on the hill's shoulder, through its
 * station in HarbourFront Tower Two, over the cruise berth to a pylon in the harbour and on to Sentosa. `cableX` gives
 * the one straight line's `x` at a given `z`. */
export const HARBOURFRONT_CABLE = { station: { x: -130, z: 52, y: 46 }, slope: .42, peak: { z: -290, y: 66 }, pylon: { z: 200, y: 50 }, far: { z: STRAIT_CABLE.imbiah.z, y: STRAIT_CABLE.imbiah.y } };
export const cableX = (z: number) => {
  const { station, slope, pylon, far } = HARBOURFRONT_CABLE, straight = (at: number) => station.x + (at - station.z) * slope;
  // The last length turns a little at the pylon, to Imbiah's station.
  return z <= pylon.z ? straight(z) : straight(pylon.z) + (STRAIT_CABLE.imbiah.x - straight(pylon.z)) * (z - pylon.z) / (far.z - pylon.z);
};
/** The Sentosa Express: a monorail beam from its station on VivoCity's roof, out over the promenade and south across
 * the harbour, east of the boardwalk. Nobody rides it. */
export const HARBOURFRONT_MONORAIL: readonly PlanPoint[] = [[97, 80], [97, 100], [106, 118], [121, 134], [123, 160], [HARBOURFRONT_RAIL_END.x, HARBOURFRONT_RAIL_END.z]];

// The waterfront.
/** VivoCity: two galleries of shops round an open court, and the Sky Park on its roof. */
export const HARBOURFRONT_MALL = rect(8, 10, 104, 102);
export const HARBOURFRONT_MALL_RING = 15;
export const HARBOURFRONT_MALL_FLOORS = [6, 12] as const;
export const HARBOURFRONT_MALL_ROOF = 18;
/** HarbourFront Centre: the ferry terminal's mall, four blocks of shops under one roof with an arcade through it each way. */
export const HARBOURFRONT_CENTRE = rect(-82, 4, -30, 60);
/** The Singapore Cruise Centre's departure hall, open at the ground under its vaults. */
export const HARBOURFRONT_CRUISE_HALL = rect(-98, 82, -30, 114);
/** The liner at the cruise berth. */
export const HARBOURFRONT_LINER = { x: -46, z: 151, long: 100, wide: 24 };
export const HARBOURFRONT_TOWERS: readonly { id: string; name: string; lot: Rect; height: number }[] = [
  { id: 'keppel-bay-tower', name: 'KEPPEL BAY TOWER', lot: rect(-142, 2, -120, 26), height: 60 },
  { id: 'tower-one', name: 'HARBOURFRONT TOWER ONE', lot: rect(-112, 2, -90, 26), height: 70 },
  { id: 'tower-two', name: 'HARBOURFRONT TOWER TWO', lot: rect(-142, 40, -118, 64), height: 56 },
];
export const HARBOURFRONT_MARITIME_SQUARE = rect(-114, 30, -88, 64);
/** Caribbean at Keppel Bay: two low blocks of flats on the marina's east bank. */
export const HARBOURFRONT_CARIBBEAN: readonly Rect[] = [rect(-152, 72, -130, 94), rect(-152, 104, -130, 126)];
/** Reflections at Keppel Bay: three towers that lean, on the marina's west bank. */
export const HARBOURFRONT_REFLECTIONS: readonly { lot: Rect; height: number; lean: number }[] = [
  { lot: rect(-250, 86, -234, 102), height: 64, lean: 1 }, { lot: rect(-252, 124, -236, 140), height: 76, lean: -1 }, { lot: rect(-250, 164, -234, 180), height: 56, lean: 1 },
];
export const HARBOURFRONT_CLUBHOUSE = rect(-204, 74, -178, 88);
/** Masjid Temenggong Daeng Ibrahim, on the green south of Telok Blangah Road. */
export const HARBOURFRONT_MOSQUE = rect(-236, 8, -208, 32);
export const HARBOURFRONT_GREEN = rect(-248, -2, -164, 54);
// Seah Im, north of the viaduct.
export const HARBOURFRONT_FOOD_CENTRE = rect(0, -90, 36, -54);
export const HARBOURFRONT_INTERCHANGE = rect(64, -88, 120, -52);
/** HarbourFront station is underground: an entrance on VivoCity's forecourt and one at Seah Im stand for it. */
export const HARBOURFRONT_MRT: readonly { id: string; lot: Rect; door: 'x' | 'z' }[] = [
  { id: 'exit-vivocity', lot: rect(62, -1, 76, 7), door: 'z' },
  { id: 'exit-seah-im', lot: rect(14, -50, 28, -41), door: 'z' },
];
/** Keppel Distripark: two warehouses with loading bays on Telok Blangah Road's side. */
export const HARBOURFRONT_WAREHOUSES: readonly Rect[] = [rect(140, -102, 196, -64), rect(206, -104, 250, -66)];
// East of Sentosa Gateway.
/** The gateway lawn, which carries the practice range, shooting west. */
export const HARBOURFRONT_FIELD = rect(150, 2, 246, 58);
export const HARBOURFRONT_RANGE = { x: 232, z: 30 };
export const HARBOURFRONT_ST_JAMES = rect(156, 72, 212, 106);
export const HARBOURFRONT_TERMINAL_OFFICE = rect(226, 70, 250, 104);
/** Keppel wharf: the apron, the rails the two gantries stand on and the container yard behind them. */
export const HARBOURFRONT_WHARF = rect(158, 132, 258, 240);
export const HARBOURFRONT_CRANES = { x: 180, zs: [160, 190] as const, legX: 13, legZ: 11 };
export const HARBOURFRONT_SHIP = { x: 143, z: 200, long: 96, wide: 22 };

/** The courts between the flats: a playground on rubber, a fitness corner beside it and hedges on two sides. */
export const HARBOURFRONT_COURTS: readonly PlanPoint[] = [[-18, -90], [62, -156], [-164, -190]];

/** Paved ground. The district is grass from edge to edge under all of it (LEVEL-DESIGN principle 28). */
export const HARBOURFRONT_AREAS: readonly PlanArea[] = [
  { id: 'vivocity-floor', kind: 'plaza', name: 'VivoCity', smooth: false, outline: box(-4, -2, 122, 108) },
  { id: 'vivocity-promenade', kind: 'plaza', name: 'VivoCity promenade', smooth: false, outline: [[-4, 108], [122, 108], [122, 130.5], [118, 132], [100, 133.2], [86, 138], [56, 141], [26, 138], [10, 134], [-4, 133]] },
  { id: 'cruise-quay', kind: 'plaza', name: 'Cruise Bay promenade', smooth: false, outline: [[-158, 120], [-4, 120], [-4, 133], [-140, 133], [-153, 134], [-158, 132]] },
  { id: 'harbourfront-precinct', kind: 'plaza', name: 'HarbourFront Centre', smooth: false, outline: box(-146, -2, -26, 68) },
  { id: 'cruise-forecourt', kind: 'plaza', name: 'Cruise Centre', smooth: false, outline: box(-126, 68, -26, 120) },
  { id: 'marina-terrace', kind: 'plaza', name: 'Marina at Keppel Bay', smooth: false, outline: box(-208, 72, -174, 94) },
  ...[94, 132, 172].map((z, i) => ({ id: `reflections-court-${i + 1}`, kind: 'plaza' as const, smooth: false, outline: box(-254, z - 12, -228, z + 12) })),
  { id: 'mosque-court', kind: 'plaza', name: 'Masjid Temenggong Daeng Ibrahim', smooth: false, outline: box(-240, 4, -200, 38) },
  { id: 'ridge-foot', kind: 'plaza', name: 'Marang Trail', smooth: false, outline: box(-196, -30, -174, -20) },
  { id: 'seah-im-floor', kind: 'plaza', name: 'Seah Im Food Centre', smooth: false, outline: box(-4, -94, 40, -38) },
  { id: 'interchange-floor', kind: 'plaza', name: 'HarbourFront bus interchange', smooth: false, outline: box(60, -92, 124, -46) },
  { id: 'distripark-apron', kind: 'plaza', name: 'Keppel Distripark', smooth: false, outline: box(136, -106, 254, -44) },
  { id: 'st-james-forecourt', kind: 'plaza', name: 'St James Power Station', smooth: false, outline: box(142, 66, 254, 124) },
  { id: 'wharf-apron', kind: 'plaza', name: 'Keppel wharf', smooth: false, outline: [[160, 124], [258, 124], [258, 239], [158.2, 239], [158.2, 152], [157.4, 138]] },
  { id: 'faber-gate', kind: 'plaza', name: 'Mount Faber Road', smooth: false, outline: box(4, -206, 22, -190) },
];

export const HARBOURFRONT_STREETS: readonly PlanStreet[] = [
  { id: 'telok-blangah-road', name: 'Telok Blangah Road', kind: 'road', width: 10, path: [[-285, -10], [-222, -11], [-150, -14], [-80, -17], [-10, -15], [50, -11], [130, -14], [190, -17], [240, -13], [285, -12]] },
  { id: 'telok-blangah-heights', name: 'Telok Blangah Heights', kind: 'road', width: 8, path: [[-285, -176], [-222, -172], [-164, -164], [-110, -166], [-56, -174], [0, -164]] },
  { id: 'telok-blangah-drive', name: 'Telok Blangah Drive', kind: 'road', width: 8, path: [[-80, -17], [-84, -52], [-98, -96], [-104, -136], [-110, -166]] },
  { id: 'seah-im-road', name: 'Seah Im Road', kind: 'road', width: 8, path: [[50, -11], [46, -50], [54, -92], [86, -120], [140, -128], [196, -118], [244, -124], [285, -126]] },
  { id: 'mount-faber-road', name: 'Mount Faber Road', kind: 'road', width: 8, path: [[54, -92], [30, -126], [0, -164], [-9, -184], [-15.5, -197], [-17, -204.5], [-17, -212], [-17, -219], [-17, -245]] },
  { id: 'harbourfront-place', name: 'HarbourFront Place', kind: 'road', width: 8, path: [[-10, -15], [-12, 22], [-18, 58], [-14, 96]] },
  { id: 'harbourfront-avenue', name: 'HarbourFront Avenue', kind: 'road', width: 8, path: [[-150, -14], [-156, 20], [-172, 48], [-204, 64], [-244, 70], [-285, 72]] },
  { id: 'sentosa-gateway', name: 'Sentosa Gateway', kind: 'road', width: 8, path: [[130, -14], [134, 26], [130, 68], [132, 110]] },
  // Keppel Bay: the promenade round the marina, from the Reflections towers to the cruise quay.
  { id: 'marina-promenade', name: 'Keppel Bay promenade', kind: 'walk', width: 4, path: [[-223, 206], [-222, 160], [-223, 124], [-221, 104], [-211, 94], [-192, 91.5], [-176, 93], [-164, 101], [-161, 116], [-160, 127]] },
  { id: 'reflections-walk', kind: 'walk', width: 3, path: [[-230, 77], [-229, 100], [-223, 112]] },
  // Mount Faber: the way under the viaduct to the foot of the stair, and the park connector round the hill's east foot.
  { id: 'marang-trail', name: 'Marang Trail', kind: 'walk', width: 5, smooth: false, path: [[-185, -20], [-185, -30]] },
  { id: 'faber-connector', name: 'Park connector', kind: 'walk', width: 3, path: [[-146, -24], [-147, -60], [-149, -110], [-146, -144], [-150, -157]] },
  { id: 'green-walk', kind: 'walk', width: 3, path: [[-176, -4], [-186, 20], [-194, 42], [-198, 54]] },
  { id: 'seah-im-walk', kind: 'walk', width: 4, smooth: false, path: [[26, -20], [26, -38]] },
  { id: 'gateway-walk', kind: 'walk', width: 4, path: [[139, 62], [170, 64], [210, 62], [252, 64]] },
  { id: 'faber-gate-walk', kind: 'walk', width: 3, path: [[-8, -196], [4, -197]] },
  // The precincts' covered walks.
  { id: 'linkway-drive', kind: 'walk', width: 3, path: [[-33, -25], [-31, -44], [-30, -54]] },
  { id: 'linkway-heights', kind: 'walk', width: 3, path: [[-107, -173], [-108, -186]] },
  { id: 'linkway-purmei', kind: 'walk', width: 3, path: [[96, -129], [97, -146]] },
];

/** The roads a map, the lamps and the cars follow. A car cannot stand on the district's edge, so lines stop short of it. */
export const HARBOURFRONT_MAP_ROADS = HARBOURFRONT_STREETS.filter(street => street.kind === 'road')
  .map(street => ({ points: planPath(street, 3)
    .map(([x, z]) => ({ x: Math.round(Math.max(-247, Math.min(247, x)) * 10) / 10, z: Math.round(Math.max(-207, Math.min(207, z)) * 10) / 10 }))
    .filter((point, i, all) => !i || point.x !== all[i - 1].x || point.z !== all[i - 1].z) }));

/** A block of flats: its middle, its long side, its depth, its turn in degrees off the x axis (clockwise on the map)
 * and how many metres of flat stand over the void deck. */
export interface HarbourfrontSlab { id: string; x: number; z: number; long: number; deep: number; turn: number; height: number; number: number }
const slabs: readonly (readonly [string, number, number, number, number, number, number])[] = [
  // Telok Blangah Heights, along the north edge.
  ['th-a', -222, -198, 44, 13, 3, 36], ['th-b', -108, -197, 44, 13, 2, 39], ['th-c', -54, -200, 36, 13, 6, 45],
  // Telok Blangah Drive, between the hill and Seah Im.
  ['tw-a', -130, -68, 38, 13, 88, 30], ['tw-b', -132, -120, 36, 13, 94, 33],
  ['td-a', -42, -68, 44, 13, -4, 39], ['td-b', -52, -116, 40, 13, 8, 42], ['td-c', -34, -146, 40, 13, -6, 36], ['td-d', 2, -116, 32, 13, 84, 42],
  // Bukit Purmei, north of Seah Im Road.
  ['bp-a', 42, -192, 40, 13, -6, 42], ['bp-b', 104, -158, 44, 13, 5, 39], ['bp-c', 158, -170, 40, 13, -8, 45], ['bp-d', 212, -152, 40, 13, 3, 36], ['bp-e', 234, -192, 34, 13, 90, 39],
];
export const HARBOURFRONT_SLABS: readonly HarbourfrontSlab[] = slabs.map(([id, x, z, long, deep, turn, height], i) => ({ id, x, z, long, deep, turn, height, number: 41 + i * 7 }));
/** The void deck's height, and where things stand at the foot of every slab, along its length from the middle. */
export const HARBOURFRONT_SLAB_FOOT = { deck: 3.4, shopFrom: 8, lobby: [-1.5, 3.5] as const };

/**
 * How each road's edges are finished (kerbed-streets), within the plan's three metres of pavement. Telok Blangah Road
 * is the arterial under the highway: grey kerbs, a grass verge and a concrete path, as the road behind the malls had
 * before the rebuild. HarbourFront Place, between the mall and the ferry terminal, has kerbs painted black and white,
 * a clipped hedge in the verge and granite pavers, as the quay street had. Sentosa Gateway has painted kerbs and
 * pavers with no verge, as the waterfront road had; Seah Im Road past the food centre and the bus interchange has
 * painted kerbs and a concrete path, as the depot road had. HarbourFront Avenue to Keppel Bay, and the three roads
 * among the flats and up the hill, have grey kerbs, a grass verge and a concrete path.
 */
const FINISH: Record<string, HeartlandFinish> = {
  'telok-blangah-road': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'telok-blangah-heights': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'telok-blangah-drive': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'seah-im-road': { kerb: 'painted', verge: 'none', footway: 'concrete' },
  'mount-faber-road': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete', outs: [roadOut('harbourfront-to-queenstown')] },
  'harbourfront-place': { kerb: 'painted', verge: 'hedge', vergeWidth: 1.2, footway: 'pavers' },
  'harbourfront-avenue': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'sentosa-gateway': { kerb: 'painted', verge: 'none', footway: 'pavers' },
};
/** The roads at street level: carriageways a kerb below the pavements, and the zebras where the walks, the squares,
 * the station's entrances and the precincts' covered walks meet a road. */
export const HARBOURFRONT_KERBED: KerbedStreets = heartlandStreets(HARBOURFRONT_STREETS, FINISH, [
  ['telok-blangah-road', -185, -12], ['telok-blangah-road', -116, -15], ['telok-blangah-road', -33, -16], ['telok-blangah-road', 26, -13], ['telok-blangah-road', 96, -13], ['telok-blangah-road', 164, -16], ['telok-blangah-road', 224, -14],
  ['telok-blangah-heights', -196, -169], ['telok-blangah-heights', -72, -172], ['telok-blangah-heights', -26, -170],
  ['telok-blangah-drive', -86, -60], ['telok-blangah-drive', -102, -124],
  ['seah-im-road', 49, -70], ['seah-im-road', 97, -123], ['seah-im-road', 172, -123], ['seah-im-road', 226, -121],
  ['mount-faber-road', 40, -112], ['mount-faber-road', -5, -186],
  ['harbourfront-place', -11, 6], ['harbourfront-place', -17, 50], ['harbourfront-place', -16, 82],
  ['harbourfront-avenue', -153, 6], ['harbourfront-avenue', -202, 63], ['harbourfront-avenue', -230, 68],
  ['sentosa-gateway', 133, 8], ['sentosa-gateway', 131, 62], ['sentosa-gateway', 131, 94],
]);
/** The land the streets are cut out of: the harbour is left out of it. */
export const HARBOURFRONT_STREET_LAND: readonly PlanPoint[] = HARBOURFRONT_LAND;
