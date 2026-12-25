/** Jurong Lake's lake, islands, streets, open ground, blocks of flats and landmark lots as built, from the
 * `lake-town` plan (src/plans/jurong-lake-town.ts, built on the owner's advance approval of 2026-12-16). The scene
 * lays these out and the map draws them; the plan file is the proposal and is not read by the game, so a later
 * change to the drawing does not move a built street. Where the build departs from the drawing is listed in
 * docs/JURONG-LAKE.md, "The lake-town plan, as built". North is -z: the MRT viaduct runs along the north. */
import { planOutline, planPath, type PlanArea, type PlanPoint, type PlanStreet } from './level-plan';
import type { KerbedStreets } from './kerbed-streets';
import { heartlandStreets, withoutWater, type HeartlandFinish } from './heartland-streets';
import { roadOut } from './roads-out';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }
const rect = (minX: number, minZ: number, maxX: number, maxZ: number): Rect => ({ minX, maxX, minZ, maxZ });
const r1 = (n: number) => Math.round(n * 10) / 10;
const rounded = (points: readonly PlanPoint[]): PlanPoint[] => points.map(([x, z]) => [r1(x), r1(z)] as const);

// The lake. Its outline is the top of the bank, clockwise from the north-west: a long lake running north to south,
// with a bay on the east shore where the garden's entrance is and a cove in the west that the boardwalk crosses.
const LAKE_POINTS: readonly PlanPoint[] = [[-150, -98], [-115, -106], [-80, -104], [-48, -94], [-28, -76], [-18, -50], [-22, -22], [-15, 8], [-20, 40], [-24, 72], [-19, 104], [-24, 134], [-38, 158],
  [-62, 172], [-96, 177], [-130, 170], [-158, 152], [-171, 124], [-165, 98], [-176, 80], [-188, 52], [-186, 22], [-170, -4], [-177, -30], [-172, -60], [-165, -84]];
export const JURONG_LAKE_OUTLINE: readonly PlanPoint[] = rounded(planOutline({ outline: LAKE_POINTS }, 5));
/** The Chinese Garden's island, in the north of the lake, and the Japanese Garden's south of it. */
export const JURONG_CHINESE_ISLAND: readonly PlanPoint[] = rounded(planOutline({ outline: [[-100, -84], [-76, -76], [-62, -54], [-58, -24], [-64, 6], [-74, 30], [-94, 40], [-116, 36], [-132, 14], [-138, -18], [-134, -50], [-122, -74]] }, 5));
export const JURONG_JAPANESE_ISLAND: readonly PlanPoint[] = rounded(planOutline({ outline: [[-100, 62], [-78, 68], [-66, 88], [-68, 112], [-80, 132], [-102, 140], [-124, 134], [-136, 114], [-138, 90], [-126, 70]] }, 5));
export const JURONG_ISLANDS = [JURONG_CHINESE_ISLAND, JURONG_JAPANESE_ISLAND] as const;
/** The koi pond in the Japanese Garden: a small pool inside a stone kerb. */
export const JURONG_KOI_POND = { x: -88, z: 104, radius: 8 };
export const JURONG_KOI_POND_OUTLINE: readonly PlanPoint[] = Array.from({ length: 16 }, (_, i) => [r1(JURONG_KOI_POND.x + Math.cos(i / 16 * Math.PI * 2) * JURONG_KOI_POND.radius * .8), r1(JURONG_KOI_POND.z + Math.sin(i / 16 * Math.PI * 2) * JURONG_KOI_POND.radius)] as const);
/** The lake's banks: how far the bank runs out from its top to the water's edge, where the water stands below the
 * town and how deep the bed lies. Nobody goes down the bank: rocks line its top, and the water is too deep to wade.
 * The surface is within 0.6 m of the town's level, which is what water-beds takes for open water over a basin the
 * district carved itself. */
