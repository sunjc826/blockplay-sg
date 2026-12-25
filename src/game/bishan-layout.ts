/** Bishan's streets, river, open ground, blocks of flats and landmark lots as built, from the `river-town` plan
 * (src/plans/bishan-river-town.ts, built on the owner's advance approval of 2026-12-16). The scene lays these out
 * and the map draws them; the plan file is the proposal and is not read by the game, so a later change to the drawing
 * does not move a built street. Where the build departs from the drawing is listed in docs/BISHAN.md,
 * "The river-town plan, as built". */
import { planPath, type PlanArea, type PlanPoint, type PlanStreet } from './level-plan';
import type { KerbedStreets } from './kerbed-streets';
import { heartlandStreets, type HeartlandFinish } from './heartland-streets';
import { roadOut } from './roads-out';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }
const rect = (minX: number, minZ: number, maxX: number, maxZ: number): Rect => ({ minX, maxX, minZ, maxZ });

// What stood before the plan and stands where it stood: the park's oval pavilion (a reviewed reference feature), the
// housing precinct with its galleries, the ground-level station and the field with the practice range.
export const BISHAN_PAVILION = { x: -60, z: -84 };
export const BISHAN_PRECINCT = { x: -60, z: 105 };
/** The precinct with its galleries, stairs and approaches: nothing new is built or planted inside it. */
export const BISHAN_PRECINCT_GROUND = rect(-116, 52, -4, 160);
export const BISHAN_STATION = { x: 200, z: 60 };
/** The practice range stands on the stadium pitch, shooting north. */
export const BISHAN_RANGE = { x: 185, z: 105 };

// The river. Its middle line, west to east: the Kallang River let out of its canal, bending across the whole park.
// Marymount Road and Bishan Road cross it on causeways.
export const BISHAN_RIVER: readonly PlanPoint[] = [[-300, -56], [-262, -52], [-228, -44], [-200, -30], [-172, -34], [-150, -50], [-132, -56], [-112, -48], [-92, -30], [-66, -22], [-40, -34], [-22, -54], [-2, -70], [22, -74], [44, -60], [56, -38], [74, -22], [98, -20], [118, -34], [134, -50], [156, -52], [180, -40], [200, -30], [226, -26], [262, -36], [300, -40]];
export const BISHAN_RIVER_LINE: readonly PlanPoint[] = planPath({ path: BISHAN_RIVER }, 6);
/** The valley: how deep the bed lies, where the water stands, and the bed's and the banks' widths, which swell and
 * narrow along the river. The bed is as deep as a body lying prone can be with its eyes still at the town's level,
 * which is the lowest a soldier's eyes may go (arena-runtime, as on Sentosa's beach). */
export const BISHAN_VALLEY = { depth: .54, water: -.15, bed: (x: number) => 6 + 1.5 * Math.sin(x * .043), bank: (x: number) => 10 + 2 * Math.cos(x * .031) };
/** The park's band of graded ground: outside it the town is level. */
export const BISHAN_PARK_BAND = rect(-300, -112, 300, 16);
/** The lotus pond of the Pond Gardens and Recycle Hill. */
export const BISHAN_POND = { x: -198, z: -88, radius: 11, bank: 6, depth: 1.1 };
export const BISHAN_HILL = { x: 196, z: -84, radius: 18, top: 4, height: 4 };
/** Where the river is crossed dry: three footbridges (from the north bank to the south) and three lines of stones. */
export const BISHAN_FOOTBRIDGES = [
  { id: 'west', name: 'West river footbridge', x: -80, from: -48, to: -4 },
  { id: 'east', name: 'East river footbridge', x: 80, from: -44, to: 0 },
  { id: 'plains', name: 'River Plains footbridge', x: 212, from: -50, to: -6 },
] as const;
export const BISHAN_STONES = [
  { id: 'pond-gardens', from: [-186, -52] as PlanPoint, to: [-186, -12] as PlanPoint },
  { id: 'middle', from: [-43, -55] as PlanPoint, to: [-19, -33] as PlanPoint },
  { id: 'gallery', from: [104, -42] as PlanPoint, to: [104, -5] as PlanPoint },
] as const;

// Ang Mo Kio's side, north of Avenue 1.
export const BISHAN_COURT = { x: -60, z: -140, width: 40, depth: 30 };
export const BISHAN_FOOD_CENTRE = rect(38, -190, 98, -160);

