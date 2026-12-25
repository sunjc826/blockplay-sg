/** Tampines's streets, open ground, water, blocks of flats and landmark lots as built, from the `town` plan
 * (src/plans/tampines-town.ts, built on the owner's advance approval of 2026-12-16). The scene lays these out and the
 * map draws them; the plan file is the proposal and is not read by the game, so a later change to the drawing does not
 * move a built street. Where the build departs from the drawing is listed in docs/TAMPINES.md, "The town plan, as
 * built". */
import { planOutline, planPath, type PlanArea, type PlanPoint, type PlanStreet } from './level-plan';
import type { KerbedStreets } from './kerbed-streets';
import { heartlandStreets, withoutWater, type HeartlandFinish } from './heartland-streets';
import { roadOut } from './roads-out';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const ring = (x: number, z: number, radius: number, sides = 24): PlanPoint[] => Array.from({ length: sides }, (_, i) => [Math.round((x + Math.cos(i / sides * Math.PI * 2) * radius) * 10) / 10, Math.round((z + Math.sin(i / sides * Math.PI * 2) * radius) * 10) / 10] as const);
export interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }
const rect = (minX: number, minZ: number, maxX: number, maxZ: number): Rect => ({ minX, maxX, minZ, maxZ });

// The landmarks' lots. The market and the Hub stand where they stood before the plan.
export const TAMPINES_MARKET = { x: -80, z: -40, radius: 26 };
export const TAMPINES_HUB = { x: 55, z: -40 };
/** The Hub's court, marked out as the field and the running track round it. */
export const TAMPINES_FIELD = rect(26, -61.5, 84, -18.5);
export const TAMPINES_MARKET_ROWS = { west: rect(-137, -66, -125, -14), south: rect(-112, 4, -48, 16), east: rect(-43, -62, -31, -18) };
export const TAMPINES_CAR_PARK_LOT = rect(-110, -87, -50, -76);
export const TAMPINES_CENTURY = rect(-4, 40, 46, 84);
/** The way through Century Square at ground level, from Avenue 4 to the square. */
export const TAMPINES_CENTURY_ARCADE = { minZ: 58, maxZ: 66 };
export const TAMPINES_INTERCHANGE = rect(64, 34, 124, 66);
export const TAMPINES_MALL = rect(134, 38, 182, 90);
export const TAMPINES_STATION = rect(48, 90, 112, 110);
export const TAMPINES_ONE = rect(14, 116, 68, 160);
export const TAMPINES_TOWERS = [{ ...rect(92, 118, 120, 150), height: 60 }, { ...rect(136, 114, 170, 144), height: 46 }] as const;
export const TAMPINES_SQUARE = rect(46, 66, 134, 92);
export const TAMPINES_MSCP = rect(-140, -200, -104, -152);
export const TAMPINES_PAVILION = { x: 22, z: -147, width: 16, depth: 10 };
export const TAMPINES_PLAYGROUND = { x: 50, z: -165, radius: 17 };
export const TAMPINES_VIADUCT = { z: 100, width: 12, deck: 10 };
/** The practice range stands on the Eco Green, shooting north. */
export const TAMPINES_RANGE = { x: -188, z: 152 };

/** The courts between the flats: a playground on rubber, a fitness corner beside it and hedges on two sides. */
export const TAMPINES_COURTS: readonly PlanPoint[] = [[-190, -38], [-234, 82], [-101, 78], [-91, 158], [196, -38], [-188, -160], [-69, -160], [216, 60], [214, 158]];

