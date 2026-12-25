/** Toa Payoh's streets, open ground, water, blocks of flats and landmark lots as built, from the `town` plan
 * (src/plans/toa-payoh-town.ts, built on the owner's advance approval of 2026-12-16 and "Go on with Toa Payoh" of
 * 2026-12-19). The scene lays these out and the map draws them; the plan file is the proposal and is not read by the
 * game, so a later change to the drawing does not move a built street. Where the build departs from the drawing is
 * listed in docs/TOA-PAYOH.md, "The town plan, as built". */
import { roadOut } from './roads-out';
import { planOutline, planPath, type PlanArea, type PlanPoint, type PlanStreet } from './level-plan';
import type { KerbedStreets } from './kerbed-streets';
import { heartlandStreets, withoutWater, type HeartlandFinish } from './heartland-streets';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }
const rect = (minX: number, minZ: number, maxX: number, maxZ: number): Rect => ({ minX, maxX, minZ, maxZ });
export const toaPayohRing = (x: number, z: number, radius: number, sides = 24): PlanPoint[] => Array.from({ length: sides }, (_, i) => [Math.round((x + Math.cos(i / sides * Math.PI * 2) * radius) * 10) / 10, Math.round((z + Math.sin(i / sides * Math.PI * 2) * radius) * 10) / 10] as const);

// What stood before the plan and stands where it stood: the dragon court between its two blocks, the lookout, the
// pond's place, the Y-shaped block and the school field with the practice range.
export const TOA_PAYOH_DRAGON = { x: 50, z: -50 };
/** The dragon court with its blocks, galleries and stairs: nothing new is built or planted inside it. */
export const TOA_PAYOH_DRAGON_PRECINCT = rect(-8, -122, 108, 19);
export const TOA_PAYOH_LOOKOUT = { x: -180, z: -20 };
export const TOA_PAYOH_Y_BLOCK = { x: -70, z: 62 };
export const TOA_PAYOH_SCHOOL_FIELD = rect(130, 30, 210, 100);

// Toa Payoh Central.
/** The Hub's whole lot: the podium under the towers, the way through, and the bus interchange. */
export const TOA_PAYOH_HUB = rect(-212, -196, -128, -120);
export const TOA_PAYOH_HUB_PODIUM = rect(-212, -196, -128, -166);
/** The way through the Hub at the ground, from Lorong 2 to the mall, with the interchange's concourse on its south side. */
export const TOA_PAYOH_HUB_ATRIUM = rect(-212, -166, -128, -144);
export const TOA_PAYOH_HUB_TOWERS = [{ ...rect(-208, -194, -180, -168), height: 88 }, { ...rect(-172, -194, -146, -168), height: 70 }] as const;
export const TOA_PAYOH_INTERCHANGE = rect(-212, -144, -150, -120);
export const TOA_PAYOH_HUB_CORNER = rect(-150, -144, -128, -120);
export const TOA_PAYOH_STATION = rect(-121, -136, -111, -124);
export const TOA_PAYOH_LIBRARY = rect(-118, -204, -72, -186);
export const TOA_PAYOH_AMPHITHEATRE = { x: -68, z: -174, radius: 9 };
/** A row of shops with flats over it: middle, length, depth and turn, like a block of flats. */
export const TOA_PAYOH_SHOP_ROWS = [{ id: 'mall-row-a', x: -98, z: -143, long: 38, deep: 12, turn: 92 }, { id: 'mall-row-b', x: -74, z: -143, long: 38, deep: 12, turn: 88 }] as const;
export const TOA_PAYOH_POINT_BLOCKS = [{ id: 'point-block-1', x: -44, z: -146, long: 22, deep: 22, turn: 6, height: 74, number: 79 }, { id: 'point-block-2', x: -40, z: -192, long: 22, deep: 22, turn: -4, height: 74, number: 81 }] as const;

// The Lorong 8 market and food centre.
export const TOA_PAYOH_FOOD_CENTRE = rect(150, -168, 206, -134);
export const TOA_PAYOH_MARKET_HALL = rect(150, -202, 206, -178);
export const TOA_PAYOH_MARKET_CAR_PARK = rect(156, -129, 214, -113);

