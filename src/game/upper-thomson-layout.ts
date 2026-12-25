/** Upper Thomson's reservoir, streets, trails, open ground, shop rows, houses, flats and landmark lots as built, from
 * the `road-and-reservoir` plan (src/plans/upper-thomson-road-and-reservoir.ts, built on the owner's advance approval
 * of 2026-12-16). The scene lays these out and the map draws them; the plan file is the proposal and is not read by
 * the game, so a later change to the drawing does not move a built street. Where the build departs from the drawing
 * is listed in docs/UPPER-THOMSON.md, "The plan, as built". North is -z: Upper Thomson Road runs from the north edge
 * to the south, the forest and Lower Peirce Reservoir are west of it and the flats east. */
import { planOutline, planPath, type PlanArea, type PlanPoint, type PlanStreet } from './level-plan';
import type { KerbedStreets } from './kerbed-streets';
import { heartlandStreets, withoutWater, type HeartlandFinish } from './heartland-streets';
import { roadOut } from './roads-out';
import { waterRows } from './yishun-layout';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }
const rect = (minX: number, minZ: number, maxX: number, maxZ: number): Rect => ({ minX, maxX, minZ, maxZ });
const r1 = (n: number) => Math.round(n * 10) / 10;
const rounded = (points: readonly PlanPoint[]): PlanPoint[] => points.map(([x, z]) => [r1(x), r1(z)] as const);

// Lower Peirce Reservoir, in the north-west: one sheet of water inside the forest, the town's bank along its south
// and east with the boardwalk, and the far bank a strip of forest against the district's edge.
const LAKE: readonly PlanPoint[] = [[-134, -196], [-140, -170], [-152, -150], [-168, -134], [-180, -116], [-190, -96], [-204, -80], [-222, -70], [-240, -72], [-250, -88],
  [-252, -112], [-246, -136], [-250, -160], [-248, -186], [-236, -204], [-214, -210], [-188, -206], [-164, -210], [-146, -208]];
/** The reservoir's outline along the top of its bank. */
export const UPPER_THOMSON_LAKE: readonly PlanPoint[] = rounded(planOutline({ outline: LAKE }, 3));
/** The bank: how far it runs out from its top to the water's edge, where the water stands below the town and how deep
 * the bed lies. Nobody goes down it: rocks line its top and the water is too deep to wade. The surface is within
 * 0.6 m of the town's level, which is what water-beds takes for open water over a basin the district carved itself. */
export const UPPER_THOMSON_BANK = { run: 3, surface: -.55, bed: -2 };
/** The freshwater marsh of Windsor Nature Park: a small pool beside the boardwalk, too small to go into. */
export const UPPER_THOMSON_MARSH = { x: -168, z: 86, rx: 9, rz: 6.5 };
export const UPPER_THOMSON_MARSH_OUTLINE: readonly PlanPoint[] = Array.from({ length: 18 }, (_, i) => [r1(UPPER_THOMSON_MARSH.x + Math.cos(i / 18 * Math.PI * 2) * UPPER_THOMSON_MARSH.rx * (1 + .12 * Math.sin(i * 2.3))), r1(UPPER_THOMSON_MARSH.z + Math.sin(i / 18 * Math.PI * 2) * UPPER_THOMSON_MARSH.rz * (1 + .1 * Math.cos(i * 1.7)))] as const);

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
export const insideUpperThomsonLake = (x: number, z: number) => inside(UPPER_THOMSON_LAKE, x, z);
export const insideUpperThomsonWater = (x: number, z: number) => insideUpperThomsonLake(x, z) || inside(UPPER_THOMSON_MARSH_OUTLINE, x, z);
/** How far a point is from the top of the reservoir's bank. */
export const shoreDistance = (x: number, z: number) => ringDistance(UPPER_THOMSON_LAKE, x, z);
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
export interface UpperThomsonDeck { id: string; name: string; axis: 'x' | 'z'; at: number; from: number; to: number; width: number }
export const UPPER_THOMSON_DECKS: readonly UpperThomsonDeck[] = [
  // The fishing jetty of Lower Peirce Reservoir Park, out from the east bank.
  { id: 'jetty', name: 'Fishing jetty', axis: 'x', at: -180, from: -164, to: -134, width: 6 },
  // The boardwalk's bay at the reservoir's south end, out over the water among the reeds.
  { id: 'bay', name: 'Boardwalk bay', axis: 'z', at: -222, from: -94, to: -66, width: 6 },
];
export const deckRect = (b: UpperThomsonDeck): Rect => b.axis === 'z' ? rect(b.at - b.width / 2, b.from, b.at + b.width / 2, b.to) : rect(b.from, b.at - b.width / 2, b.to, b.at + b.width / 2);