// The town centre.
export const BISHAN_INTERCHANGE = rect(34, 38, 118, 60);
export const BISHAN_J8 = rect(30, 76, 120, 140);
/** The way through Junction 8 at the ground, from Bishan Place to the pools, under the mall's upper floors. */
export const BISHAN_J8_ATRIUM = rect(68, 76, 82, 140);
export const BISHAN_LIBRARY = rect(-2, 62, 20, 92);
export const BISHAN_CLUB = rect(-2, 104, 21, 138);
export const BISHAN_TRACK = rect(158, 92, 212, 162);
export const BISHAN_GRANDSTAND = rect(216, 100, 230, 154);
export const BISHAN_SPORTS_HALL = rect(162, 168, 228, 184);
export const BISHAN_POOL_DECK = rect(34, 148, 126, 182);
export const BISHAN_POOLS = [rect(44, 154, 88, 170), rect(96, 154, 116, 168)] as const;
export const BISHAN_POOL_BLOCK = rect(42, 175, 118, 181);
export const BISHAN_STATION_FORECOURT = rect(154, 30, 189, 90);

// Sin Ming: Kong Meng San Phor Kark See Monastery.
export const BISHAN_MONASTERY = rect(-246, 116, -150, 176);
export const BISHAN_MONASTERY_HALLS = { main: rect(-218, 134, -182, 158), columbarium: rect(-243, 138, -233, 172), bell: rect(-240, 122, -232, 130) };
export const BISHAN_STUPA = { x: -164, z: 148, half: 8 };

/** The courts between the flats: a playground on rubber, a fitness corner beside it and hedges on two sides. */
export const BISHAN_COURTS: readonly PlanPoint[] = [[-204, -170], [204, -167], [-200, 55], [-96, 172]];

/** Paved ground. The town is grass from edge to edge under all of it (LEVEL-DESIGN principle 28). */
export const BISHAN_AREAS: readonly PlanArea[] = [
  { id: 'interchange-floor', kind: 'plaza', name: 'Bus interchange', smooth: false, outline: box(30, 30, 124, 62) },
  { id: 'bishan-place', kind: 'plaza', name: 'Bishan Place', smooth: false, outline: box(20, 62, 136, 76) },
  { id: 'library-lane', kind: 'plaza', smooth: false, outline: box(-4, 60, 30, 146) },
  { id: 'junction-8-floor', kind: 'plaza', name: 'Junction 8', smooth: false, outline: box(30, 76, 136, 146) },
  { id: 'pool-deck', kind: 'plaza', name: 'Swimming complex', smooth: false, outline: box(34, 146, 126, 182) },
  { id: 'station-forecourt', kind: 'plaza', name: 'Bishan station', smooth: false, outline: box(154, 30, 212, 90) },
  { id: 'stadium-apron', kind: 'plaza', smooth: false, outline: box(212, 96, 232, 162) },
  { id: 'sports-hall-apron', kind: 'plaza', smooth: false, outline: box(158, 162, 232, 186) },
  { id: 'monastery-court', kind: 'plaza', name: 'Kong Meng San', smooth: false, outline: box(-246, 116, -150, 176) },
  { id: 'food-centre-floor', kind: 'plaza', name: 'Mayflower market', smooth: false, outline: box(34, -194, 102, -146) },
  { id: 'shelter-court-paving', kind: 'plaza', name: 'Shelter court', smooth: false, outline: box(-84, -160, -36, -120) },
  { id: 'cafe-terrace', kind: 'plaza', smooth: false, outline: box(14, -16, 40, 6) },
  { id: 'pavilion-apron', kind: 'plaza', smooth: false, outline: box(-81, -91.5, -39, -76.5) },
];