export const JURONG_BANK = { run: 3, surface: -.55, bed: -2, promenade: 5 };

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
export const insideJurongLake = (x: number, z: number) => inside(JURONG_LAKE_OUTLINE, x, z) && !JURONG_ISLANDS.some(island => inside(island, x, z));
export const insideJurongWater = (x: number, z: number) => insideJurongLake(x, z) || inside(JURONG_KOI_POND_OUTLINE, x, z);
export const onJurongIsland = (x: number, z: number) => JURONG_ISLANDS.some(island => inside(island, x, z));
/** How far a point is from the nearest bank's top, of the lake or of an island. */
export const shoreDistance = (x: number, z: number) => Math.min(ringDistance(JURONG_LAKE_OUTLINE, x, z), ...JURONG_ISLANDS.map(island => ringDistance(island, x, z)));
const ringArea = (ring: readonly PlanPoint[]) => ring.reduce((sum, [x, z], i) => { const [nx, nz] = ring[(i + 1) % ring.length]; return sum + x * nz - nx * z; }, 0);
/** A closed outline set off by `d` metres: positive is outwards. */
export function offsetRing(ring: readonly PlanPoint[], d: number): PlanPoint[] {
  const turn = Math.sign(ringArea(ring)) || 1, n = ring.length;
  return ring.map(([x, z], i) => {
    const [ax, az] = ring[(i - 1 + n) % n], [bx, bz] = ring[(i + 1) % n], length = Math.hypot(bx - ax, bz - az) || 1;
    return [r1(x + (bz - az) / length * d * turn), r1(z - (bx - ax) / length * d * turn)] as const;
  });
}

/** The ways over the water. A level deck runs along one axis and is cut out of the water's collision exactly; the
 * White Rainbow Bridge rises over the water and keeps it under it. */
export interface JurongBridge { id: string; name: string; axis: 'x' | 'z'; at: number; from: number; to: number; width: number; kind: 'stone' | 'arch' | 'timber' | 'boardwalk' | 'jetty' }
export const JURONG_BRIDGES: readonly JurongBridge[] = [
  // From the north shore to the pagoda's end of the Chinese Garden.
  { id: 'north', name: 'Pagoda Bridge', axis: 'z', at: -100, from: -110, to: -80, width: 6, kind: 'stone' },
  // The thirteen-arch stone bridge from the east shore's entrance to the Chinese Garden's main arch.
  { id: 'white-rainbow', name: 'White Rainbow Bridge', axis: 'x', at: -30, from: -66, to: -10, width: 6, kind: 'arch' },
  // Between the two gardens.
  { id: 'double-beauty', name: 'Bridge of Double Beauty', axis: 'z', at: -96, from: 36, to: 66, width: 6, kind: 'stone' },
  // From the Japanese Garden to the west shore.
  { id: 'japanese', name: 'Japanese Garden bridge', axis: 'x', at: 103, from: -172, to: -132, width: 6, kind: 'timber' },
  // Rasau Walk: the boardwalk across the west shore's cove.
  { id: 'rasau', name: 'Rasau Walk', axis: 'z', at: -171, from: -8, to: 92, width: 6, kind: 'boardwalk' },
  // The water sports centre's jetty, out from the south shore.
  { id: 'jetty', name: 'Water sports jetty', axis: 'z', at: -120, from: 150, to: 178, width: 4, kind: 'jetty' },
];
export const bridgeRect = (b: JurongBridge): Rect => b.axis === 'z' ? rect(b.at - b.width / 2, b.from, b.at + b.width / 2, b.to) : rect(b.from, b.at - b.width / 2, b.to, b.at + b.width / 2);
/** How high the White Rainbow Bridge's deck stands, and how long each ramp is. */
export const JURONG_ARCH = { rise: 3, run: 12 };