export const UPPER_THOMSON_CLIP = { minX: -260, maxX: 260, minZ: -220, maxZ: 220 };
const cut = (rows: Rect[], hole: Rect) => rows.flatMap(row => row.maxZ <= hole.minZ || row.minZ >= hole.maxZ || row.maxX <= hole.minX || row.minX >= hole.maxX ? [row]
  : [...(row.minX < hole.minX - .3 ? [{ ...row, maxX: hole.minX }] : []), ...(row.maxX > hole.maxX + .3 ? [{ ...row, minX: hole.maxX }] : [])]);
/** Where nobody can walk because it is water: rows of rectangles, with the two decks left out of them. */
export function upperThomsonWaterRows(): Rect[] {
  let lake: Rect[] = waterRows(UPPER_THOMSON_LAKE, 2, UPPER_THOMSON_CLIP);
  for (const deck of UPPER_THOMSON_DECKS) lake = cut(lake, deckRect(deck));
  return [...lake, ...waterRows(UPPER_THOMSON_MARSH_OUTLINE, 1, UPPER_THOMSON_CLIP)];
}
/** An outline as bands of `step` metres from north to south, each `[x, z, width, depth]`: how the map draws the water. */
export function upperThomsonWaterBands(outline: readonly PlanPoint[], step: number): [number, number, number, number][] {
  return waterRows(outline, step, UPPER_THOMSON_CLIP).map(row => [row.minX, row.minZ, r1(row.maxX - row.minX), step]);
}

/** The land: the whole district, with the reservoir a hole in it. */
export const UPPER_THOMSON_LAND: readonly PlanPoint[] = [[-320, -280], [320, -280], [320, 280], [-320, 280]];

/** The forest of the Central Catchment: everything west of the houses' back fences and of Venus Drive, round the
 * reservoir and down to Lornie Road. Trees stand thick in it, off the trails and the lawns. */
export const UPPER_THOMSON_FOREST: readonly PlanPoint[] = [[-262, -222], [-103, -222], [-101, -196], [-86, -176], [-101, -146], [-98, -122], [-90, -108], [-90, -4], [-106, -1], [-126, 24],
  [-129, 70], [-117, 112], [-92, 143], [-64, 158], [-92, 177], [-121, 201], [-128, 222], [-262, 222]];
export const insideUpperThomsonForest = (x: number, z: number) => inside(UPPER_THOMSON_FOREST, x, z);

// The eating strip, west of Upper Thomson Road: two rows of shophouses with a roofed lane between them and the coffee
// shop on the Venus Drive corner, their five-foot way, and the parking in front of it.
export const UPPER_THOMSON_SHOP_ROWS: readonly { id: string; lot: Rect; units: number; front: 'east'; name: string }[] = [
  { id: 'strip-north', lot: rect(-14, -86, 2, -52), units: 5, front: 'east', name: 'Upper Thomson Road shophouses' },
  { id: 'strip-south', lot: rect(-14, -42, 2, -22), units: 4, front: 'east', name: 'Upper Thomson Road shophouses' },
  // The prata row by Casuarina Road, north of Thomson Hills Drive.
  { id: 'casuarina', lot: rect(0, -144, 16, -112), units: 5, front: 'east', name: 'Casuarina Road shophouses' },
  // Thomson Ridge's row, south of Venus Drive.
  { id: 'ridge', lot: rect(-10, 16, 6, 56), units: 5, front: 'east', name: 'Thomson Ridge shophouses' },
];
/** How deep the five-foot way is in front of a row, and the parking beyond it where there is room. */
export const UPPER_THOMSON_FIVE_FOOT = 4.5;
export const UPPER_THOMSON_PARKING: readonly Rect[] = [rect(6.5, -86, 12, -24), rect(10.5, 18, 15.5, 54)];
export const UPPER_THOMSON_COFFEE_SHOP = rect(-14, -21, 4, -7);
/** The roofed lane between the two rows of the strip. */
export const UPPER_THOMSON_SHOP_LANE = rect(-14, -52, 2, -42);