/** Paved ground. The town is grass from edge to edge under all of it (LEVEL-DESIGN principle 28). */
export const TAMPINES_AREAS: readonly PlanArea[] = [
  { id: 'market-floor', kind: 'plaza', name: 'Round Market', smooth: false, outline: box(-114, -74, -46, -6) },
  { id: 'market-car-park', kind: 'plaza', smooth: false, outline: box(-110, -87, -50, -76) },
  { id: 'market-west-apron', kind: 'plaza', smooth: false, outline: box(-137, -66, -114, -14) },
  { id: 'market-south-apron', kind: 'plaza', smooth: false, outline: box(-112, -6, -48, 16) },
  { id: 'market-east-apron', kind: 'plaza', smooth: false, outline: box(-46, -62, -31, -18) },
  { id: 'town-square-paving', kind: 'plaza', name: 'Town square', smooth: false, outline: box(46, 66, 134, 92) },
  { id: 'station-concourse', kind: 'plaza', smooth: false, outline: box(-10, 90, 186, 112) },
  { id: 'century-forecourt', kind: 'plaza', smooth: false, outline: box(-10, 34, 64, 90) },
  { id: 'interchange-floor', kind: 'plaza', smooth: false, outline: box(64, 30, 128, 66) },
  { id: 'mall-forecourt', kind: 'plaza', smooth: false, outline: box(128, 32, 188, 92) },
  { id: 'south-walk', kind: 'plaza', smooth: false, outline: box(8, 112, 178, 164) },
  { id: 'car-park-apron', kind: 'plaza', smooth: false, outline: box(-144, -204, -100, -148) },
];
export const TAMPINES_PARK: readonly PlanPoint[] = [[-6, -206], [40, -211], [90, -207], [108, -180], [104, -140], [98, -121], [50, -117], [0, -119], [-8, -150]];
export const TAMPINES_ECO_GREEN: readonly PlanPoint[] = [[-252, 114], [-200, 111], [-150, 114], [-143, 140], [-142, 180], [-146, 207], [-200, 211], [-252, 207]];
export const TAMPINES_QUARRY_BANK: readonly PlanPoint[] = [[140, -170], [154, -200], [186, -212], [218, -210], [248, -192], [256, -158], [248, -124], [216, -108], [180, -110], [150, -126], [138, -150]];