export const JURONG_CLIP = { minX: -271, maxX: 271, minZ: -231, maxZ: 231 };
const cut = (rows: Rect[], hole: Rect) => rows.flatMap(row => row.maxZ <= hole.minZ || row.minZ >= hole.maxZ || row.maxX <= hole.minX || row.minX >= hole.maxX ? [row]
  : [...(row.minX < hole.minX - .3 ? [{ ...row, maxX: hole.minX }] : []), ...(row.maxX > hole.maxX + .3 ? [{ ...row, minX: hole.maxX }] : [])]);
/** Rows of rectangles that fill the water of several outlines at once: a row crosses the lake's edge and an island's. */
function rowsOf(rings: readonly (readonly PlanPoint[])[], step = 2): Rect[] {
  const rows: Rect[] = [], all = rings.flat();
  const minZ = Math.min(...all.map(p => p[1])), maxZ = Math.max(...all.map(p => p[1]));
  for (let z = Math.floor(minZ / step) * step; z < maxZ; z += step) {
    const mid = z + step / 2, crossings: number[] = [];
    for (const ring of rings) ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if (a[1] > mid !== b[1] > mid) crossings.push(a[0] + (b[0] - a[0]) * (mid - a[1]) / (b[1] - a[1])); });
    crossings.sort((a, b) => a - b);
    for (let i = 0; i + 1 < crossings.length; i += 2) if (crossings[i + 1] - crossings[i] > .5) rows.push(rect(r1(crossings[i]), z, r1(crossings[i + 1]), z + step));
  }
  return rows;
}
/** An outline as bands of `step` metres from north to south, each `[x, z, width, depth]`: how the map draws the lake. */
export function jurongLakeBands(outline: readonly PlanPoint[], step: number): [number, number, number, number][] {
  return rowsOf([outline], step).map(row => [row.minX, row.minZ, r1(row.maxX - row.minX), step]);
}
/** Where nobody can walk because it is water: rows of rectangles, with the level decks left out of them. */
export function jurongWaterRows(): Rect[] {
  let lake = rowsOf([JURONG_LAKE_OUTLINE, ...JURONG_ISLANDS]);
  for (const b of JURONG_BRIDGES) if (b.kind !== 'arch') lake = cut(lake, bridgeRect(b));
  return [...lake, ...rowsOf([JURONG_KOI_POND_OUTLINE])];
}

/** The land: the whole district, with the lake a hole in it and the two islands standing in the hole. */
export const JURONG_LAND: readonly PlanPoint[] = [[-320, -280], [320, -280], [320, 280], [-320, 280]];

// The MRT. The East-West Line's viaduct runs straight along the north, with Lakeside station at its west end and
// Jurong East station by the malls.
export const JURONG_VIADUCT = { z: -128, half: 5.5, deck: 12.6, from: -276, to: 276 };
export const JURONG_LAKESIDE_STATION = { x: -182, name: 'LAKESIDE' };
export const JURONG_EAST_STATION = { x: 134, name: 'JURONG EAST' };

// The town centre, east of Jurong Town Hall Road.
/** Westgate and Jem: each two galleries of shops round an open court, either side of the station's plaza. */
export const JURONG_WESTGATE = rect(70, -112, 122, -52);
export const JURONG_JEM = rect(146, -112, 198, -52);
export const JURONG_MALL_RING = 11;
export const JURONG_MALL_FLOORS = [5, 10] as const;
export const JURONG_STATION_PLAZA = rect(122, -116, 146, -41);
export const JURONG_JCUBE = rect(104, -216, 164, -178);
export const JURONG_INTERCHANGE = rect(66, -16, 130, 18);
export const JURONG_IMM = rect(160, 42, 236, 110);
export const JURONG_TOWN_HALL = rect(74, 52, 132, 98);
/** The Science Centre on the east shore: its long hall, and the Omni-Theatre's drum north of it. */
export const JURONG_SCIENCE = rect(-4, 54, 32, 102);
/** The way through the hall at the ground, from the lake's side to the road's. */
export const JURONG_SCIENCE_WAY = { minZ: 72, maxZ: 84 };
export const JURONG_OMNI = { x: 14, z: 30, radius: 11 };
/** The garden's entrance on the east shore, at the foot of the White Rainbow Bridge. */
export const JURONG_ENTRANCE = rect(2, -44, 30, -16);

