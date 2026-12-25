/** Geylang's streets, open ground, river and terrace rows as built, from the `lorongs` plan
 * (src/plans/geylang-lorongs.ts; the owner approved the build in advance on 2026-12-16, without a verdict on each
 * level). The scene lays these out and the map draws them; the plan file is the proposal and is not read by the game,
 * so a later change to the drawing does not move a built street. Where the build departs from the drawing is listed
 * in docs/GEYLANG.md. Data and plain geometry only. Points are world metres, [x, z], north is -z.
 *
 * Geylang Road crosses the middle from the Kallang River in the west to Geylang Serai in the east, with Sims Avenue
 * north of it and Guillemard Road south of it; the three meet at the bridge. The numbered lorongs run off Geylang
 * Road like the teeth of a comb, odd numbers north and even numbers south. */
import { planPath, smoothPlanLine, type PlanArea, type PlanPoint, type PlanStreet } from './level-plan';
import { planKerbedStreets, type PlanStreetFinish } from './plan-kerbed-streets';
import type { KerbedStreets } from './kerbed-streets';
import { roadOut } from './roads-out';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const round = (v: number) => Math.round(v * 10) / 10;

/** The east bank of the Kallang River, north to south. The water lies west of it, out to the district's edge; the
 * Geylang River comes in at the south-west corner, which is why the bank swings east there. */
const BANK: readonly PlanPoint[] = [[-214, -216], [-219, -160], [-226, -110], [-229, -60], [-226, -10], [-221, 40], [-211, 90], [-197, 135], [-177, 172], [-146, 216]];
export const GEYLANG_RIVER_BANK: readonly PlanPoint[] = smoothPlanLine(BANK, false, 4).map(([x, z]) => [round(x), round(z)] as const);
/** Where the bank is at a given z. */
export function geylangBankX(z: number) {
  const bank = GEYLANG_RIVER_BANK;
  for (let i = 1; i < bank.length; i++) if (z <= bank[i][1]) { const a = bank[i - 1], b = bank[i]; return a[0] + (b[0] - a[0]) * (z - a[1]) / ((b[1] - a[1]) || 1); }
  return bank[bank.length - 1][0];
}
/** Geylang Road crosses the river on a low bridge; the water is two sheets, one each side of it. */
export const GEYLANG_BRIDGE = { minZ: 21, maxZ: 43, fromX: -262 };
const sheet = (fromZ: number, toZ: number): PlanPoint[] => [[-262, fromZ], [round(geylangBankX(fromZ)), fromZ], ...GEYLANG_RIVER_BANK.filter(p => p[1] > fromZ && p[1] < toZ), [round(geylangBankX(toZ)), toZ], [-262, toZ]];
export const GEYLANG_WATERS: readonly (readonly PlanPoint[])[] = [sheet(-216, GEYLANG_BRIDGE.minZ), sheet(GEYLANG_BRIDGE.maxZ, 216)];
/** The ground: everything out past the district's edge that is not the river. */
export const GEYLANG_LAND: readonly PlanPoint[] = [[-262, -216], [262, -216], [262, 216], [-262, 216]];
/** The same land as one outline that stops at the bank, with the bridge's strip across the river: the street ground
 * is laid on it, and nothing of it lies under the water. */
const bankBetween = (from: number, to: number): PlanPoint[] => [[round(geylangBankX(from)), from], ...GEYLANG_RIVER_BANK.filter(p => p[1] > from && p[1] < to), [round(geylangBankX(to)), to]];
export const GEYLANG_DRY_LAND: readonly PlanPoint[] = [[262, -216], [262, 216], ...bankBetween(GEYLANG_BRIDGE.maxZ, 216).reverse(), [-262, GEYLANG_BRIDGE.maxZ], [-262, GEYLANG_BRIDGE.minZ], ...bankBetween(-216, GEYLANG_BRIDGE.minZ).reverse()];