export const TAMPINES_STREETS: readonly PlanStreet[] = [
  { id: 'avenue-5', name: 'Tampines Avenue 5', kind: 'road', width: 10, path: [[-260, 44], [-215, 38], [-170, 30], [-125, 28], [-80, 30], [-35, 26], [10, 22], [55, 23], [105, 22], [150, 14], [195, 8], [235, 10], [260, 14]] },
  { id: 'street-82', name: 'Tampines Street 82', kind: 'road', width: 8, path: [[-292, -92], [-264, -92], [-257, -92], [-250, -92], [-241, -93.5], [-221, -102.5], [-205, -103.5], [-170, -98], [-125, -94], [-80, -96], [-35, -102], [10, -106], [55, -108], [105, -104], [150, -96], [190, -80], [223, -62], [240, -58.6], [250, -58], [257, -58], [264, -58], [292, -58]] },
  { id: 'avenue-4', name: 'Tampines Avenue 4', kind: 'road', width: 10, path: [[-30, -220], [-28, -170], [-20, -130], [-18, -100], [-17, -60], [-17, -20], [-16, 10], [-18, 26], [-24, 60], [-34, 100], [-36, 140], [-30, 180], [-28, 220]] },
  { id: 'street-83', name: 'Tampines Street 83', kind: 'road', width: 8, path: [[124, -220], [122, -170], [116, -130], [114, -104], [113, -60], [114, -20], [112, 21]] },
  { id: 'central-1', name: 'Tampines Central 1', kind: 'road', width: 8, path: [[-35, 148], [0, 166], [50, 172], [100, 170], [150, 166], [184, 150], [196, 110], [198, 70], [196, 30], [195, 8]] },
  { id: 'street-11', name: 'Tampines Street 11', kind: 'road', width: 8, path: [[-150, -96], [-148, -60], [-150, -20], [-154, 10], [-152, 29], [-146, 60], [-136, 100], [-128, 140], [-126, 180], [-128, 220]] },
  { id: 'park-connector', name: 'Park connector', kind: 'walk', width: 3, path: [[-252, 109], [-180, 108], [-100, 109.5], [-20, 108.5], [0, 109]] },
  { id: 'town-spine', name: 'Tampines Central walk', kind: 'walk', width: 5, path: [[55, 11], [54, 36], [56, 66], [62, 90], [78, 112], [80, 140], [84, 166]] },
  { id: 'park-loop', kind: 'walk', width: 3, path: [[10, -130], [40, -127], [80, -131], [97, -156], [90, -190], [56, -202], [18, -196], [3, -168], [10, -130]] },
  { id: 'park-to-hub', kind: 'walk', width: 4, path: [[52, -128], [55, -112], [55, -88]] },
  { id: 'quarry-track', kind: 'walk', width: 3, path: [[144, -170], [156, -196], [186, -208], [216, -206], [244, -190], [252, -158], [244, -126], [216, -111], [182, -113], [154, -128], [143, -150], [144, -170]] },
  { id: 'eco-trail', kind: 'walk', width: 3, path: [[-146, 118], [-170, 124], [-204, 119], [-238, 132], [-244, 170], [-220, 201], [-172, 205], [-148, 192]] },
  { id: 'market-walk-west', kind: 'walk', width: 3, path: [[-114, -10], [-130, -7], [-143, -9]] },
  { id: 'market-walk-south', kind: 'walk', width: 3, path: [[-80, -6], [-79, 4]] },
  { id: 'linkway-81', kind: 'walk', width: 3, path: [[-204, -64], [-207, -40], [-203, -10]] },
  { id: 'linkway-12', kind: 'walk', width: 3, path: [[-214, 68], [-202, 74], [-190, 76]] },
  { id: 'linkway-21', kind: 'walk', width: 3, path: [[-88, 60], [-84, 76], [-70, 86], [-58, 86]] },
  { id: 'linkway-22', kind: 'walk', width: 3, path: [[-82, 128], [-79, 158], [-80, 188]] },
  { id: 'linkway-east', kind: 'walk', width: 3, path: [[158, -60], [176, -42], [177, -24]] },
  { id: 'linkway-north', kind: 'walk', width: 3, path: [[-204, -188], [-206, -160], [-200, -132]] },
  { id: 'linkway-83', kind: 'walk', width: 3, path: [[-74, -186], [-82, -160], [-100, -132]] },
  { id: 'linkway-45', kind: 'walk', width: 3, path: [[228, 80], [226, 98], [230, 116]] },
];

/** The roads a map, the lamps and the cars follow. A car cannot stand on the district's edge, so lines stop short of it. */
export const TAMPINES_MAP_ROADS = TAMPINES_STREETS.filter(street => street.kind === 'road')
  .map(street => ({ points: planPath(street, 3)
    .map(([x, z]) => ({ x: Math.round(Math.max(-252, Math.min(252, x)) * 10) / 10, z: Math.round(Math.max(-207, Math.min(207, z)) * 10) / 10 }))
    .filter((point, i, all) => !i || point.x !== all[i - 1].x || point.z !== all[i - 1].z) }));

/** A block of flats: its middle, its long side, its depth, its turn in degrees off the x axis (clockwise on the map)
 * and how many metres of flat stand over the void deck. */