// The gardens.
export const JURONG_PAGODA = { x: -100, z: -58, half: 13 };
export const JURONG_MAIN_ARCH = { x: -84, z: -30 };
export const JURONG_BONSAI = rect(-123, -7, -97, 19);
export const JURONG_TEA_HOUSE = rect(-118, -24, -104, -12);
export const JURONG_TWIN_PAGODAS: readonly PlanPoint[] = [[-126, -44], [-130, -30]];
export const JURONG_STONE_BOAT = { x: -70, z: 6 };
export const JURONG_GUEST_HOUSE = rect(-124, 78, -106, 90);
export const JURONG_GRAVEL = rect(-122, 112, -100, 128);
// Lakeside Garden, on the west shore.
export const JURONG_PLAY = { x: -203, z: -78 };
export const JURONG_COVE = { x: -206, z: -30 };
export const JURONG_LONE_TREE = { x: -208, z: 50 };
export const JURONG_CAFE = rect(-212, 112, -194, 124);
export const JURONG_BOATHOUSE = rect(-150, 186, -108, 200);
/** The lawn on the south-east shore, which carries the practice range, shooting west. */
export const JURONG_SOUTH_LAWN = rect(-22, 126, 40, 208);
export const JURONG_RANGE = { x: 28, z: 168 };

/** The courts between the flats: a playground on rubber, a fitness corner beside it and hedges on two sides. */
export const JURONG_COURTS: readonly PlanPoint[] = [[110, 182], [205, 181], [-180, -190], [-30, -190]];

/** Paved ground. The district is grass from edge to edge under all of it (LEVEL-DESIGN principle 28). */
export const JURONG_AREAS: readonly PlanArea[] = [
  { id: 'station-plaza', kind: 'plaza', name: 'Jurong East station', smooth: false, outline: box(122, -116, 146, -41) },
  { id: 'westgate-floor', kind: 'plaza', name: 'Westgate', smooth: false, outline: box(68, -114, 122, -48) },
  { id: 'jem-floor', kind: 'plaza', name: 'Jem', smooth: false, outline: box(146, -114, 200, -48) },
  { id: 'jcube-apron', kind: 'plaza', name: 'JCube', smooth: false, outline: box(100, -218, 168, -168) },
  { id: 'interchange-floor', kind: 'plaza', name: 'Bus interchange', smooth: false, outline: box(62, -20, 134, 22) },
  { id: 'imm-apron', kind: 'plaza', name: 'IMM', smooth: false, outline: box(156, 36, 240, 114) },
  { id: 'town-hall-forecourt', kind: 'plaza', name: 'Jurong Town Hall', smooth: false, outline: box(68, 44, 140, 106) },
  { id: 'science-forecourt', kind: 'plaza', name: 'Science Centre', smooth: false, outline: box(-12, 18, 38, 106) },
  { id: 'entrance-plaza', kind: 'plaza', name: 'Chinese Garden entrance', smooth: false, outline: box(2, -44, 30, -16) },
  { id: 'lakeside-forecourt', kind: 'plaza', name: 'Lakeside station', smooth: false, outline: box(-206, -122, -158, -104) },
  { id: 'pagoda-terrace', kind: 'plaza', name: 'Cloud Pagoda', smooth: false, outline: box(-116, -72, -84, -44) },
  { id: 'bonsai-court', kind: 'plaza', name: 'Bonsai garden', smooth: false, outline: box(-123, -7, -97, 19) },
  { id: 'gravel-garden', kind: 'plaza', name: 'Raked gravel garden', smooth: false, outline: box(-122, 112, -100, 128) },
  { id: 'cafe-terrace', kind: 'plaza', smooth: false, outline: box(-216, 108, -190, 128) },
  { id: 'boathouse-apron', kind: 'plaza', name: 'Water sports centre', smooth: false, outline: box(-154, 180, -104, 204) },
];