/** Rows of rectangles that fill an outline, for collision: a footprint has to be convex and a bank is not. */
export function geylangWaterRows(outline: readonly PlanPoint[], step = 2, clip = { minX: -255, maxX: 255, minZ: -210, maxZ: 210 }) {
  const rows: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [];
  const minZ = Math.max(clip.minZ, Math.min(...outline.map(p => p[1]))), maxZ = Math.min(clip.maxZ, Math.max(...outline.map(p => p[1])));
  for (let z = Math.floor(minZ / step) * step; z < maxZ; z += step) {
    const mid = z + step / 2, crossings: number[] = [];
    outline.forEach((a, i) => { const b = outline[(i + 1) % outline.length]; if (a[1] > mid !== b[1] > mid) crossings.push(a[0] + (b[0] - a[0]) * (mid - a[1]) / (b[1] - a[1])); });
    crossings.sort((a, b) => a - b);
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      const from = Math.max(clip.minX, crossings[i]), to = Math.min(clip.maxX, crossings[i + 1]);
      if (to - from > 0.5) rows.push({ minX: Math.round(from * 10) / 10, maxX: Math.round(to * 10) / 10, minZ: z, maxZ: z + step });
    }
  }
  return rows;
}

/** Landmarks and lots, each by where it stands. The mosque and the temple are where they were before the rebuild. */
export const GEYLANG_MOSQUE = { x: -56, z: 60 };
export const GEYLANG_TEMPLE = { x: 56, z: 60 };
export const GEYLANG_MARKET = { x: 200, z: -5, width: 76, depth: 44 };
export const GEYLANG_WISMA = { minX: 164, maxX: 234, minZ: -94, maxZ: -64 };
export const GEYLANG_BAZAAR = { minX: 152, maxX: 246, minZ: -58, maxZ: -30 };
export const GEYLANG_COMPLEX = { minX: 154, maxX: 196, minZ: 50, maxZ: 102 };
export const GEYLANG_VILLAGE = { minX: 150, maxX: 203, minZ: 112, maxZ: 204 };
/** The north-west corner of each house on stilts; a house is twelve metres by nine. */
export const GEYLANG_VILLAGE_HOUSES: readonly PlanPoint[] = [[158, 122], [182, 128], [160, 150], [186, 156], [162, 180], [188, 184]];
export const GEYLANG_TOWER = { minX: 192, maxX: 240, minZ: -172, maxZ: -126 };
export const GEYLANG_KOPITIAM = { minX: -13, maxX: 13, minZ: 21, maxZ: 47 };
export const GEYLANG_TERMINAL = { minX: -213, maxX: -187, minZ: -76, maxZ: -8 };
export const GEYLANG_FLATS: readonly { x: number; z: number; height: number }[] = [{ x: -186, z: -150, height: 36 }, { x: -120, z: -160, height: 42 }];
export const GEYLANG_VIADUCT = { z: -192, deck: 9, width: 8 };
export const GEYLANG_STATION = { minX: -62, maxX: 2, minZ: -204, maxZ: -180 };
export const GEYLANG_MONASTERY = { minX: 10, maxX: 64, minZ: -184, maxZ: -124 };
export const GEYLANG_FIELD = { minX: 72, maxX: 122, minZ: -182, maxZ: -122 };
export const GEYLANG_FOOD_CENTRE = { minX: -130, maxX: -66, minZ: 156, maxZ: 198 };
export const GEYLANG_GREEN = { minX: -46, maxX: 36, minZ: 165, maxZ: 204 };
export const GEYLANG_BADMINTON = { minX: 58, maxX: 110, minZ: 166, maxZ: 200 };
const rect = (r: { minX: number; maxX: number; minZ: number; maxZ: number }, grow = 0) => box(r.minX - grow, r.minZ - grow, r.maxX + grow, r.maxZ + grow);