// East of the road: the station's entrance, Thomson Plaza with its forecourt and loading bay, and Shunfu Mart.
export const UPPER_THOMSON_STATION = rect(40, -90, 54, -79);
/** Thomson Plaza: shops either side of two arcades that cross in an atrium, under three floors and a rooftop car park. */
export const UPPER_THOMSON_PLAZA = rect(62, -84, 138, -28);
export const UPPER_THOMSON_PLAZA_ARCADE = { x: 100, z: -56, half: 5, atrium: 9 };
export const UPPER_THOMSON_PLAZA_HEIGHT = 18;
/** The landing at the plaza's south door: a low terrace with steps down its front and a ramp from the west. */
export const UPPER_THOMSON_PLAZA_LANDING = { x: 100, z: -23.5, width: 24, depth: 9, y: .6 };
export const UPPER_THOMSON_FORECOURT = rect(36, -76, 62, -8);
export const UPPER_THOMSON_HAWKER = rect(68, 28, 132, 64);
export const UPPER_THOMSON_COMMUNITY_CLUB = rect(192, 120, 244, 146);
/** The neighbourhood green south of Shunfu Road, which carries the practice range, shooting north. */
export const UPPER_THOMSON_FIELD = rect(62, 120, 178, 206);
export const UPPER_THOMSON_RANGE = { x: 120, z: 186 };
/** The plant nursery on the corner of Lornie Road and Upper Thomson Road. */
export const UPPER_THOMSON_NURSERY = rect(-60, 169, 6, 210);

// The forest side.
/** Windsor Nature Park's visitor pavilion at the bend of Venus Drive, where the trails start. */
export const UPPER_THOMSON_PAVILION = rect(-143, 19, -130, 31);
export const UPPER_THOMSON_PAVILION_COURT = rect(-147, 14, -124, 40);
/** The lookout tower in the forest: a deck over the canopy's edge, up one long stair from the east. */
export const UPPER_THOMSON_TOWER = { x: -218, z: 104, size: 8.4, deck: 5, stairFromX: -200 };
/** Where native ferns are bedded on the forest floor, off the trails (vegetation-sites.ts): no tree is planted on them. */
export const UPPER_THOMSON_FERN_BEDS: readonly PlanPoint[] = [[-170, 56], [-205, 60], [-170, -14]];
/** Lower Peirce Reservoir Park, between Old Upper Thomson Road and the water. */
export const UPPER_THOMSON_RESERVOIR_PARK = rect(-128, -214, -99, -160);
export const UPPER_THOMSON_PARK_COURT = rect(-124, -204, -102, -182);

/** Paved ground. The district is grass from edge to edge under all of it (LEVEL-DESIGN principle 28). */
export const UPPER_THOMSON_AREAS: readonly PlanArea[] = [
  { id: 'strip-five-foot-way', kind: 'plaza', name: 'Eating strip', smooth: false, outline: box(2, -88, 6.5, -6) },
  { id: 'shop-lane-floor', kind: 'plaza', name: 'Shop lane', smooth: false, outline: box(-16, -52, 2, -42) },
  { id: 'coffee-shop-floor', kind: 'plaza', name: 'Coffee shop', smooth: false, outline: box(-16, -22, 6.5, -5) },
  { id: 'casuarina-five-foot-way', kind: 'plaza', name: 'Casuarina Road shops', smooth: false, outline: box(16, -146, 20.5, -110) },
  { id: 'ridge-five-foot-way', kind: 'plaza', name: 'Thomson Ridge shops', smooth: false, outline: box(6, 14, 10.5, 58) },
  { id: 'plaza-forecourt', kind: 'plaza', name: 'Thomson Plaza forecourt', smooth: false, outline: box(36, -92, 62, -8) },
  { id: 'plaza-floor', kind: 'plaza', name: 'Thomson Plaza', smooth: false, outline: box(62, -86, 140, -8) },
  { id: 'plaza-loading', kind: 'pavement', name: 'Loading bay', smooth: false, outline: box(140, -84, 156, -30) },
  { id: 'hawker-floor', kind: 'plaza', name: 'Shunfu Mart', smooth: false, outline: box(44, 20, 136, 72) },
  { id: 'club-court', kind: 'plaza', name: 'Thomson Community Club', smooth: false, outline: box(188, 114, 248, 150) },
  { id: 'pavilion-court', kind: 'plaza', name: 'Windsor Nature Park', smooth: false, outline: box(-147, 14, -124, 40) },
  { id: 'reservoir-park-court', kind: 'plaza', name: 'Lower Peirce Reservoir Park', smooth: false, outline: box(-124, -204, -102, -182) },
  { id: 'tower-court', kind: 'plaza', smooth: false, outline: box(-225, 97, -196, 111) },
];