const promenade = offsetRing(JURONG_LAKE_OUTLINE, JURONG_BANK.promenade / 2 + 1.2);
export const JURONG_STREETS: readonly PlanStreet[] = [
  { id: 'boon-lay-way', name: 'Boon Lay Way', kind: 'road', width: 10, path: [[-302, -160], [-274, -160], [-267, -160], [-260, -160], [-252, -158.5], [-233, -152.5], [-200, -154], [-150, -160], [-100, -158], [-50, -150], [0, -148], [50, -152], [100, -158], [150, -160], [200, -154], [245, -150], [285, -150]] },
  { id: 'yuan-ching-road', name: 'Yuan Ching Road', kind: 'road', width: 8, path: [[-226, -153], [-228, -110], [-224, -60], [-230, -10], [-234, 40], [-228, 90], [-222, 140], [-226, 190], [-228, 245]] },
  { id: 'jurong-town-hall-road', name: 'Jurong Town Hall Road', kind: 'road', width: 10, path: [[52, -245], [50, -200], [48, -152], [52, -100], [58, -50], [54, 0], [48, 50], [52, 100], [58, 150], [54, 200], [52, 245]] },
  { id: 'jurong-gateway-road', name: 'Jurong Gateway Road', kind: 'road', width: 8, path: [[56, -30], [100, -34], [150, -32], [200, -18], [226, 0], [243, 11.6], [254, 16], [260, 16], [263, 16], [267, 16], [274, 16], [300, 16]] },
  { id: 'jurong-east-street-21', name: 'Jurong East Street 21', kind: 'road', width: 8, path: [[55, 128], [100, 124], [150, 128], [200, 134], [245, 130], [285, 130]] },
  { id: 'lake-promenade', kind: 'walk', width: JURONG_BANK.promenade, smooth: false, path: [...promenade, promenade[0]] },
  { id: 'viaduct-walk', name: 'Park connector', kind: 'walk', width: 4, path: [[-220, -116], [-160, -114], [-100, -116], [-40, -113], [10, -114], [42, -112]] },
  { id: 'garden-walk-west', name: 'Lakeside Garden walk', kind: 'walk', width: 4, path: [[-196, -106], [-200, -70], [-196, -30], [-206, 10], [-204, 60], [-190, 98], [-182, 136], [-174, 166]] },
  { id: 'rasau-landing-north', kind: 'walk', width: 4, path: [[-171, -8], [-178, -16], [-192, -22]] },
  { id: 'rasau-landing-south', kind: 'walk', width: 4, path: [[-171, 92], [-176, 98], [-187, 100]] },
  { id: 'japanese-landing', kind: 'walk', width: 4, path: [[-172, 103], [-180, 104], [-188, 104]] },
  { id: 'play-walk', kind: 'walk', width: 3, path: [[-220, -78], [-210, -80], [-200, -70]] },
  { id: 'cafe-walk', kind: 'walk', width: 3, path: [[-218, 118], [-214, 118]] },
  { id: 'north-landing', kind: 'walk', width: 5, path: [[-100, -110], [-100, -116]] },
  // The Chinese Garden's paths: the reviewed asphalt walk down its middle, and the walks round each side.
  { id: 'chinese-main', name: 'Chinese Garden walk', kind: 'walk', width: 5, path: [[-100, -80], [-100, -72]] },
  { id: 'chinese-spine', kind: 'walk', width: 5, path: [[-100, -44], [-98, -30], [-86, -18], [-80, 0], [-82, 20], [-94, 36]] },
  { id: 'chinese-arch-walk', kind: 'walk', width: 6, path: [[-78, -30], [-98, -30]] },
  { id: 'chinese-west', kind: 'walk', width: 3, path: [[-112, -44], [-122, -36], [-126.5, -14], [-127, 10], [-118, 28], [-98, 34]] },
  { id: 'chinese-east', kind: 'walk', width: 3, path: [[-88, -44], [-72, -46], [-66, -30]] },
  // The Japanese Garden's.
  { id: 'japanese-spine', kind: 'walk', width: 4, path: [[-96, 66], [-98, 80], [-104, 96], [-116, 103], [-132, 103]] },
  { id: 'japanese-loop', kind: 'walk', width: 3, path: [[-98, 80], [-78, 86], [-74, 106], [-82, 124], [-98, 132], [-116, 132], [-128, 120], [-128, 104]] },
  { id: 'entrance-walk', kind: 'walk', width: 5, path: [[43, -84], [34, -64], [28, -44]] },
  { id: 'science-walk', kind: 'walk', width: 4, path: [[-13, 28], [-8, 26]] },
  { id: 'science-road-walk', kind: 'walk', width: 4, path: [[38, 24], [44, 22]] },
  { id: 'j-walk', name: 'J-Walk', kind: 'walk', width: 5, path: [[138, -25], [142, 0], [146, 24], [158, 38]] },
  { id: 'interchange-walk', kind: 'walk', width: 4, path: [[100, 22], [102, 34], [100, 44]] },
  { id: 'town-hall-walk', kind: 'walk', width: 4, path: [[128, 106], [131, 118]] },
  { id: 'imm-walk', kind: 'walk', width: 4, path: [[234, 114], [236, 123]] },
  { id: 'jcube-walk', kind: 'walk', width: 5, path: [[134, -168], [134, -165]] },
  { id: 'south-lawn-walk', kind: 'walk', width: 4, path: [[-16, 150], [10, 146], [34, 150], [47, 148]] },
  { id: 'west-blocks-walk', kind: 'walk', width: 3, path: [[-240, -40], [-244, 30], [-241, 70]] },
  { id: 'linkway-se', kind: 'walk', width: 3, path: [[132, 140], [134, 160], [130, 176], [128, 198]] },
  { id: 'linkway-se-east', kind: 'walk', width: 3, path: [[236, 140], [234, 165], [230, 196]] },
  { id: 'linkway-nw', kind: 'walk', width: 3, path: [[-186, -166], [-198, -176], [-199, -190], [-198, -198]] },
  { id: 'linkway-n', kind: 'walk', width: 3, path: [[-12, -158], [-10, -176], [-10, -198]] },
  { id: 'linkway-ne', kind: 'walk', width: 3, path: [[172, -166], [170, -190], [178, -204]] },
];