// South of Jalan Toa Payoh.
export const TOA_PAYOH_TEMPLE = rect(48, 46, 88, 72);
export const TOA_PAYOH_OPERA_STAGE = rect(60, 94, 76, 102);
export const TOA_PAYOH_CLUB = rect(-8, 44, 26, 70);
export const TOA_PAYOH_HARD_COURT = rect(-6, 76, 24, 98);
export const TOA_PAYOH_SCHOOL = rect(224, 36, 244, 96);
export const TOA_PAYOH_MONASTERY = rect(134, 116, 246, 202);
export const TOA_PAYOH_MONASTERY_HALLS = { gate: rect(178, 122, 202, 132), main: rect(172, 146, 208, 170), dharma: rect(170, 184, 210, 198), bell: rect(214, 132, 222, 140), drum: rect(214, 174, 222, 182), quarters: rect(230, 142, 242, 190) };
export const TOA_PAYOH_PAGODA = { x: 150, z: 176, radius: 6.5 };
export const TOA_PAYOH_TRACK = rect(-240, 34, -152, 88);
export const TOA_PAYOH_GRANDSTAND = rect(-232, 92, -160, 104);
export const TOA_PAYOH_POOL_DECK = rect(-238, 120, -150, 182);
export const TOA_PAYOH_POOLS = [rect(-228, 130, -186, 150), rect(-178, 132, -158, 148)] as const;
export const TOA_PAYOH_POOL_STAND = rect(-232, 158, -158, 172);
export const TOA_PAYOH_SPORTS_HALL = rect(-226, 187, -176, 204);
export const TOA_PAYOH_PAVILION = { x: -144, z: -60, radius: 5 };
/** The practice range stands on the school field, shooting north. */
export const TOA_PAYOH_RANGE = { x: 170, z: 65 };

/** The courts between the flats: a playground on rubber, a fitness corner beside it and hedges on two sides. */
export const TOA_PAYOH_COURTS: readonly PlanPoint[] = [[-78, -52], [58, -173], [206, -58], [40, 153], [-76, 154]];

/** Paved ground. The town is grass from edge to edge under all of it (LEVEL-DESIGN principle 28). */
export const TOA_PAYOH_AREAS: readonly PlanArea[] = [
  { id: 'hub-floor', kind: 'plaza', name: 'HDB Hub', smooth: false, outline: box(-212, -196, -128, -113) },
  { id: 'central-mall-paving', kind: 'plaza', name: 'Toa Payoh Central', smooth: false, outline: box(-128, -164, -60, -113) },
  { id: 'library-square-paving', kind: 'plaza', name: 'Library square', smooth: false, outline: box(-128, -206, -58, -164) },
  { id: 'market-floor', kind: 'plaza', name: 'Lorong 8 market', smooth: false, outline: box(138, -206, 222, -130) },
  { id: 'market-car-park', kind: 'plaza', smooth: false, outline: box(156, -129, 214, -113) },
  { id: 'temple-forecourt', kind: 'plaza', name: 'United Temple', smooth: false, outline: box(40, 42, 96, 104) },
  { id: 'club-court', kind: 'plaza', name: 'Community club', smooth: false, outline: box(-10, 42, 28, 100) },
  { id: 'monastery-court', kind: 'plaza', name: 'Shuang Lin Monastery', smooth: false, outline: box(166, 116, 246, 202) },
  { id: 'monastery-walk', kind: 'plaza', smooth: false, outline: box(136, 116, 166, 160) },
  { id: 'pool-deck', kind: 'plaza', name: 'Swimming complex', smooth: false, outline: box(-238, 120, -150, 182) },
  { id: 'stadium-apron', kind: 'plaza', smooth: false, outline: box(-236, 88, -156, 108) },
];
export const TOA_PAYOH_PARK: readonly PlanPoint[] = [[-247, -94], [-200, -97], [-152, -95], [-138, -82], [-135, -46], [-139, -14], [-160, -5], [-205, -6], [-222, -15], [-236, -26], [-248, -28], [-250, -50]];
export const TOA_PAYOH_MONASTERY_GARDEN = rect(136, 160, 166, 200);