export const UPPER_THOMSON_STREETS: readonly PlanStreet[] = [
  { id: 'upper-thomson-road', name: 'Upper Thomson Road', kind: 'road', width: 12, path: [[50, -255], [50, -224], [50, -217], [50, -210], [48.5, -201], [41, -176], [34, -150], [26, -100], [22, -50], [24, 0], [30, 50], [36, 100], [34, 150], [26, 196], [22, 250]] },
  { id: 'old-upper-thomson-road', name: 'Old Upper Thomson Road', kind: 'road', width: 7, path: [[34, -150], [0, -158], [-40, -160], [-72, -172], [-84, -188], [-89.5, -202], [-91, -210], [-91, -217], [-91, -224], [-91, -255]] },
  { id: 'sin-ming-avenue', name: 'Sin Ming Avenue', kind: 'road', width: 10, path: [[26, -100], [70, -106], [120, -100], [170, -104], [200, -99], [227, -99], [242, -105.3], [250, -107], [257, -107], [264, -107], [292, -107]] },
  { id: 'bright-hill-drive', name: 'Bright Hill Drive', kind: 'road', width: 8, path: [[24, 0], [70, 6], [120, 2], [170, 8], [205, 3], [230, 5], [242, 10.5], [250, 12], [257, 12], [264, 12], [292, 12]] },
  { id: 'shunfu-road', name: 'Shunfu Road', kind: 'road', width: 7, path: [[36, 100], [80, 96], [130, 102], [180, 98], [230, 102], [285, 100]] },
  { id: 'sin-ming-road', name: 'Sin Ming Road', kind: 'road', width: 7, path: [[170, -104], [164, -60], [168, -24], [170, 8], [176, 50], [180, 98]] },
  { id: 'lornie-road', name: 'Lornie Road', kind: 'road', width: 10, path: [[34, 150], [-6, 150], [-48, 152], [-88, 168], [-112, 196], [-120, 250]] },
  // The estates' roads, west of Upper Thomson Road.
  { id: 'thomson-hills-drive', name: 'Thomson Hills Drive', kind: 'road', width: 6, path: [[26, -100], [-14, -94], [-52, -100], [-84, -116], [-92, -144], [-72, -172]] },
  { id: 'soo-chow-garden-road', name: 'Soo Chow Garden Road', kind: 'road', width: 6, path: [[-52, -100], [-58, -70], [-54, -36], [-58, 2]] },
  { id: 'venus-drive', name: 'Venus Drive', kind: 'road', width: 7, path: [[24, 0], [-20, 8], [-58, 2], [-96, 8], [-116, 30], [-120, 70], [-108, 110], [-80, 140], [-48, 152]] },
  { id: 'windsor-park-road', name: 'Windsor Park Road', kind: 'road', width: 6, path: [[-58, 2], [-62, 40], [-56, 80], [-50, 118], [-48, 152]] },
  // The lanes behind and between the shops.
  { id: 'shop-back-lane', name: 'Back lane', kind: 'walk', width: 4, path: [[-18, -89], [-19, -50], [-18, -5]] },
  { id: 'shop-lane', name: 'Shop lane', kind: 'walk', width: 5, smooth: false, path: [[-18, -47], [13, -47]] },
  { id: 'casuarina-back-lane', kind: 'walk', width: 3, smooth: false, path: [[-7, -103], [-7, -150]] },
  { id: 'ridge-back-lane', kind: 'walk', width: 3, path: [[-16, 13], [-17, 36], [-15, 62]] },
  { id: 'windsor-park-walk-north', name: 'Windsor Park', kind: 'walk', width: 3, smooth: false, path: [[-15, 62], [-14, 82]] },
  { id: 'windsor-park-walk-south', name: 'Windsor Park', kind: 'walk', width: 3, path: [[-14, 102], [-12, 120], [-10, 141]] },
  // Covered walks and the estates' paths east of the road.
  { id: 'sin-ming-linkway', kind: 'walk', width: 3, path: [[120, -113], [124, -150], [146, -172], [150, -204]] },
  { id: 'sin-ming-east-walk', kind: 'walk', width: 3, path: [[184, -88], [188, -50], [186, -10]] },
  { id: 'shunfu-linkway', kind: 'walk', width: 3, path: [[135, 14], [136, 46], [135, 74], [130, 92]] },
  { id: 'shunfu-east-walk', kind: 'walk', width: 3, path: [[192, 15], [193, 54], [192, 93]] },
  { id: 'green-west-walk', kind: 'walk', width: 3, path: [[53, 112], [55, 160], [50, 204]] },
  { id: 'green-north-walk', kind: 'walk', width: 3, path: [[53, 112], [120, 114], [186, 113]] },
  // Windsor Nature Park's trails, from the pavilion on Venus Drive.
  { id: 'venus-trail', name: 'Venus Loop', kind: 'walk', width: 3, path: [[-146, 27], [-156, 26], [-176, 34], [-200, 28], [-226, 40], [-244, 60]] },
  { id: 'squirrel-trail', name: 'Squirrel Trail', kind: 'walk', width: 3, path: [[-176, 34], [-186, 70], [-178, 108], [-152, 132], [-126, 138], [-105, 122]] },
  { id: 'hanguana-boardwalk', name: 'Hanguana Trail boardwalk', kind: 'walk', width: 3, path: [[-156, 26], [-158, 60], [-151, 98], [-152, 132]] },
  { id: 'tower-trail', kind: 'walk', width: 3, path: [[-186, 70], [-192, 92], [-198, 104]] },
  { id: 'peirce-trail', name: 'Peirce Track', kind: 'walk', width: 3, path: [[-156, 26], [-158, -10], [-172, -40], [-190, -60], [-198, -75]] },
  { id: 'forest-edge-trail', kind: 'walk', width: 3, path: [[-102, 0], [-96, -50], [-100, -100], [-106, -120]] },
  { id: 'casuarina-trail', name: 'Casuarina Track', kind: 'walk', width: 3, path: [[-91, -118], [-106, -120], [-130, -116], [-150, -124], [-162, -129]] },
  { id: 'west-trail', kind: 'walk', width: 3, path: [[-238, -61], [-247, -24], [-243, 16], [-244, 60]] },
  // Lower Peirce: the boardwalk along the bank and the park's walk from the road to the jetty.
  { id: 'reservoir-boardwalk', name: 'Lower Peirce boardwalk', kind: 'walk', width: 3, path: [[-122, -200], [-128, -186], [-135, -166], [-147, -146], [-162, -129], [-174, -112], [-184, -92], [-198, -75], [-218, -63], [-238, -61]] },
  { id: 'park-walk', kind: 'walk', width: 3, path: [[-94, -190], [-110, -188], [-124, -184], [-133, -180]] },
];