/** The roads a map, the lamps and the cars follow. A car cannot stand on the district's edge, so lines stop short of it. */
export const JURONG_LAKE_MAP_ROADS = JURONG_STREETS.filter(street => street.kind === 'road')
  .map(street => ({ points: planPath(street, 3)
    .map(([x, z]) => ({ x: Math.round(Math.max(-262, Math.min(262, x)) * 10) / 10, z: Math.round(Math.max(-222, Math.min(222, z)) * 10) / 10 }))
    .filter((point, i, all) => !i || point.x !== all[i - 1].x || point.z !== all[i - 1].z) }));

/** A block of flats: its middle, its long side, its depth, its turn in degrees off the x axis (clockwise on the map)
 * and how many metres of flat stand over the void deck. */
export interface JurongSlab { id: string; x: number; z: number; long: number; deep: number; turn: number; height: number; number: number }
const slabs: readonly (readonly [string, number, number, number, number, number, number])[] = [
  // Lakeside's blocks, north of Boon Lay Way by the station.
  ['ls-front', -232, -186, 44, 13, 3, 36], ['ls-back', -166, -212, 50, 13, -3, 42], ['ls-east', -134, -186, 38, 13, 5, 33], ['ls-mid', -214, -213, 28, 13, 2, 39],
  // Boon Lay Way's middle blocks.
  ['bl-west', -76, -186, 48, 13, 4, 39], ['bl-back', -4, -211, 44, 13, -3, 45], ['bl-east', 14, -184, 32, 13, -5, 36],
  // Yuhua, north-east of the station.
  ['yh-jth', 78, -192, 40, 13, 90, 42], ['yh-front', 204, -184, 46, 13, -4, 36], ['yh-back', 214, -211, 44, 13, 3, 45], ['yh-east', 253, -190, 34, 13, 88, 39],
  // Taman Jurong's blocks along Yuan Ching Road, facing the lake.
  ['tj-north', -255, -86, 46, 13, 90, 36], ['tj-mid', -256, 14, 42, 13, 88, 42], ['tj-south', -254, 124, 46, 13, 92, 33], ['tj-far', -255, 196, 34, 13, 90, 39],
  // East of IMM, and the Street 21 precinct in the south-east.
  ['je-imm', 254, 72, 40, 13, 90, 39],
  ['se-front', 100, 160, 48, 13, 3, 42], ['se-back', 96, 206, 44, 13, -3, 36], ['se-mid', 152, 184, 36, 13, 90, 45],
  ['se-east', 200, 158, 50, 13, -4, 39], ['se-far', 206, 206, 46, 13, 4, 42], ['se-edge', 252, 184, 36, 13, 92, 36],
];
export const JURONG_SLABS: readonly JurongSlab[] = slabs.map(([id, x, z, long, deep, turn, height], i) => ({ id, x, z, long, deep, turn, height, number: 201 + i * 7 }));
/** The void deck's height, and where things stand at the foot of every slab, along its length from the middle. */
export const JURONG_SLAB_FOOT = { deck: 3.4, shopFrom: 8, lobby: [-1.5, 3.5] as const };