export const TOA_PAYOH_STREETS: readonly PlanStreet[] = [
  { id: 'lorong-6', name: 'Toa Payoh Lorong 6', kind: 'road', width: 10, path: [[-262, -106], [-225, -108], [-185, -105], [-140, -107], [-95, -114], [-50, -124], [-12, -130], [30, -134], [65, -134], [100, -129], [128, -114], [144, -88], [148, -50], [146, -14], [148, 19]] },
  { id: 'jalan-toa-payoh', name: 'Jalan Toa Payoh', kind: 'road', width: 10, path: [[-279.26, -18], [-262, -18], [-255, -18], [-249, -18], [-242, -17], [-232, -12], [-216, -1], [-200, 3], [-170, 6], [-135, 12], [-100, 10], [-60, 14], [-30, 20], [10, 27], [55, 31], [100, 27], [140, 20], [180, 12], [210, 5], [230, 1], [262, -1]] },
  { id: 'lorong-4', name: 'Toa Payoh Lorong 4', kind: 'road', width: 10, path: [[-14, -245], [-14, -214], [-14, -207], [-14, -200], [-12.5, -191], [-5, -172], [-3, -155], [-10, -131], [-18, -100], [-22, -60], [-21, -20], [-26, 18], [-25, 60], [-30, 100], [-46, 140], [-56, 164], [-57.4, 176], [-55.6, 187], [-53, 195.6], [-52.1, 200], [-52, 203.5], [-52, 207], [-52, 212], [-52, 220], [-52, 242]] },
  { id: 'lorong-2', name: 'Toa Payoh Lorong 2', kind: 'road', width: 8, path: [[-228, -222], [-226, -180], [-230, -145], [-227, -107]] },
  { id: 'lorong-8', name: 'Toa Payoh Lorong 8', kind: 'road', width: 8, path: [[118, -222], [120, -185], [126, -150], [128, -114]] },
  { id: 'kim-keat-avenue', name: 'Kim Keat Avenue', kind: 'road', width: 8, path: [[104, 27], [108, 62], [114, 100], [110, 140], [102, 180], [100, 222]] },
  { id: 'lorong-1', name: 'Toa Payoh Lorong 1', kind: 'road', width: 8, path: [[-135, 12], [-132, 50], [-126, 90], [-128, 130], [-134, 172], [-132, 222]] },
  { id: 'central-mall', name: 'Toa Payoh Central mall', kind: 'walk', width: 6, path: [[-116, -113], [-117, -140], [-114, -162], [-106, -176]] },
  { id: 'central-lane', kind: 'walk', width: 4, path: [[-86, -113], [-86, -140], [-85, -164]] },
  { id: 'linkway-5', name: 'Covered walk', kind: 'walk', width: 3, path: [[-112, -100], [-104, -76], [-98, -56], [-93, -38], [-66, -34], [-40, -36], [-31, -42]] },
  { id: 'linkway-dragon', kind: 'walk', width: 3, path: [[-13, -46], [-9, -52]] },
  { id: 'park-loop', kind: 'walk', width: 3, path: [[-151, -89], [-142, -72], [-140, -46], [-146, -24], [-164, -11], [-196, -9], [-214, -11]] },
  { id: 'park-gate', kind: 'walk', width: 3, path: [[-160, -97], [-160, -90]] },
  { id: 'linkway-4', kind: 'walk', width: 3, path: [[30, -146], [36, -164], [40, -184]] },
  { id: 'linkway-7', kind: 'walk', width: 3, path: [[180, -90], [184, -60], [188, -28]] },
  { id: 'linkway-kk', kind: 'walk', width: 3, path: [[40, 122], [18, 150], [30, 186]] },
  { id: 'linkway-1', kind: 'walk', width: 3, path: [[-80, 122], [-96, 152], [-92, 188]] },
  { id: 'market-walk', kind: 'walk', width: 3, path: [[137, -104], [145, -118], [147, -132]] },
  { id: 'stadium-walk', kind: 'walk', width: 4, path: [[-196, 11], [-197, 22], [-196, 34]] },
  { id: 'monastery-approach', kind: 'walk', width: 4, path: [[190, 100], [191, 108], [190, 116]] },
  { id: 'temple-approach', kind: 'walk', width: 4, path: [[68, 39], [68, 42]] },
];

/** The roads a map, the lamps and the cars follow. A car cannot stand on the district's edge, so lines stop short of it. */
export const TOA_PAYOH_MAP_ROADS = TOA_PAYOH_STREETS.filter(street => street.kind === 'road')
  .map(street => ({ points: planPath(street, 3)
    .map(([x, z]) => ({ x: Math.round(Math.max(-247, Math.min(247, x)) * 10) / 10, z: Math.round(Math.max(-202, Math.min(202, z)) * 10) / 10 }))
    .filter((point, i, all) => !i || point.x !== all[i - 1].x || point.z !== all[i - 1].z) }));

/** A block of flats: its middle, its long side, its depth, its turn in degrees off the x axis (clockwise on the map)
 * and how many metres of flat stand over the void deck. */
