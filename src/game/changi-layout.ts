/** Changi's sea, streets, open ground and landmark lots as built, from the `airport-and-point` plan
 * (src/plans/changi-airport-and-point.ts, built on the owner's advance approval of 2026-12-16). The scene lays these
 * out and the map draws them; the plan file is the proposal and is not read by the game, so a later change to the
 * drawing does not move a built street. Where the build departs from the drawing is listed in docs/CHANGI.md, "The
 * plan, as built". North is -z: the sea is along the north and the east, Changi Point and the village are in the
 * north with Pulau Ubin beyond them, and the airport fills the middle and the south. */
import { planPath, type PlanArea, type PlanPoint, type PlanStreet } from './level-plan';
import type { KerbedStreets } from './kerbed-streets';
import { heartlandStreets, type HeartlandFinish } from './heartland-streets';
import { roadOut } from './roads-out';
import { waterRows } from './yishun-layout';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }
const rect = (minX: number, minZ: number, maxX: number, maxZ: number): Rect => ({ minX, maxX, minZ, maxZ });
const r1 = (n: number) => Math.round(n * 10) / 10;
const rounded = (points: readonly PlanPoint[]): PlanPoint[] => points.map(([x, z]) => [r1(x), r1(z)] as const);

// The sea. The shore, from the north-west round to the south-east: the bay the Coastal Boardwalk crosses, Changi
// Point with the ferry terminal on it, Changi Creek cutting in beside the village, Changi Beach along the north-east
// and the long straight shore down the east side past the airfield. The land wraps round both ends, so the water
// meets only the district's north and east edges, which are open.
const SHORE: readonly PlanPoint[] = [[-238, -251.5], [-238, -216], [-232, -204], [-216, -198], [-200, -188], [-182, -180], [-160, -179], [-142, -186], [-126, -197], [-96, -201], [-62, -205], [-30, -205], [-6, -201], [8, -194],
  [13, -182], [12, -166], [8, -152], [6, -142], [9, -135], [16, -132], [23, -135], [26, -146], [29, -160], [30, -176], [33, -190],
  [48, -197], [80, -200], [118, -198], [152, -191], [182, -178], [203, -160], [217, -138], [225, -108], [229, -64], [231, -14], [230, 36], [232, 86], [231, 136], [234, 176], [241, 198], [251, 210], [260, 225]];
export const CHANGI_SHORE: readonly PlanPoint[] = rounded(planPath({ path: SHORE }, 4));
/** The sea as one closed outline along the top of its banks: the shore, and the open water north and east of the
 * district out past the horizon, between the lines the edge scenery's ground follows at the two corners. */
export const CHANGI_SEA: readonly PlanPoint[] = [...CHANGI_SHORE, [290.6, 251.5], [1400, 1211.5], [1400, -1211.5], [-1400, -1211.5], [-290.6, -251.5]];
/** The banks: how far the bank runs out from its top to the water's edge, where the water stands below the town and
 * how deep the bed lies. Nobody goes down the bank: a sea wall, a rail or rocks line its top, and the water is too
 * deep to wade. The surface is within 0.6 m of the town's level, which is what water-beds takes for open water over
 * a basin the district carved itself. */
export const CHANGI_BANK = { run: 3, surface: -.55, bed: -2 };