/**
 * How each road's edges are finished (kerbed-streets), within the plan's three metres of pavement. Jurong Town Hall
 * Road and Jurong Gateway Road are the town centre's: kerbs painted black and white, a clipped hedge in the verge
 * and granite pavers, as the road between the malls had before the rebuild. Boon Lay Way, under the viaduct's
 * shadow, and Yuan Ching Road along the gardens have grey kerbs, a grass verge and a concrete path. Jurong East
 * Street 21 is an estate road with the same.
 */
const FINISH: Record<string, HeartlandFinish> = {
  'boon-lay-way': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete', outs: [roadOut('jurong-lake-to-tuas')] },
  'yuan-ching-road': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'jurong-town-hall-road': { kerb: 'painted', verge: 'hedge', vergeWidth: 1.2, footway: 'pavers' },
  'jurong-gateway-road': { kerb: 'painted', verge: 'hedge', vergeWidth: 1.2, footway: 'pavers', outs: [roadOut('jurong-lake-to-queenstown')] },
  'jurong-east-street-21': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
};
/** The roads at street level: carriageways a kerb below the pavements, and the zebras where the stations' forecourts,
 * the garden's entrance, the Science Centre, the malls' plaza, the J-Walk and the precincts' walks meet a road. */
export const JURONG_LAKE_KERBED: KerbedStreets = heartlandStreets(JURONG_STREETS, FINISH, [
  ['boon-lay-way', -184, -156], ['boon-lay-way', -10, -149], ['boon-lay-way', 134, -159], ['boon-lay-way', 172, -157],
  ['yuan-ching-road', -224, -78], ['yuan-ching-road', -230, 118], ['yuan-ching-road', -229, -30],
  ['jurong-town-hall-road', 52, -86], ['jurong-town-hall-road', 51, 22], ['jurong-town-hall-road', 57, 148],
  ['jurong-gateway-road', 138, -32], ['jurong-gateway-road', 84, -33],
  ['jurong-east-street-21', 132, 126], ['jurong-east-street-21', 236, 131],
]);
/** The land the streets are cut out of: the lake and the koi pond are left out of it. */
export const JURONG_STREET_LAND: readonly PlanPoint[] = withoutWater(JURONG_LAND, [JURONG_LAKE_OUTLINE]);