export const BISHAN_STREETS: readonly PlanStreet[] = [
  { id: 'amk-avenue-1', name: 'Ang Mo Kio Avenue 1', kind: 'road', width: 10, path: [[-262, -132], [-225, -128], [-185, -118], [-140, -110], [-95, -107], [-50, -109], [-5, -114], [40, -112], [85, -106], [130, -108], [175, -116], [215, -112], [262, -110]] },
  { id: 'marymount-road', name: 'Marymount Road', kind: 'road', width: 10, path: [[-144, -222], [-142, -180], [-138, -140], [-140, -110], [-134, -80], [-132, -52], [-130, -20], [-134, 14], [-138, 50], [-136, 95], [-130, 140], [-128, 190], [-126, 222]] },
  { id: 'bishan-road', name: 'Bishan Road', kind: 'road', width: 10, path: [[140, -222], [138, -180], [134, -140], [132, -108], [136, -76], [134, -48], [138, -16], [142, 22], [146, 62], [144, 100], [140, 140], [136, 194], [134, 222]] },
  { id: 'bishan-street-22', name: 'Bishan Street 22', kind: 'road', width: 8, path: [[-134, 14], [-100, 22], [-60, 27], [-20, 24], [20, 19], [60, 19], [100, 22], [142, 22], [175, 18], [215, 20], [262, 16]] },
  { id: 'braddell-road', name: 'Braddell Road', kind: 'road', width: 10, path: [[-262, 186], [-200, 189], [-128, 190], [-60, 188], [0, 192], [60, 196], [136, 194], [200, 196], [262, 192]] },
  { id: 'toa-payoh-rise', name: 'Toa Payoh Rise', kind: 'road', width: 8, path: [[-95, 189], [-95, 200], [-95, 207], [-95, 214], [-95, 245]] },
  { id: 'sin-ming-avenue', name: 'Sin Ming Avenue', kind: 'road', width: 8, path: [[-287, 98], [-259, 98], [-252, 98], [-245, 98], [-236, 99.5], [-215, 107], [-175, 104], [-136, 100]] },
  { id: 'north-bank-path', name: 'Park connector', kind: 'walk', width: 4, path: [[-256, -74], [-228, -72], [-200, -62], [-172, -64], [-150, -78], [-134, -84], [-112, -80], [-84, -74], [-34, -74], [-20, -82], [-6, -94], [18, -98], [48, -89], [67, -65], [84, -50], [104, -50], [118, -64], [134, -82], [152, -78], [170, -71], [188, -62], [212, -52], [238, -50], [256, -52]] },
  { id: 'south-bank-path', name: 'River path', kind: 'walk', width: 3, path: [[-256, -20], [-232, -18], [-205, -8], [-176, -10], [-152, -26], [-131, -32], [-112, -23], [-96, -8], [-66, 0], [-38, -8], [-14, -32], [6, -47], [26, -47], [33, -36], [50, -14], [72, 1], [100, 1], [120, -12], [137, -26], [160, -26], [184, -13], [206, -6], [240, -6], [256, -8]] },
  { id: 'pond-loop', kind: 'walk', width: 3, path: [[-190, -64], [-176, -76], [-176, -94], [-188, -108], [-208, -108], [-220, -96], [-220, -80], [-210, -68]] },
  { id: 'bridge-west-walk', kind: 'walk', width: 3, path: [[-82, -74], [-80, -50]] },
  { id: 'stones-walk', kind: 'walk', width: 3, path: [[-42, -74], [-41, -57]] },
  { id: 'pavilion-walk', kind: 'walk', width: 3, path: [[-60, -100], [-60, -92]] },
  { id: 'cafe-walk', kind: 'walk', width: 3, path: [[27, 10], [27, 6]] },
  { id: 'bishan-place-lane', name: 'Bishan Place', kind: 'walk', width: 6, path: [[25, 31], [25, 62], [25, 110], [25, 146], [28, 186]] },
  { id: 'linkway-station', name: 'Covered walk', kind: 'walk', width: 3, path: [[122, 69], [154, 69], [187, 62]] },
  { id: 'linkway-court', kind: 'walk', width: 3, path: [[-60, -117.4], [-60, -121]] },
  { id: 'linkway-amk-west', kind: 'walk', width: 3, path: [[-196, -140], [-206, -158], [-202, -184]] },
  { id: 'linkway-amk-east', kind: 'walk', width: 3, path: [[196, -134], [206, -154], [202, -184]] },
  { id: 'linkway-market', kind: 'walk', width: 3, path: [[68, -118], [70, -124]] },
  { id: 'linkway-sin-ming', kind: 'walk', width: 3, path: [[-196, 30], [-212, 54], [-200, 80]] },
  { id: 'precinct-approach', kind: 'walk', width: 4, path: [[-100, 36], [-100, 55]] },
  { id: 'checkpoint-walk', kind: 'walk', width: 4, path: [[-60, 160], [-60, 180]] },
  { id: 'monastery-approach', kind: 'walk', width: 4, path: [[-198, 110], [-198, 116]] },
  { id: 'stadium-walk', kind: 'walk', width: 4, path: [[150, 96], [150, 130], [152, 164]] },
];