/** The roads a map, the lamps and the cars follow. A car cannot stand on the district's edge, so lines stop short of it. */
export const UPPER_THOMSON_MAP_ROADS = UPPER_THOMSON_STREETS.filter(street => street.kind === 'road')
  .map(street => ({ points: planPath(street, 3)
    .map(([x, z]) => ({ x: Math.round(Math.max(-252, Math.min(252, x)) * 10) / 10, z: Math.round(Math.max(-212, Math.min(212, z)) * 10) / 10 }))
    .filter((point, i, all) => !i || point.x !== all[i - 1].x || point.z !== all[i - 1].z) }));

/** A block of flats: its middle, its long side, its depth, its turn in degrees off the x axis (clockwise on the map)
 * and how many metres of flat stand over the void deck. */
export interface UpperThomsonSlab { id: string; x: number; z: number; long: number; deep: number; turn: number; height: number; number: number }
const slabs: readonly (readonly [string, number, number, number, number, number, number])[] = [
  // Sin Ming, north of Sin Ming Avenue.
  ['sm-n1', 86, -136, 44, 13, -4, 36], ['sm-n2', 96, -184, 42, 13, 3, 42], ['sm-n3', 160, -146, 44, 13, 6, 39], ['sm-n4', 222, -134, 44, 13, -3, 45], ['sm-n5', 214, -190, 46, 13, 3, 36],
  // Sin Ming, between the avenue and Bright Hill Drive.
  ['sm-e1', 216, -72, 46, 13, 4, 42], ['sm-e2', 222, -26, 40, 13, -5, 36],
  // Shunfu, round the market.
  ['sf-1', 96, 80, 48, 13, 2, 39], ['sf-2', 148, 46, 40, 13, 90, 42], ['sf-3', 224, 34, 44, 13, -3, 36], ['sf-4', 226, 76, 44, 13, 4, 45], ['sf-5', 220, 178, 46, 13, 2, 39],
];
export const UPPER_THOMSON_SLABS: readonly UpperThomsonSlab[] = slabs.map(([id, x, z, long, deep, turn, height], i) => ({ id, x, z, long, deep, turn, height, number: 401 + i * 7 }));
/** The void deck's height, and where things stand at the foot of every slab, along its length from the middle. */
export const UPPER_THOMSON_SLAB_FOOT = { deck: 3.4, shopFrom: 8, lobby: [-1.5, 3.5] as const };
/** The courts between the flats and in Windsor Park: a playground on rubber, a fitness corner and hedges on two sides. */
export const UPPER_THOMSON_COURTS: readonly PlanPoint[] = [[164, -190], [216, -49], [224, 55], [-14, 92]];