export interface ToaPayohSlab { id: string; x: number; z: number; long: number; deep: number; turn: number; height: number; number: number }
const slabs: readonly (readonly [string, number, number, number, number, number, number])[] = [
  ['l5-north', -82, -90, 62, 13, -8, 33], ['l5-west', -122, -50, 48, 13, 86, 27], ['l5-south', -80, -12, 58, 13, 4, 30], ['l5-east', -42, -60, 40, 13, 93, 36],
  ['l4-north', 44, -192, 56, 13, 3, 36], ['l4-east', 92, -170, 44, 13, 88, 30], ['l4-south', 40, -154, 50, 13, -4, 27],
  ['l8-shops', 230, -158, 64, 13, 90, 30],
  ['l7-north', 204, -98, 58, 13, -4, 33], ['l7-east', 238, -56, 48, 13, 88, 27], ['l7-south', 200, -20, 54, 13, -8, 36], ['l7-west', 168, -58, 42, 13, 94, 30],
  ['kk-north', 40, 114, 60, 13, 3, 30], ['kk-east', 84, 152, 46, 13, 88, 36], ['kk-south', 34, 194, 60, 13, -3, 27], ['kk-west', -10, 152, 44, 13, 94, 33],
  ['l1-north', -80, 114, 50, 13, -4, 27], ['l1-west', -108, 154, 44, 13, 88, 33], ['l1-south', -92, 196, 40, 13, 3, 30],
];
export const TOA_PAYOH_SLABS: readonly ToaPayohSlab[] = slabs.map(([id, x, z, long, deep, turn, height], i) => ({ id, x, z, long, deep, turn, height, number: 30 + i * 4 }));
/** The void deck's height, and where things stand at the foot of every slab, along its length from the middle. */
export const TOA_PAYOH_SLAB_FOOT = { deck: 3.4, shopFrom: 8, lobby: [-1.5, 3.5] as const };

// Water. The pond keeps its place between its two walks and loses its corners; the pools are new.
export const TOA_PAYOH_POND: readonly PlanPoint[] = planOutline({ outline: [[-205, -66], [-200, -79], [-184, -84.5], [-166, -83], [-156, -74], [-155, -60], [-162, -49.5], [-180, -47.5], [-198, -51]] }, 4);
export const TOA_PAYOH_LAND: readonly PlanPoint[] = box(-305, -260, 305, 260);
const insideOutline = (outline: readonly PlanPoint[], x: number, z: number) => {
  let hit = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const a = outline[i], b = outline[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit; }
  return hit;
};
export const insideToaPayohWater = (x: number, z: number) => insideOutline(TOA_PAYOH_POND, x, z) || TOA_PAYOH_POOLS.some(pool => x > pool.minX && x < pool.maxX && z > pool.minZ && z < pool.maxZ);

/**
 * How each road's edges are finished (kerbed-streets), within the plan's three metres of pavement. Lorong 6 past
 * Toa Payoh Central, the interchange and the station is the town centre's street: kerbs painted black and white and
 * granite pavers to the kerb. Jalan Toa Payoh, the arterial road across the town, has grey kerbs and a clipped hedge
 * in its verge. Lorong 4, Kim Keat Avenue and the short Lorongs 2 and 8 are estate roads with a grass verge and a
 * concrete path, Lorong 2's and Lorong 8's kerbs painted; Lorong 1 has a plain concrete path to the kerb.
 */
const FINISH: Record<string, HeartlandFinish> = {
  'lorong-6': { kerb: 'painted', verge: 'none', footway: 'pavers' },
  'jalan-toa-payoh': { kerb: 'plain', verge: 'hedge', vergeWidth: 1.2, footway: 'concrete', outs: [roadOut('toa-payoh-to-bukit-timah')] },
  'lorong-4': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete', outs: [roadOut('toa-payoh-to-bishan'), roadOut('toa-payoh-to-orchard')] },
  'lorong-2': { kerb: 'painted', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'lorong-8': { kerb: 'painted', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'kim-keat-avenue': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'lorong-1': { kerb: 'plain', verge: 'none', footway: 'concrete' },
};
/** The roads at street level: carriageways a kerb below the pavements, and the zebras where the mall, the back lane
 * and the covered walk to the dragon meet Lorong 6 and Lorong 4, and at the park's paver path, the stadium and the
 * temple on Jalan Toa Payoh. */
export const TOA_PAYOH_KERBED: KerbedStreets = heartlandStreets(TOA_PAYOH_STREETS, FINISH, [
  ['lorong-6', -114, -110], ['lorong-6', -86, -116], ['lorong-4', -22, -44], ['jalan-toa-payoh', -218, 3], ['jalan-toa-payoh', -196, 3], ['jalan-toa-payoh', 68, 31],
]);
/** The land the streets are cut out of: the pond and the pools are left out, so nothing of the streets' bed lies
 * under their water. */
export const TOA_PAYOH_STREET_LAND: readonly PlanPoint[] = withoutWater(TOA_PAYOH_LAND, [TOA_PAYOH_POND, ...TOA_PAYOH_POOLS.map(p => box(p.minX, p.minZ, p.maxX, p.maxZ))]);