export const GEYLANG_AREAS: readonly PlanArea[] = [
  { id: 'riverside-park', kind: 'planting', name: 'Kallang riverside', smooth: false, outline: [[-208, 50], [-196, 50], [-190, 66], [-172, 98], [-152, 112], [-150, 150], [-134, 152], [-134, 206], [-146, 206], [-172, 170], [-192, 134], [-205, 92]] },
  { id: 'north-verge', kind: 'planting', smooth: false, outline: box(-206, -210, 255, -200) },
  { id: 'paya-lebar-verge', kind: 'planting', smooth: false, outline: [[119, 18], [123.5, 18], [124, 80], [121.5, 142], [118.5, 142], [120, 80]] },
  { id: 'guillemard-verge', kind: 'planting', smooth: false, outline: [[-64, 200], [50, 200], [50, 206], [-64, 206]] },
  { id: 'field', kind: 'planting', name: 'Geylang East field', smooth: false, outline: rect(GEYLANG_FIELD) },
  { id: 'green', kind: 'planting', name: 'Guillemard green', smooth: false, outline: rect(GEYLANG_GREEN) },
  { id: 'village-green', kind: 'planting', name: 'Malay village', smooth: false, outline: rect(GEYLANG_VILLAGE) },
  { id: 'flats-lawn', kind: 'planting', smooth: false, outline: box(-167, -175, -139, -163) },
  { id: 'lorong-15-yard', kind: 'planting', smooth: false, outline: box(-57, -76, -50, -36) },
  { id: 'mosque-lawn', kind: 'planting', smooth: false, outline: box(-80.5, 34, -77, 78) },
  { id: 'temple-lawn-west', kind: 'planting', smooth: false, outline: box(34.5, 40, 37.5, 90) },
  { id: 'quarter-lawn-north', kind: 'planting', smooth: false, outline: box(156, -170, 184, -150) },
  { id: 'quarter-lawn-south', kind: 'planting', smooth: false, outline: box(156, -142, 184, -122) },
  { id: 'wisma-lawn', kind: 'planting', smooth: false, outline: box(153, -99, 245, -95.4) },
  { id: 'complex-lawn', kind: 'planting', smooth: false, outline: box(150, 107.4, 203, 111) },
  { id: 'mosque-court', kind: 'plaza', smooth: false, outline: box(-76.9, 20, -34, 98) },
  { id: 'temple-court', kind: 'plaza', smooth: false, outline: box(37.6, 22, 79, 96) },
  { id: 'bachok-yard', kind: 'plaza', name: 'Lorong Bachok yard', smooth: false, outline: box(-99.4, -56, -73.6, -32) },
  { id: 'kopitiam-floor', kind: 'plaza', smooth: false, outline: rect(GEYLANG_KOPITIAM, 1) },
  { id: 'terminal-yard', kind: 'plaza', name: 'Lorong 1 bus terminal', smooth: false, outline: rect(GEYLANG_TERMINAL, 2) },
  { id: 'station-yard', kind: 'plaza', name: 'Aljunied station', smooth: false, outline: rect(GEYLANG_STATION, 2) },
  { id: 'monastery-court', kind: 'plaza', name: 'Monastery', smooth: false, outline: rect(GEYLANG_MONASTERY) },
  { id: 'tower-plaza', kind: 'plaza', name: 'Paya Lebar Quarter', smooth: false, outline: box(186, -182, 250, -116) },
  { id: 'wisma-court', kind: 'plaza', name: 'Wisma Geylang Serai', smooth: false, outline: box(152, -95.2, 246, -60) },
  { id: 'bazaar-ground', kind: 'plaza', name: 'Hari Raya bazaar', smooth: false, outline: rect(GEYLANG_BAZAAR) },
  { id: 'market-floor', kind: 'plaza', name: 'Geylang Serai market', smooth: false, outline: box(154, -28, 246, 18) },
  { id: 'complex-floor', kind: 'plaza', name: 'Joo Chiat Complex', smooth: false, outline: rect(GEYLANG_COMPLEX, 4) },
  { id: 'food-centre-floor', kind: 'plaza', name: 'Old Airport Road food centre', smooth: false, outline: rect(GEYLANG_FOOD_CENTRE) },
  { id: 'badminton-court', kind: 'plaza', name: 'Badminton hall', smooth: false, outline: box(52, 158, 116, 204) },
];