const inside = (outline: readonly PlanPoint[], x: number, z: number) => {
  let hit = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const a = outline[i], b = outline[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit; }
  return hit;
};
export const insideChangiWater = (x: number, z: number) => inside(CHANGI_SEA, x, z);
/** How far a point is from the nearest bank's top. */
export const shoreDistance = (x: number, z: number) => {
  let best = Infinity;
  for (let i = 1; i < CHANGI_SHORE.length; i++) {
    const [ax, az] = CHANGI_SHORE[i - 1], [bx, bz] = CHANGI_SHORE[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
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

/** The ways out over the water: level decks along one axis, cut out of the water's collision exactly. A deck along x
 * has its edges on even metres, where the collision's rows meet. */
export interface ChangiDeck { id: string; name: string; axis: 'x' | 'z'; at: number; from: number; to: number; width: number; kind: 'jetty' | 'boardwalk' | 'footbridge' }
export const CHANGI_DECKS: readonly ChangiDeck[] = [
  // Changi Point Ferry Terminal's jetty, where the bumboats for Pulau Ubin lie.
  { id: 'ferry-jetty', name: 'Changi Point jetty', axis: 'z', at: -14, from: -222, to: -202, width: 8, kind: 'jetty' },
  // The footbridge over Changi Creek, from the village to Changi Beach Park.
  { id: 'creek-footbridge', name: 'Changi Creek footbridge', axis: 'x', at: -168, from: 8, to: 34, width: 4, kind: 'footbridge' },
  // The Changi Point Coastal Boardwalk, over the bay west of the point.
  { id: 'coastal-boardwalk', name: 'Changi Point Coastal Boardwalk', axis: 'x', at: -194, from: -218, to: -122, width: 4, kind: 'boardwalk' },
];
export const deckRect = (b: ChangiDeck): Rect => b.axis === 'z' ? rect(b.at - b.width / 2, b.from, b.at + b.width / 2, b.to) : rect(b.from, b.at - b.width / 2, b.to, b.at + b.width / 2);

export const CHANGI_CLIP = { minX: -262, maxX: 262, minZ: -228, maxZ: 228 };
const cut = (rows: Rect[], hole: Rect) => rows.flatMap(row => row.maxZ <= hole.minZ || row.minZ >= hole.maxZ || row.maxX <= hole.minX || row.minX >= hole.maxX ? [row]
  : [...(row.minX < hole.minX - .3 ? [{ ...row, maxX: hole.minX }] : []), ...(row.maxX > hole.maxX + .3 ? [{ ...row, minX: hole.maxX }] : [])]);
/** Where nobody can walk because it is water: rows of rectangles, with the jetty, the footbridge and the boardwalk
 * left out of them. */
export function changiWaterRows(): Rect[] {
  let sea: Rect[] = waterRows(CHANGI_SEA, 2, CHANGI_CLIP);
  for (const deck of CHANGI_DECKS) sea = cut(sea, deckRect(deck));
  return sea;
}
/** The sea as bands of `step` metres from north to south, each `[x, z, width, depth]`: how the map draws it. */
export function changiWaterBands(step: number): [number, number, number, number][] {
  return waterRows(CHANGI_SEA, step, CHANGI_CLIP).map(row => [row.minX, row.minZ, r1(row.maxX - row.minX), step]);
}

/** The land: the whole district, with the sea left out of its north and east sides. */
export const CHANGI_LAND: readonly PlanPoint[] = [[-330, 275], [-330, -251.5], ...CHANGI_SHORE, [272, 275]];

// The airport.
/** Jewel: a glass dome over a forest valley with the Rain Vortex falling through its middle. */
export const CHANGI_JEWEL = { x: -70, z: 74, radius: 62 };
/** The galleries inside Jewel: how far from its middle each side's deck lies, its width, and the two levels. */
export const CHANGI_JEWEL_DECKS = { out: 36, wide: 10, reach: 41, levels: [4.8, 9.6] as const };
/** The three terminal halls. `kerb` is the side the road is on and `air` the side the aircraft stand on. */
export interface ChangiTerminal { id: string; name: string; lot: Rect; kerb: 'north' | 'south' | 'east' | 'west'; air: 'north' | 'south' | 'east' | 'west' | null }
export const CHANGI_TERMINALS: readonly ChangiTerminal[] = [
  { id: 'terminal-1', name: 'TERMINAL 1', lot: rect(-140, -54, 0, -22), kerb: 'south', air: 'north' },
  { id: 'terminal-2', name: 'TERMINAL 2', lot: rect(32, 18, 88, 130), kerb: 'west', air: 'east' },
  { id: 'terminal-3', name: 'TERMINAL 3', lot: rect(-236, 20, -180, 128), kerb: 'east', air: null },
];
export const CHANGI_TERMINAL_HEIGHT = 18;
/** The departure drive: one viaduct in front of all three halls, over the pavement between the road and each hall.
 * Each leg is a rectangle; nobody goes up on it. */
export const CHANGI_VIADUCT = { deck: 10.6, legs: [rect(-179, -21, -168, 142), rect(-179, -21, 31.5, -10), rect(20.5, -21, 31.5, 144)] as readonly Rect[] };
/** The Skytrain: a beam from Terminal 3 through Jewel to Terminal 2, with a train standing on it. Nobody rides it. */
export const CHANGI_SKYTRAIN = { z: 52, y: 15.5, from: -180, to: 32, train: -154 };
/** The two link bridges from Jewel's first gallery to Terminals 3 and 2, a floor up over the road. */
export const CHANGI_LINKS = { z: 76, wide: 6, y: 4.8 };
/** The control tower, south of Jewel. */
export const CHANGI_TOWER = { x: -70, z: 160 };
/** Changi Airport station is underground between Terminals 2 and 3: a glass hall at the ground stands for it. */
export const CHANGI_STATION = rect(-112, 182, -28, 198);
/** Crowne Plaza, beside Terminal 3. */
export const CHANGI_HOTEL = rect(-234, 140, -190, 170);
/** The coach stand south of Terminal 2. */
export const CHANGI_COACH_STAND = rect(30, 142, 92, 176);
/** The apron: north of Terminal 1 and east of Terminal 2, behind a fence with gates in it. */
export const CHANGI_APRON: readonly PlanPoint[] = [[-176, -92], [-150, -106], [168, -106], [200, -70], [200, 178], [88, 178], [88, 18], [36, 18], [36, -22], [0, -22], [0, -54], [-140, -54], [-140, -22], [-176, -22]];
/** The fence's runs, each from one point to the next, with the gates left out of them. */
export const CHANGI_FENCE: readonly (readonly [PlanPoint, PlanPoint])[] = [
  // The north side, along Loyang Avenue and Nicoll Drive, with the north gate in it.
  [[-176, -92], [-150, -106]], [[-150, -106], [116, -106]], [[126, -106], [168, -106]], [[168, -106], [200, -70]],
  // The east side, along Changi Coast Road, with the coast gate.
  [[200, -70], [200, 54]], [[200, 64], [200, 178]],
  // The south side, with the south gate, and the run up to Terminal 2.
  [[200, 178], [156, 178]], [[146, 178], [88, 178]], [[88, 178], [88, 130]],
  // Between Terminal 2 and Terminal 1, with the corner gate.
  [[36, 18], [36, -22]], [[36, -22], [24, -22]], [[14, -22], [0, -22]],
  // West of Terminal 1, with the cargo gate.
  [[-140, -22], [-176, -22]], [[-176, -22], [-176, -52]], [[-176, -62], [-176, -92]],
];
/** Aircraft on their stands: the middle of the fuselage, which way the nose points (in quarter turns clockwise from
 * east on the map), the size against a wide-body, and the colour of the tail. */
export interface ChangiAircraft { id: string; x: number; z: number; nose: 'north' | 'south' | 'east' | 'west'; scale: number; tail: string }
export const CHANGI_AIRCRAFT: readonly ChangiAircraft[] = [
  { id: 't1-west', x: -104, z: -81, nose: 'south', scale: .62, tail: '#b7423c' },
  { id: 't1-east', x: -36, z: -81, nose: 'south', scale: .62, tail: '#2a5f7a' },
  { id: 't2-north', x: 134, z: 50, nose: 'west', scale: 1, tail: '#2a5f7a' },
  { id: 't2-south', x: 120, z: 120, nose: 'west', scale: .62, tail: '#d8a02a' },
  // A remote stand north of Terminal 2, with steps up to the door.
  { id: 'remote', x: 128, z: -52, nose: 'west', scale: .62, tail: '#3f8f6a' },
];
/** Changi Airfreight Centre: two sheds west of Airport Cargo Road. */
export const CHANGI_CARGO: readonly Rect[] = [rect(-250, -82, -212, -64), rect(-250, -58, -212, -42)];
// Changi Village and the point.
/** The hawker centre: stalls in two rows under one roof, open on all sides. */
export const CHANGI_HAWKER = rect(-58, -180, -22, -152);
/** The bus terminal, between the hawker centre and the road. */
export const CHANGI_BUS_TERMINAL = rect(-58, -147, -22, -134);
/** The village's two rows of shops under flats, with the village lane between them. */
export const CHANGI_SHOP_ROWS: readonly Rect[] = [rect(-110, -178, -66, -166), rect(-110, -150, -66, -138)];
/** Village Hotel Changi. */
export const CHANGI_VILLAGE_HOTEL = rect(-150, -172, -122, -148);
/** Changi Point Ferry Terminal, at the foot of the jetty. */
export const CHANGI_FERRY_TERMINAL = rect(-42, -199, -24, -186);
/** Changi Sailing Club: a clubhouse and a yard of dinghies above the bay. */
export const CHANGI_SAILING_CLUB = rect(-208, -172, -184, -156);
export const CHANGI_BOAT_YARD = rect(-214, -176, -156, -146);
/** Changi Beach Park's lawn, which carries the practice range, shooting north towards the beach. */
export const CHANGI_FIELD = rect(64, -184, 146, -140);
export const CHANGI_RANGE = { x: 107, z: -145 };
/** The airport's fire station, south of the apron, and the car park south of the hotel. */
export const CHANGI_FIRE_STATION = rect(96, 200, 144, 216);
export const CHANGI_CAR_PARK = rect(-216, 190, -184, 222);
/** The park's playground on sand, and its toilet block. */
export const CHANGI_PLAY = { x: 54, z: -150 };
export const CHANGI_PARK_BLOCK = rect(170, -156, 184, -146);
/** The beach: sand from the top of the bank this far inland, east of the creek. */
export const CHANGI_BEACH = { from: 36, depth: 9 };

/** Paved ground. The district is grass from edge to edge under all of it (LEVEL-DESIGN principle 28). */
export const CHANGI_AREAS: readonly PlanArea[] = [
  { id: 'jewel-plaza', kind: 'plaza', name: 'Jewel', smooth: false, outline: box(-142, 10, 2, 144) },
  { id: 'terminal-1-forecourt', kind: 'plaza', name: 'Terminal 1', smooth: false, outline: box(-176, -24, 34, -6) },
  { id: 'terminal-2-forecourt', kind: 'plaza', name: 'Terminal 2', smooth: false, outline: box(18, -6, 34, 146) },
  { id: 'terminal-3-forecourt', kind: 'plaza', name: 'Terminal 3', smooth: false, outline: box(-182, -6, -160, 144) },
  { id: 'tower-court', kind: 'plaza', name: 'Control tower', smooth: false, outline: box(-112, 144, -28, 202) },
  { id: 'hotel-court', kind: 'plaza', name: 'Crowne Plaza', smooth: false, outline: box(-238, 128, -160, 176) },
  { id: 'coach-stand', kind: 'plaza', name: 'Coach stand', smooth: false, outline: box(20, 138, 96, 178) },
  { id: 'cargo-yard', kind: 'plaza', name: 'Changi Airfreight Centre', smooth: false, outline: box(-254, -84, -205, -38) },
  { id: 'village-square', kind: 'plaza', name: 'Changi Village', smooth: false, outline: box(-114, -182, -16, -132) },
  { id: 'ferry-plaza', kind: 'plaza', name: 'Changi Point Ferry Terminal', smooth: false, outline: [[-46, -201], [-10, -201.5], [3, -197], [6, -184], [-46, -184]] },
  { id: 'hotel-forecourt', kind: 'plaza', name: 'Village Hotel Changi', smooth: false, outline: box(-154, -176, -118, -132) },
  { id: 'boat-yard', kind: 'plaza', name: 'Changi Sailing Club', smooth: false, outline: box(-214, -176, -156, -146) },
  { id: 'fire-station-yard', kind: 'plaza', name: 'Airport fire station', smooth: false, outline: box(92, 190, 148, 218) },
  { id: 'car-park', kind: 'plaza', name: 'Car park', smooth: false, outline: box(-216, 190, -184, 222) },
  { id: 'park-gate', kind: 'plaza', name: 'Changi Beach Park', smooth: false, outline: box(36, -176, 56, -160) },
];

export const CHANGI_STREETS: readonly PlanStreet[] = [
  { id: 'loyang-avenue', name: 'Loyang Avenue', kind: 'road', width: 10, path: [[-292, -112], [-264, -112], [-257, -112], [-250, -112], [-241, -110.5], [-223, -103.8], [-205, -102.5], [-190, -106], [-150, -117], [-110, -122]] },
  // The roads from Punggol, Geylang and Katong.
  { id: 'loyang-way', name: 'Loyang Way', kind: 'road', width: 8, path: [[-292, -152], [-270, -152], [-262, -152], [-257, -152], [-252.5, -152], [-248, -151.8], [-241.5, -150], [-233.5, -145.4], [-225, -138], [-213, -120], [-206, -103]] },
  { id: 'upper-changi', name: 'Upper Changi Road', kind: 'road', width: 8, path: [[-292, -14], [-264, -14], [-257, -14], [-250, -14], [-241, -15.3], [-222, -22], [-206, -26], [-194, -29]] },
  { id: 'xilin', name: 'Xilin Avenue', kind: 'road', width: 8, path: [[-292, 190], [-264, 190], [-257, 190], [-250, 190], [-241, 188.5], [-223, 181.5], [-200, 180.5], [-175, 182], [-154, 184]] },
  { id: 'changi-village-road', name: 'Changi Village Road', kind: 'road', width: 8, path: [[-110, -122], [-60, -124], [-20, -121], [18, -117]] },
  { id: 'nicoll-drive', name: 'Nicoll Drive', kind: 'road', width: 8, path: [[18, -117], [60, -121], [110, -127], [160, -124], [192, -110], [208, -84]] },
  { id: 'changi-coast-road', name: 'Changi Coast Road', kind: 'road', width: 8, path: [[208, -84], [212, -40], [214, 10], [211, 60], [213, 110], [210, 160], [212, 205], [214, 262]] },
  { id: 'airport-boulevard', name: 'Airport Boulevard', kind: 'road', width: 10, path: [[-158, 262], [-156, 205], [-151, 160], [-153, 110], [-150, 60], [-149, 30], [-141, 12], [-122, 3], [-90, 1], [-55, 3], [-22, 1], [-2, 8], [9, 26], [12, 60], [10, 105], [13, 150], [9, 200], [8, 262]] },
  { id: 'airport-cargo-road', name: 'Airport Cargo Road', kind: 'road', width: 8, path: [[-190, -106], [-197, -70], [-196, -34], [-184, -8], [-164, 8], [-149, 30]] },
  { id: 'lorong-bekukong', name: 'Lorong Bekukong', kind: 'road', width: 6, path: [[-8, -121], [-6, -140], [-3, -158], [-2, -176]] },
  // The Changi Point Coastal Boardwalk: along the shore west of the ferry terminal, over the bay on its deck, and on
  // to the district's west edge.
  { id: 'coastal-walk', name: 'Changi Point Coastal Boardwalk', kind: 'walk', width: 3, path: [[-46, -194], [-70, -198], [-100, -195], [-122, -194]] },
  { id: 'coastal-walk-west', name: 'Changi Point Coastal Boardwalk', kind: 'walk', width: 3, path: [[-218, -194], [-228, -186], [-234, -168], [-231, -154], [-231, -134], [-228, -112]] },
  // The village: the lane between the shop rows, and the way from it past the hawker centre to the ferry terminal.
  { id: 'village-lane', name: 'Village lane', kind: 'walk', width: 5, smooth: false, path: [[-118, -158], [-62, -158]] },
  { id: 'creek-walk', name: 'Creek walk', kind: 'walk', width: 3, path: [[6, -168], [4, -180], [-2, -190]] },
  // Changi Beach Park: from the footbridge along the back of the beach, round the corner and down the east coast.
  { id: 'beach-walk', name: 'Changi Beach park connector', kind: 'walk', width: 4, path: [[34, -168], [50, -180], [84, -190], [120, -190], [152, -184], [180, -170], [199, -152], [212, -130], [219, -104], [222, -64], [224, -14], [223, 36], [225, 86], [224, 136], [226, 172], [224, 186], [221.5, 196]] },
  { id: 'park-walk', kind: 'walk', width: 3, path: [[47, -133], [42, -148], [42, -164]] },
  // The airport's own walks.
  { id: 'south-walk', name: 'Park connector', kind: 'walk', width: 3, path: [[24, 186], [70, 187], [120, 185], [170, 187], [202.5, 195]] },
  { id: 'hotel-walk', kind: 'walk', width: 3, path: [[-205, 172], [-205, 192]] },
];

/** The roads a map, the lamps and the cars follow. A car cannot stand on the district's edge, so lines stop short of it. */
export const CHANGI_MAP_ROADS = CHANGI_STREETS.filter(street => street.kind === 'road')
  .map(street => ({ points: planPath(street, 3)
    .map(([x, z]) => ({ x: Math.round(Math.max(-252, Math.min(252, x)) * 10) / 10, z: Math.round(Math.max(-217, Math.min(217, z)) * 10) / 10 }))
    .filter((point, i, all) => !i || point.x !== all[i - 1].x || point.z !== all[i - 1].z) }));

/**
 * How each road's edges are finished (kerbed-streets), within the plan's three metres of pavement, each as the
 * district's streets had it before the rebuild. Airport Boulevard, in front of the terminals, has grey kerbs, a
 * clipped hedge in the verge and granite pavers, as the airport boulevard had. Loyang Avenue and Airport Cargo Road
 * have grey kerbs, a grass verge and a concrete path, as the roads past the hotel and the station had. Nicoll Drive
 * and Changi Coast Road, along the airfield's fence and the beach, have kerbs painted black and white, a grass verge
 * and a concrete path, as the east cross street had. Changi Village Road and Lorong Bekukong, in the village, have
 * painted kerbs and a concrete path with no verge, as the apron's service road had.
 */
const FINISH: Record<string, HeartlandFinish> = {
  'loyang-avenue': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete', outs: [roadOut('changi-to-tampines')] },
  'loyang-way': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete', outs: [roadOut('changi-to-punggol')] },
  'upper-changi': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete', outs: [roadOut('changi-to-geylang')] },
  xilin: { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete', outs: [roadOut('changi-to-katong-joo-chiat')] },
  'changi-village-road': { kerb: 'painted', verge: 'none', footway: 'concrete' },
  'nicoll-drive': { kerb: 'painted', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'changi-coast-road': { kerb: 'painted', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'airport-boulevard': { kerb: 'plain', verge: 'hedge', vergeWidth: 1.2, footway: 'pavers' },
  'airport-cargo-road': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'lorong-bekukong': { kerb: 'painted', verge: 'none', footway: 'concrete' },
};
/** The roads at street level: carriageways a kerb below the pavements, and the zebras where the walks, the squares
 * and the terminals' doors meet a road. */
export const CHANGI_KERBED: KerbedStreets = heartlandStreets(CHANGI_STREETS, FINISH, [
  ['loyang-avenue', -228, -105], ['loyang-way', -231, -143], ['xilin', -205, 180.5], ['loyang-avenue', -168, -112], ['loyang-avenue', -128, -120],
  ['changi-village-road', -84, -123], ['changi-village-road', -28, -122], ['changi-village-road', 6, -118],
  ['nicoll-drive', 48, -120], ['nicoll-drive', 152, -125], ['nicoll-drive', 201, -96],
  ['changi-coast-road', 213, -10], ['changi-coast-road', 212, 59], ['changi-coast-road', 211, 150], ['changi-coast-road', 212, 194],
  ['airport-boulevard', -151, 164], ['airport-boulevard', -152, 126], ['airport-boulevard', -150, 74], ['airport-boulevard', -108, 2], ['airport-boulevard', -58, 2], ['airport-boulevard', -30, 2],
  ['airport-boulevard', 11, 74], ['airport-boulevard', 11, 126], ['airport-boulevard', 11, 188],
  ['airport-cargo-road', -196, -52],
  ['lorong-bekukong', -3, -162],
]);
/** The land the streets are cut out of: the sea is left out of it. */
export const CHANGI_STREET_LAND: readonly PlanPoint[] = CHANGI_LAND;