/** A landed house: its middle, and the side its gate is on. Its frontage is 11 m and it is 13 m deep. */
export interface UpperThomsonHouse { x: number; z: number; face: 'n' | 's' | 'e' | 'w' }
export const UPPER_THOMSON_HOUSE = { front: 11, deep: 13, garden: 5 };
const row = (face: UpperThomsonHouse['face'], at: readonly (readonly [number, number])[]): UpperThomsonHouse[] => at.map(([x, z]) => ({ x, z, face }));
const zs = (x: number, list: readonly number[]) => list.map(z => [x, z] as const);
export const UPPER_THOMSON_HOUSES: readonly UpperThomsonHouse[] = [
  // Soo Chow Garden Road, behind the eating strip: a row each side.
  ...row('w', zs(-34, [-82, -69, -56, -43, -30, -17])), ...row('e', zs(-78, [-82, -69, -56, -43, -30, -17])),
  // Thomson Hills, between Thomson Hills Drive and Old Upper Thomson Road.
  ...row('s', [[-20, -114.5], [-33, -116], [-46, -118.5], [-59, -123.5], [-72, -131]]), ...row('n', [[-20, -139.5], [-33, -139.5], [-46, -140.5], [-59, -143.5]]),
  // Windsor Park, south of Venus Drive.
  ...row('w', zs(-33, [22, 35, 48, 61, 74, 87, 100])), ...row('e', zs(10.5, [72, 85, 98, 111])),
  ...row('e', [...zs(-81, [22, 35, 48, 61]), [-77, 74], ...zs(-74.5, [87, 100, 113])]), ...row('w', [...zs(-96.5, [35, 48, 61, 74]), [-95, 87]]),
];
/** A house's lot, garden and all. */
export const houseLot = (h: UpperThomsonHouse): Rect => {
  const f = UPPER_THOMSON_HOUSE.front / 2, d = UPPER_THOMSON_HOUSE.deep / 2, g = UPPER_THOMSON_HOUSE.garden;
  return h.face === 'e' ? rect(h.x - d, h.z - f, h.x + d + g, h.z + f) : h.face === 'w' ? rect(h.x - d - g, h.z - f, h.x + d, h.z + f)
    : h.face === 's' ? rect(h.x - f, h.z - d, h.x + f, h.z + d + g) : rect(h.x - f, h.z - d - g, h.x + f, h.z + d);
};