export const GEYLANG_STREETS: readonly PlanStreet[] = [
  { id: 'geylang-road', name: 'Geylang Road', kind: 'road', width: 12, pavement: 4, path: [[-287, 32.5], [-259, 32.5], [-252, 32.5], [-245, 32.5], [-234, 31.9], [-215, 28.6], [-180, 21], [-120, 12], [-60, 6], [0, 10], [60, 4], [110, 10], [150, 28], [185, 34.5], [210, 35.5], [226, 33.4], [239, 28.4], [245, 27], [252, 27], [259, 27], [287, 27]] },
  { id: 'sims', name: 'Sims Avenue', kind: 'road', width: 10, pavement: 3, path: [[-186, 20], [-176, -20], [-158, -62], [-120, -94], [-60, -106], [0, -102], [70, -108], [135, -100], [180, -107], [212, -108], [228, -105.4], [240, -99.4], [244.5, -98], [252, -98], [259, -98], [287, -98]] },
  { id: 'guillemard', name: 'Guillemard Road', kind: 'road', width: 10, pavement: 3, path: [[-190, 24], [-184, 56], [-162, 92], [-112, 116], [-50, 130], [20, 140], [80, 146], [134, 150]] },
  { id: 'aljunied', name: 'Aljunied Road', kind: 'road', width: 10, pavement: 3, path: [[-30, -210], [-28, -160], [-24, -105], [-28, -50], [-25, 8], [-19, 60], [-16, 110], [-12, 136]] },
  { id: 'paya-lebar', name: 'Paya Lebar Road', kind: 'road', width: 12, pavement: 4, path: [[140, -210], [137, -150], [134, -100], [138, -40], [134, 16], [138, 80], [134, 140], [138, 210]] },
  { id: 'joo-chiat', name: 'Joo Chiat Road', kind: 'road', width: 7, pavement: 2, path: [[214, 38], [209, 84], [215, 132], [211.5, 165], [207, 188], [204.4, 199], [204, 207], [204, 214], [204, 242]] },
  { id: 'lor3', name: 'Lorong 3', kind: 'road', width: 6, pavement: 2, path: [[-150, 14], [-153, -20], [-149, -50], [-150, -72]] },
  { id: 'lor9', name: 'Lorong 9', kind: 'road', width: 6, pavement: 2, path: [[-106, 10], [-109, -30], [-105, -66], [-107, -97]] },
  { id: 'lor15', name: 'Lorong 15', kind: 'road', width: 6, pavement: 2, path: [[-64, 6], [-67, -30], [-63, -70], [-66, -105]] },
  { id: 'lor25', name: 'Lorong 25', kind: 'road', width: 6, pavement: 2, path: [[16, 9], [13, -30], [17, -70], [14, -103]] },
  { id: 'lor29', name: 'Lorong 29', kind: 'road', width: 6, pavement: 2, path: [[58, 4], [61, -34], [57, -72], [60, -107]] },
  { id: 'lor35', name: 'Lorong 35', kind: 'road', width: 6, pavement: 2, path: [[102, 9], [99, -30], [103, -68], [100, -104]] },
  { id: 'lor8', name: 'Lorong 8', kind: 'road', width: 6, pavement: 2, path: [[-140, 16], [-143, 46], [-139, 80], [-141, 104]] },
  { id: 'lor14', name: 'Lorong 14', kind: 'road', width: 6, pavement: 2, path: [[-92, 9], [-95, 50], [-91, 90], [-93, 122]] },
  { id: 'lor22', name: 'Lorong 22', kind: 'road', width: 6, pavement: 2, path: [[22, 8], [19, 50], [23, 96], [20, 140]] },
  { id: 'lor24a', name: 'Lorong 24A', kind: 'road', width: 6, pavement: 2, path: [[98, 9], [101, 52], [97, 100], [100, 148]] },
  { id: 'river-walk', name: 'Kallang riverside', kind: 'walk', width: 5, path: [[-206, -204], [-211, -160], [-218, -110], [-221, -60], [-218, -10], [-213, 40], [-203, 90], [-189, 133], [-170, 168], [-141, 206]] },
  { id: 'bachok', name: 'Lorong Bachok', kind: 'walk', width: 4, path: [[-166, -38], [-150, -40], [-108, -44], [-66, -41], [-34, -43]] },
  { id: 'talma', name: 'Talma Road', kind: 'walk', width: 4, path: [[-18, -46], [14, -43], [58, -46], [102, -43], [128, -45]] },
  { id: 'westerhout', name: 'Westerhout Road', kind: 'walk', width: 4, path: [[-172, 70], [-140, 66], [-98, 70]] },
  { id: 'mosque-lane', kind: 'walk', width: 4, path: [[-88, 106], [-56, 103], [-24, 106]] },
  { id: 'temple-lane', kind: 'walk', width: 4, path: [[-8, 78], [22, 76], [28, 100], [60, 102], [98, 99], [118, 101]] },
  { id: 'bazaar-walk', kind: 'walk', width: 6, path: [[146, -44], [200, -43], [250, -45]] },
];
export const geylangStreet = (id: string) => GEYLANG_STREETS.find(street => street.id === id)!;