/** The roads a map, the lamps and the cars follow. A car cannot stand on the district's edge, so lines stop short of it. */
export const BISHAN_MAP_ROADS = BISHAN_STREETS.filter(street => street.kind === 'road')
  .map(street => ({ points: planPath(street, 3)
    .map(([x, z]) => ({ x: Math.round(Math.max(-247, Math.min(247, x)) * 10) / 10, z: Math.round(Math.max(-202, Math.min(202, z)) * 10) / 10 }))
    .filter((point, i, all) => !i || point.x !== all[i - 1].x || point.z !== all[i - 1].z) }));

/** A block of flats: its middle, its long side, its depth, its turn in degrees off the x axis (clockwise on the map)
 * and how many metres of flat stand over the void deck. */
export interface BishanSlab { id: string; x: number; z: number; long: number; deep: number; turn: number; height: number; number: number }
const slabs: readonly (readonly [string, number, number, number, number, number, number])[] = [
  ['aw-north', -200, -192, 60, 13, 3, 36], ['aw-west', -240, -166, 40, 13, 90, 30], ['aw-south', -196, -148, 50, 13, -5, 42],
  ['court-north', -60, -188, 70, 13, 2, 39], ['court-west', -112, -150, 50, 13, 88, 33], ['court-east', -8, -152, 50, 13, 94, 45],
  ['mf-south', 68, -134, 56, 13, -3, 36], ['mf-east', 116, -172, 46, 13, 90, 42],
  ['ne-north', 200, -192, 58, 13, -3, 33], ['ne-east', 242, -160, 44, 13, 88, 45], ['ne-south', 196, -142, 50, 13, 5, 39],
  ['sm-north', -196, 22, 58, 13, 4, 42], ['sm-west', -240, 56, 44, 13, 90, 33], ['sm-south', -200, 88, 54, 13, -4, 36], ['sm-east', -160, 56, 40, 13, 94, 45],
  ['st14', 238, 60, 50, 13, 90, 39],
];
export const BISHAN_SLABS: readonly BishanSlab[] = slabs.map(([id, x, z, long, deep, turn, height], i) => ({ id, x, z, long, deep, turn, height, number: 100 + i * 7 }));
/** The void deck's height, and where things stand at the foot of every slab, along its length from the middle. */
export const BISHAN_SLAB_FOOT = { deck: 3.4, shopFrom: 8, lobby: [-1.5, 3.5] as const };

export const BISHAN_LAND: readonly PlanPoint[] = box(-305, -260, 305, 260);

/**
 * How each road's edges are finished (kerbed-streets), within the plan's three metres of pavement. Bishan Street 22
 * past Junction 8, the interchange and Bishan Place is the town centre's street: kerbs painted black and white and
 * granite pavers to the kerb. Braddell Road, the expressway-like road along the south edge, has grey kerbs and a
 * clipped hedge in its verge. Marymount Road and Bishan Road, which cross the park on their causeways, are estate roads
 * with grey kerbs, a grass verge and a concrete path out to the causeways' rails; Sin Ming Avenue has a grass verge
 * and painted kerbs. Ang Mo Kio Avenue 1 along the park's north side, with its bus stops, has a concrete path to the
 * kerb and nothing planted.
 */
const FINISH: Record<string, HeartlandFinish> = {
  'bishan-street-22': { kerb: 'painted', verge: 'none', footway: 'pavers' },
  'braddell-road': { kerb: 'plain', verge: 'hedge', vergeWidth: 1.2, footway: 'concrete' },
  'marymount-road': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'bishan-road': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'toa-payoh-rise': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete', outs: [roadOut('bishan-to-toa-payoh')] },
  'sin-ming-avenue': { kerb: 'painted', verge: 'grass', vergeWidth: 1.2, footway: 'concrete', outs: [roadOut('bishan-to-upper-thomson')] },
  'amk-avenue-1': { kerb: 'plain', verge: 'none', footway: 'concrete' },
};
/** The roads at street level: carriageways a kerb below the pavements, on over the park's causeways, and the zebras
 * where the park connector and the river path cross the two causeway roads, where Bishan Place and the precinct's
 * approach meet Street 22, and at the station's covered walk on Bishan Road. */
export const BISHAN_KERBED: KerbedStreets = heartlandStreets(BISHAN_STREETS, FINISH, [
  ['marymount-road', -134.7, -83.9], ['marymount-road', -130.3, -31.9], ['bishan-road', 135.4, -82.4], ['bishan-road', 136.7, -25.8],
  ['bishan-road', 146, 69.5], ['bishan-street-22', 25, 19], ['bishan-street-22', -100, 22],
]);