export interface TampinesSlab { id: string; x: number; z: number; long: number; deep: number; turn: number; height: number; number: number }
const slabs: readonly (readonly [string, number, number, number, number, number, number])[] = [
  ['p1-north', -204, -72, 62, 13, 4, 40], ['p1-west', -238, -36, 46, 13, 88, 44], ['p1-south', -202, -2, 58, 13, -5, 37], ['p1-east', -170, -38, 40, 13, 96, 47],
  ['p2-north', -214, 60, 54, 13, -6, 40], ['p2-south', -186, 84, 56, 13, 5, 44],
  ['p3-north', -88, 52, 60, 13, 3, 44], ['p3-east', -50, 74, 34, 13, 92, 37], ['p3-west', -122, 76, 32, 13, 84, 40],
  ['p4-north', -82, 120, 52, 13, -3, 37], ['p4-west', -108, 158, 44, 13, 88, 47], ['p4-south', -80, 196, 56, 13, 4, 40], ['p4-east', -54, 158, 40, 13, 94, 44],
  ['p5-north', 156, -70, 50, 13, 12, 44], ['p5-east', 222, -28, 40, 13, 96, 40], ['p5-south', 176, -14, 56, 13, -4, 37], ['p5-west', 136, -34, 36, 13, 88, 47],
  ['p6-north', 232, 36, 40, 13, -4, 40], ['p6-south', 232, 72, 36, 13, 92, 44],
  ['p7-north', 230, 124, 44, 13, 5, 37], ['p7-east', 238, 168, 44, 13, 90, 47], ['p7-south', 150, 197, 60, 13, -3, 40], ['p7-west', 60, 198, 64, 13, 2, 44],
  ['p8-north', -204, -196, 62, 13, -3, 44], ['p8-west', -240, -158, 44, 13, 88, 40], ['p8-south', -200, -124, 56, 13, 5, 47], ['p8-east', -166, -160, 40, 13, 95, 37],
  ['p9-north', -72, -194, 56, 13, 3, 40], ['p9-east', -50, -148, 44, 13, 86, 44], ['p9-south', -104, -124, 52, 13, -4, 37],
];
export const TAMPINES_SLABS: readonly TampinesSlab[] = slabs.map(([id, x, z, long, deep, turn, height], i) => ({ id, x, z, long, deep, turn, height, number: 801 + i * 3 }));
/** Where things stand at the foot of every slab, along its length from the middle. Between them the void deck is open. */
export const TAMPINES_SLAB_FOOT = { shopFrom: 8, lobby: [-1.5, 3.5] as const };

// Water. The quarry lake is a hole in the land, with a modelled bed.
export const TAMPINES_LAKE: readonly PlanPoint[] = planOutline({ outline: [[152, -168], [162, -190], [186, -202], [214, -200], [238, -184], [246, -158], [238, -132], [214, -118], [184, -120], [160, -134], [150, -150]] }, 4);
export const TAMPINES_LAND: readonly PlanPoint[] = box(-310, -265, 310, 265);
export const insideTampinesLake = (x: number, z: number) => {
  let hit = false; const outline = TAMPINES_LAKE;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const a = outline[i], b = outline[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit; }
  return hit;
};
export const tampinesRing = ring;

/**
 * How each road's edges are finished (kerbed-streets), within the plan's three metres of pavement. Avenue 5 past the
 * hub, the interchange and the malls is the town's main road: grey kerbs, a clipped hedge in its verge and granite
 * pavers. Tampines Central 1 round the malls and the square has kerbs painted black and white and pavers to the kerb.
 * Avenue 4, Street 83 and Street 11 are estate roads with grass verges and concrete paths; Street 82's kerbs are
 * painted, with a grass verge.
 */
const FINISH: Record<string, HeartlandFinish> = {
  'avenue-5': { kerb: 'plain', verge: 'hedge', vergeWidth: 1.2, footway: 'pavers' },
  'central-1': { kerb: 'painted', verge: 'none', footway: 'pavers' },
  'avenue-4': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'street-82': { kerb: 'painted', verge: 'grass', vergeWidth: 1.2, footway: 'concrete', outs: [roadOut('tampines-to-geylang'), roadOut('tampines-to-changi')] },
  'street-83': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
  'street-11': { kerb: 'plain', verge: 'grass', vergeWidth: 1.2, footway: 'concrete' },
};
/** The roads at street level: carriageways a kerb below the pavements, and the zebras where the town's walk, the
 * walk from the park to the hub and the park connector meet a road. */
export const TAMPINES_KERBED: KerbedStreets = heartlandStreets(TAMPINES_STREETS, FINISH, [
  ['avenue-5', 54, 23], ['street-82', 55, -108], ['avenue-4', -35, 109], ['street-11', -134, 109],
]);
/** The land the streets are cut out of: the quarry's lake is left out, so nothing of the streets' bed lies under it. */
export const TAMPINES_STREET_LAND: readonly PlanPoint[] = withoutWater(TAMPINES_LAND, [TAMPINES_LAKE]);