/**
 * How each road's edges are finished (kerbed-streets), within the pavement the plan gives it. Geylang Road is the
 * shophouse main road, its five-foot ways opening onto a granite footway with grey kerbs, as is the shophouse end of
 * Joo Chiat Road; Sims Avenue, Guillemard Road, Aljunied Road and Paya Lebar Road have plain concrete. The lorongs
 * are narrow residential streets: painted kerbs and concrete. The rows' five-foot ways come out to the kerb, so no
 * street has room for a verge, and where a row's straight front cuts the inside of a street's bend the carriageway
 * is what is left between the five-foot ways: each street keeps one width, the narrowest it has.
 */
const lorong = (width: number): PlanStreetFinish => ({ kerb: 'painted', verge: 'none', footway: 'concrete', width });
const FINISH: Record<string, PlanStreetFinish> = {
  'geylang-road': { kerb: 'plain', verge: 'none', footway: 'pavers', width: 11, outs: [roadOut('geylang-to-changi'), roadOut('geylang-to-kampong-glam')] },
  sims: { kerb: 'plain', verge: 'none', footway: 'concrete', width: 8.6, outs: [roadOut('geylang-to-tampines')] },
  guillemard: { kerb: 'plain', verge: 'none', footway: 'concrete', width: 9.6 },
  aljunied: { kerb: 'plain', verge: 'none', footway: 'concrete', width: 9.2 },
  'paya-lebar': { kerb: 'plain', verge: 'none', footway: 'concrete', width: 11.8 },
  'joo-chiat': { kerb: 'plain', verge: 'none', footway: 'pavers', width: 5.4, outs: [roadOut('geylang-to-katong-joo-chiat')] },
  lor3: lorong(6), lor9: lorong(4), lor15: lorong(4.8), lor25: lorong(4.8), lor29: lorong(5), lor35: lorong(4.8),
  lor8: lorong(5.2), lor14: lorong(4.4), lor22: lorong(5.8), lor24a: lorong(5.6),
};
/** Where the district ends; the scene's bounds are these. */
export const GEYLANG_EDGE = { minX: -255, maxX: 255, minZ: -210, maxZ: 210 };
/**
 * The roads at street level: carriageways a kerb below the pavements, and zebras where the back lanes north of Geylang
 * Road cross a lorong,
 * where the riverside walk crosses Geylang Road and where Talma Road meets the bazaar's walk across Paya Lebar Road.
 * The riverside walk and the lanes are walks, at the pavement's level.
 */