/** Every building's lot with its height, for the plan and the checks. */
export const UPPER_THOMSON_BLOCKS: readonly { id: string; name: string; lot: Rect; height: number }[] = [
  ...UPPER_THOMSON_SHOP_ROWS.map(r => ({ id: `shops-${r.id}`, name: r.name, lot: r.lot, height: 11 })),
  { id: 'coffee-shop', name: 'Coffee shop', lot: UPPER_THOMSON_COFFEE_SHOP, height: 7 },
  { id: 'station', name: 'Upper Thomson station', lot: UPPER_THOMSON_STATION, height: 5 },
  { id: 'plaza', name: 'Thomson Plaza', lot: UPPER_THOMSON_PLAZA, height: UPPER_THOMSON_PLAZA_HEIGHT + 3 },
  { id: 'hawker', name: 'Shunfu Mart', lot: UPPER_THOMSON_HAWKER, height: 8 },
  { id: 'club', name: 'Thomson Community Club', lot: UPPER_THOMSON_COMMUNITY_CLUB, height: 12 },
  { id: 'nursery', name: 'Thomson nursery', lot: UPPER_THOMSON_NURSERY, height: 4 },
  { id: 'pavilion', name: 'Windsor Nature Park pavilion', lot: UPPER_THOMSON_PAVILION, height: 5 },
  { id: 'tower', name: 'Lookout tower', lot: rect(UPPER_THOMSON_TOWER.x - 4.2, UPPER_THOMSON_TOWER.z - 4.2, UPPER_THOMSON_TOWER.x + 4.2, UPPER_THOMSON_TOWER.z + 4.2), height: 9 },
];

/**
 * How each road's edges are finished (kerbed-streets), within the plan's three metres of pavement. Upper Thomson
 * Road, past the eating strip, has kerbs painted black and white and a plain concrete footway in front of the shops'
 * parking, as it had before the rebuild. Bright Hill Drive, past Thomson Plaza's door and the market, has a clipped
 * hedge in the verge and granite pavers, as the road past the plaza had. Sin Ming Avenue has painted kerbs and a
 * concrete path at its bus stops. Lornie Road, Old Upper Thomson Road along the reservoir and Venus Drive along the
 * forest have grey kerbs and no verge; Shunfu Road, Sin Ming Road and the estates' roads past the landed houses have
 * grey kerbs, a grass verge and a concrete path.
 */
const FINISH: Record<string, HeartlandFinish> = {
  'upper-thomson-road': { kerb: 'painted', verge: 'none', footway: 'concrete', outs: [roadOut('upper-thomson-to-yishun')] },
  'old-upper-thomson-road': { kerb: 'plain', verge: 'none', footway: 'concrete', outs: [roadOut('upper-thomson-to-woodlands')] },
  'sin-ming-avenue': { kerb: 'painted', verge: 'none', footway: 'concrete', outs: [roadOut('upper-thomson-to-punggol')] },
  'bright-hill-drive': { kerb: 'plain', verge: 'hedge', vergeWidth: 1.2, footway: 'pavers', outs: [roadOut('upper-thomson-to-bishan')] },
  'shunfu-road': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'sin-ming-road': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'lornie-road': { kerb: 'plain', verge: 'none', footway: 'concrete' },
  'thomson-hills-drive': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'soo-chow-garden-road': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'venus-drive': { kerb: 'plain', verge: 'none', footway: 'concrete' },
  'windsor-park-road': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
};
/** The roads at street level: carriageways a kerb below the pavements, and the zebras where the shop lane, the
 * station, the plaza's door, the market, the estates' lanes, the trails and the park meet a road. */
export const UPPER_THOMSON_KERBED: KerbedStreets = heartlandStreets(UPPER_THOMSON_STREETS, FINISH, [
  ['upper-thomson-road', 22, -57], ['upper-thomson-road', 24, -74], ['upper-thomson-road', 28, 36], ['upper-thomson-road', 35, 122], ['upper-thomson-road', 30, -124],
  ['sin-ming-avenue', 120, -100], ['sin-ming-avenue', 196, -101],
  ['bright-hill-drive', 100, 4], ['bright-hill-drive', 190, 6],
  ['shunfu-road', 131, 102], ['shunfu-road', 202, 100],
  ['sin-ming-road', 165, -44], ['sin-ming-road', 178, 68],
  ['lornie-road', -10, 150], ['lornie-road', -92, 172],
  ['thomson-hills-drive', -7, -95], ['thomson-hills-drive', -89, -130],
  ['soo-chow-garden-road', -55, -40],
  ['venus-drive', -17, 7.5], ['venus-drive', -119, 56], ['venus-drive', -100, 120],
  ['windsor-park-road', -60, 56],
  ['old-upper-thomson-road', -7, -158], ['old-upper-thomson-road', -82, -188],
]);
/** The land the streets are cut out of: the reservoir is left out of it. */
export const UPPER_THOMSON_STREET_LAND: readonly PlanPoint[] = withoutWater(UPPER_THOMSON_LAND, [UPPER_THOMSON_LAKE, UPPER_THOMSON_MARSH_OUTLINE]);