export const GEYLANG_KERBED: KerbedStreets = planKerbedStreets(GEYLANG_STREETS, FINISH, GEYLANG_EDGE, [
  // The riverside walk over Geylang Road at the bridge, and Talma Road's end over Paya Lebar Road to the bazaar.
  ['geylang-road', -214.5, 28.5], ['paya-lebar', 138, -44],
  // Lorong Bachok and Talma Road, the back lanes north of Geylang Road, over the odd lorongs.
  ['lor9', -107.6, -43], ['lor15', -66.2, -41], ['lor25', 14, -43], ['lor35', 100.1, -43.1],
]);

/** A row of terrace houses by the line of its front wall. The front faces the right of travel on the map (north up),
 * the houses stand `depth` behind the line, and each stretch may have a plain rear block of `backs` metres. A `home`
 * row is a lorong's terrace of houses; the others are the shophouses of the main roads. */
export interface GeylangRow { id: string; depth: number; home?: boolean; points: readonly PlanPoint[]; backs: readonly number[] }
export const GEYLANG_ROWS: readonly GeylangRow[] = [
  { id: 'geylang-road-l1', depth: 13, points: [[-208.7, 16.6], [-195.1, 13.5]], backs: [0] },
  { id: 'geylang-road-l2', depth: 13, points: [[-143.8, 4.8], [-116.1, 1.1]], backs: [0] },
  { id: 'geylang-road-l3', depth: 13, points: [[-100.2, -0.9], [-72.3, -3.8]], backs: [0] },
  { id: 'geylang-road-l4', depth: 13, points: [[-58.4, -4.3], [-37.4, -3.1]], backs: [0] },
  { id: 'geylang-road-l5', depth: 13, points: [[-16.5, -1], [8.5, -0.8]], backs: [0] },
  { id: 'geylang-road-l6', depth: 13, points: [[22.4, -2.4], [50.1, -5.8]], backs: [0] },
  { id: 'geylang-road-l7', depth: 13, points: [[66.1, -6.2], [91, -4.2]], backs: [0] },
  { id: 'geylang-road-l8', depth: 13, points: [[107.8, -1.2], [120.2, 2.6]], backs: [0] },
  { id: 'geylang-road-r1', depth: 13, points: [[249.7, 44.7], [221.8, 46.5]], backs: [0] },
  { id: 'geylang-road-r2', depth: 13, points: [[-102.4, 20.1], [-123.3, 22.8], [-135.1, 24.4]], backs: [0, 0] },
  { id: 'geylang-road-r3', depth: 13, points: [[-151, 26.7], [-178.6, 31.2]], backs: [0] },
  { id: 'sims-l1', depth: 12, points: [[-172.3, -56.5], [-160.4, -73.8], [-145.6, -88.6], [-128.2, -100.3], [-108.7, -107.8], [-88.1, -112.2], [-67.3, -114.8], [-46.3, -115.2], [-35.4, -114.3]], backs: [0, 14, 14, 4, 0, 14, 0, 0] },
  { id: 'sims-l2', depth: 12, points: [[-14.5, -111.9], [6.5, -111.6]], backs: [0] },
  { id: 'sims-r1', depth: 12, points: [[122.7, -91.4], [110.9, -93]], backs: [0] },
  { id: 'sims-r2', depth: 12, points: [[94.1, -96], [66.3, -98.6]], backs: [0] },
  { id: 'sims-r3', depth: 12, points: [[50.3, -97.7], [22.5, -94.4]], backs: [0] },
  { id: 'sims-r4', depth: 12, points: [[8.6, -93.1], [-12.4, -93.1]], backs: [0] },
  { id: 'sims-r5', depth: 12, points: [[-34.3, -95.4], [-55.2, -96.8]], backs: [0] },
  { id: 'sims-r6', depth: 12, points: [[-71.2, -95.7], [-98.8, -91.2]], backs: [0] },
  { id: 'sims-r7', depth: 12, points: [[-116.8, -85.2], [-134.3, -73.8], [-143, -65.5]], backs: [0, 0] },
  { id: 'sims-r8', depth: 12, points: [[-169.8, -8.2], [-172.8, 3.4]], backs: [0] },
  { id: 'guillemard-l1', depth: 12, points: [[-177.1, 47.4], [-169.7, 65.9]], backs: [0] },
  { id: 'guillemard-l2', depth: 12, points: [[-161.9, 78.7], [-153.3, 87]], backs: [0] },
  { id: 'guillemard-l3', depth: 12, points: [[-134.1, 97.6], [-114.5, 105.3], [-101.2, 109.6]], backs: [0, 0] },
  { id: 'guillemard-l4', depth: 12, points: [[-63.2, 118.1], [-42.5, 121.9], [-28.7, 124.1]], backs: [0, 0] },
  { id: 'guillemard-l5', depth: 12, points: [[-3.9, 127.6], [13.9, 129.9]], backs: [0] },
  { id: 'guillemard-l6', depth: 12, points: [[26.8, 131.4], [47.7, 133.7], [68.6, 135.7], [89.5, 137.5]], backs: [0, 8, 0] },
  { id: 'guillemard-r1', depth: 12, points: [[51.6, 152.8], [39.7, 151.6]], backs: [0] },
  { id: 'guillemard-r2', depth: 12, points: [[36.7, 151.3], [15.8, 148.9], [-5, 146.2], [-25.8, 143.3], [-46.6, 140], [-67.2, 136.3], [-87.8, 132.2], [-108.2, 127], [-128, 120.2], [-139.1, 115.7]], backs: [0, 0, 0, 4, 0, 0, 4, 8, 0] },
  { id: 'aljunied-l1', depth: 12, points: [[-19.5, -176.4], [-18.4, -155.4], [-15.8, -127.5]], backs: [0, 8] },
  { id: 'aljunied-l2', depth: 12, points: [[-16.3, -80.6], [-18.6, -52.7]], backs: [0] },
  { id: 'aljunied-l3', depth: 12, points: [[-18.6, -40.7], [-17.4, -14.7]], backs: [0] },
  { id: 'aljunied-l4', depth: 12, points: [[-10.6, 50.9], [-8.8, 71.8]], backs: [0] },
  { id: 'aljunied-l5', depth: 12, points: [[-8.3, 81.8], [-7.2, 102.8], [-6.1, 114.7]], backs: [0, 0] },
  { id: 'aljunied-r1', depth: 12, points: [[-36.3, -18.6], [-37.2, -38.6]], backs: [0] },
  { id: 'aljunied-r2', depth: 12, points: [[-37.3, -46.6], [-36.3, -67.5], [-34.9, -81.5]], backs: [0, 0] },
  { id: 'aljunied-r3', depth: 12, points: [[-34.7, -129.4], [-36.6, -150.3], [-38.1, -176.2]], backs: [0, 0] },
  { id: 'paya-lebar-r1', depth: 12, points: [[125.7, -12.8], [127.7, -39.7]], backs: [0] },
  { id: 'paya-lebar-r2', depth: 12, points: [[127.4, -48.7], [125.1, -76.6]], backs: [0] },
  { id: 'joo-chiat-l1', depth: 11, points: [[218.8, 59.8], [216.9, 80.7], [218.8, 101.6], [222.2, 122.3], [222, 143.2], [218.6, 163.9], [217, 184.8], [220.2, 205.6]], backs: [0, 14, 14, 14, 14, 14, 14] },
  { id: 'lor3-r1', depth: 11, home: true, points: [[-143.4, -37.7], [-145.3, -9.8]], backs: [0] },
  { id: 'lor9-l1', depth: 11, home: true, points: [[-115.6, -13.2], [-115.8, -38.2]], backs: [0] },
  { id: 'lor9-l2', depth: 11, home: true, points: [[-114.7, -47.1], [-112.7, -61]], backs: [0] },
  { id: 'lor9-r1', depth: 11, home: true, points: [[-98, -77.7], [-99.2, -56]], backs: [0] },
  { id: 'lor9-r2', depth: 11, home: true, points: [[-101, -32], [-101.3, -18.9]], backs: [0] },
  { id: 'lor15-l1', depth: 11, home: true, points: [[-73.9, -18.1], [-73.8, -32]], backs: [0] },
  { id: 'lor15-l2', depth: 11, home: true, points: [[-71.8, -56], [-70.5, -65.9], [-70.6, -79.9]], backs: [0, 0] },
  { id: 'lor25-l1', depth: 11, home: true, points: [[7.2, -47.1], [9.6, -68], [9.3, -80]], backs: [0, 0] },
  { id: 'lor25-r1', depth: 11, home: true, points: [[23.9, -81], [23.6, -60], [22.2, -49.1]], backs: [0, 0] },
  { id: 'lor25-r2', depth: 11, home: true, points: [[21, -40.2], [20.7, -19.2]], backs: [0] },
  { id: 'lor29-l1', depth: 11, home: true, points: [[53, -19.6], [53.3, -40.5]], backs: [0] },
  { id: 'lor29-l2', depth: 11, home: true, points: [[52, -50.5], [49.7, -71.3], [50, -82.3]], backs: [0, 0] },
  { id: 'lor29-r1', depth: 11, home: true, points: [[64.9, -85.4], [64.8, -64.4], [66.8, -50.5]], backs: [0, 0] },
  { id: 'lor29-r2', depth: 11, home: true, points: [[67.9, -40.6], [67.8, -20.6]], backs: [0] },
  { id: 'lor35-l1', depth: 11, home: true, points: [[92, -20.2], [92.4, -40.2]], backs: [0] },
  { id: 'lor35-l2', depth: 11, home: true, points: [[93.3, -47.1], [95.7, -68], [95, -81.9]], backs: [0, 0] },
  { id: 'lor8-l1', depth: 11, home: true, points: [[-135.4, 38.7], [-134.3, 59.6]], backs: [0] },
  { id: 'lor8-l2', depth: 11, home: true, points: [[-132.5, 71.5], [-131.7, 85.5]], backs: [0] },
  { id: 'lor14-r1', depth: 11, home: true, points: [[-98.3, 92.5], [-100, 73.6]], backs: [0] },
  { id: 'lor14-r2', depth: 11, home: true, points: [[-101.3, 63.7], [-101.8, 36.7]], backs: [0] },
  { id: 'lor22-l1', depth: 11, home: true, points: [[30.1, 105.3], [29.3, 118.3]], backs: [0] },
  { id: 'lor24a-l1', depth: 11, home: true, points: [[107.2, 68.2], [104.4, 96.1]], backs: [0] },
  { id: 'lor24a-l2', depth: 11, home: true, points: [[104.3, 104.1], [105.4, 125], [106.6, 139]], backs: [0, 0] },
  { id: 'lor24a-r1', depth: 11, home: true, points: [[90.6, 122.6], [89.7, 103.7]], backs: [0] },
  { id: 'lor24a-r2', depth: 11, home: true, points: [[92.8, 65.8], [93.6, 44.8], [92.8, 31.9]], backs: [0, 0] },
];

/** The streets a map, the lamps and the street furniture follow: every road. A car cannot stand on the district's
 * edge, so each line stops short of it. */
export const GEYLANG_MAP_ROADS = GEYLANG_STREETS.filter(street => street.kind === 'road')
  .map(street => ({ points: planPath(street, 3)
    .map(([x, z]) => ({ x: Math.round(Math.max(-249, Math.min(249, x)) * 10) / 10, z: Math.round(Math.max(-204, Math.min(204, z)) * 10) / 10 }))
    .filter((point, i, all) => !i || point.x !== all[i - 1].x || point.z !== all[i - 1].z) }));
