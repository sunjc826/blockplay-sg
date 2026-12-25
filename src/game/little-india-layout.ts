/** Little India's streets, open ground and shophouse rows as built, from the `serangoon` plan
 * (src/plans/little-india-serangoon.ts; the owner said on 2026-12-16 to build it without waiting for a verdict). The
 * scene lays these out and the map draws them; the plan file is the proposal and is not read by the game, so a later
 * change to the drawing does not move a built street. Where the build departs from the drawing is listed in
 * docs/LITTLE-INDIA.md. Data and plain geometry only. Points are world metres, [x, z], north is -z. */
import { planPath, type PlanArea, type PlanPoint, type PlanStreet } from './level-plan';
import { planKerbedStreets, type PlanStreetFinish } from './plan-kerbed-streets';
import type { KerbedStreets } from './kerbed-streets';
import { roadOut } from './roads-out';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

export const LITTLE_INDIA_AREAS: readonly PlanArea[] = [
  { id: 'farrer-field', kind: 'planting', name: 'Farrer Park field', smooth: false, outline: [[-245, -34], [-206, -38], [-182, -84], [-152, -138], [-132, -205], [-245, -205]] },
  { id: 'kapor-green', kind: 'planting', name: 'Kampong Kapor green', outline: [[72, 50], [100, 46], [176, 48], [178, 120], [102, 122], [96, 98], [70, 84]] },
  { id: 'canal-verge', kind: 'planting', name: 'Canal verge', smooth: false, outline: box(-245, 188, 245, 205) },
  { id: 'west-verge', kind: 'planting', smooth: false, outline: [[-245, 44], [-222, 44], [-234, 96], [-238, 150], [-236, 170], [-245, 170]] },
  { id: 'temple-green', kind: 'planting', smooth: false, outline: [[-30, -154], [8, -154], [-4, -134], [-30, -134]] },
  { id: 'tekka-floor', kind: 'plaza', name: 'Tekka Centre', smooth: false, outline: box(-212, 54, -119, 152) },
  { id: 'kerbau-square', kind: 'plaza', smooth: false, outline: box(-174, -46, -126, -4) },
  { id: 'temple-court', kind: 'plaza', smooth: false, outline: [[-98, -156], [10, -156], [-24, -94], [-98, -94]] },
  { id: 'arcade-floor', kind: 'plaza', smooth: false, outline: box(-88, 62, -18, 124) },
  { id: 'heritage-forecourt', kind: 'plaza', smooth: false, outline: box(12, 28, 66, 82) },
  { id: 'mosque-court', kind: 'plaza', smooth: false, outline: box(52, -30, 112, 6) },
  { id: 'church-yard', kind: 'plaza', smooth: false, outline: box(108, 18, 154, 47) },
  { id: 'mustafa-walk', kind: 'plaza', smooth: false, outline: box(40, -204, 182, -130) },
];

export const LITTLE_INDIA_STREETS: readonly PlanStreet[] = [
  { id: 'serangoon', name: 'Serangoon Road', kind: 'road', width: 12, pavement: 4, path: [[-110, 205], [-114, 150], [-108, 96], [-92, 40], [-68, -14], [-40, -66], [-6, -116], [20, -160], [34, -205]] },
  { id: 'race-course', name: 'Race Course Road', kind: 'road', width: 8, pavement: 3, path: [[-224, 205], [-228, 150], [-224, 92], [-212, 34], [-194, -26], [-168, -84], [-138, -138], [-118, -205]] },
  { id: 'sungei', name: 'Sungei Road', kind: 'road', width: 10, pavement: 3, path: [[-272, 178], [-249, 178], [-242, 178], [-238, 178], [-235, 178], [-226, 177.4], [-205, 172], [-188, 170], [-170, 171.4], [-110, 180], [-50, 174], [30, 182], [110, 174], [180, 180.5], [204, 180.5], [219, 178.2], [228, 175.7], [234, 174.3], [238, 174], [242, 174], [247, 174], [255, 174], [272, 174]] },
  { id: 'jalan-besar', name: 'Jalan Besar', kind: 'road', width: 10, pavement: 3, path: [[172, 205], [178, 174], [186, 110], [192, 16], [204, -36], [214, -90], [222, -119], [232, -205]] },
  { id: 'syed-alwi', name: 'Syed Alwi Road', kind: 'road', width: 9, pavement: 3, path: [[-3, -120], [50, -114], [100, -124], [160, -116], [245, -122]] },
  { id: 'clive', name: 'Clive Street', kind: 'road', width: 8, pavement: 2, path: [[-14, 174], [-12, 126], [-6, 90], [6, 54], [24, 6], [48, -42], [78, -84], [100, -124]] },
  { id: 'buffalo', name: 'Buffalo Road', kind: 'road', width: 8, pavement: 2, path: [[-95, 44], [-140, 42], [-180, 46], [-214, 40]] },
  { id: 'belilios', name: 'Belilios Road', kind: 'road', width: 7, pavement: 2, path: [[-42, -62], [-90, -76], [-136, -70], [-174, -78]] },
  { id: 'hastings', name: 'Hastings Road', kind: 'road', width: 7, pavement: 2, path: [[-112, 130], [-62, 134], [-12, 129]] },
  { id: 'dunlop', name: 'Dunlop Street', kind: 'road', width: 7, pavement: 2, path: [[-76, 2], [-30, 10], [24, 6], [80, 14], [140, 8], [192, 16], [245, 10]] },
  { id: 'dickson', name: 'Dickson Road', kind: 'road', width: 7, pavement: 2, path: [[-51, -46], [-6, -38], [48, -42], [104, -34], [160, -42], [204, -36], [245, -42]] },
  { id: 'upper-weld', name: 'Upper Weld Road', kind: 'road', width: 7, pavement: 2, path: [[-9, 104], [40, 100], [98, 104]] },
  { id: 'weld', name: 'Weld Road', kind: 'road', width: 7, pavement: 2, path: [[184, 126], [214, 120], [245, 124]] },
  { id: 'kerbau', name: 'Kerbau Road', kind: 'walk', width: 9, path: [[-78, 6], [-118, -4], [-156, 0], [-198, -10]] },
  { id: 'campbell', name: 'Campbell Lane', kind: 'walk', width: 10, path: [[-98, 56], [-62, 52], [-26, 58], [6, 54]] },
  { id: 'rotan', name: 'Rotan Lane', kind: 'walk', width: 6, path: [[-126, -170], [-80, -178], [-30, -172], [16, -168]] },
  { id: 'rowell', name: 'Rowell Road', kind: 'walk', width: 6, path: [[66, -66], [110, -78], [160, -72], [208, -80]] },
  { id: 'green-walk', kind: 'walk', width: 3, path: [[76, 62], [104, 78], [130, 112], [150, 120]] },
  { id: 'field-walk', kind: 'walk', width: 3, path: [[-200, -44], [-224, -90], [-216, -150], [-170, -190]] },
];
export const littleIndiaStreet = (id: string) => LITTLE_INDIA_STREETS.find(street => street.id === id)!;

/**
 * How each road's edges are finished (kerbed-streets), within the pavement the plan gives it. Serangoon Road is the
 * busy main road, its shophouses' five-foot ways opening onto a granite footway with grey kerbs; Dunlop Street and
 * Dickson Road, the done-up shophouse streets, have granite too. Race Course Road, Jalan Besar and Sungei Road have
 * plain concrete, and grass verges under their trees where the pavement has room (laid by the scene). The back
 * streets have painted kerbs and concrete.
 */
const FINISH: Record<string, PlanStreetFinish> = {
  serangoon: { kerb: 'plain', verge: 'none', footway: 'pavers' },
  'race-course': { kerb: 'plain', verge: 'none', footway: 'concrete' },
  sungei: { kerb: 'painted', verge: 'none', footway: 'concrete', outs: [roadOut('little-india-to-orchard'), roadOut('little-india-to-kampong-glam')] },
  'jalan-besar': { kerb: 'plain', verge: 'none', footway: 'concrete' },
  'syed-alwi': { kerb: 'painted', verge: 'none', footway: 'concrete' },
  clive: { kerb: 'painted', verge: 'none', footway: 'concrete' },
  buffalo: { kerb: 'painted', verge: 'none', footway: 'concrete' },
  belilios: { kerb: 'painted', verge: 'none', footway: 'concrete' },
  hastings: { kerb: 'painted', verge: 'none', footway: 'concrete' },
  dunlop: { kerb: 'plain', verge: 'none', footway: 'pavers' },
  dickson: { kerb: 'plain', verge: 'none', footway: 'pavers' },
  'upper-weld': { kerb: 'painted', verge: 'none', footway: 'concrete' },
  weld: { kerb: 'painted', verge: 'none', footway: 'concrete' },
};
/** Where the district ends; the scene's bounds are these. */
export const LITTLE_INDIA_EDGE = { minX: -245, maxX: 245, minZ: -205, maxZ: 205 };
/**
 * The roads at street level: carriageways a kerb below the pavements, and zebras where the walking streets and the
 * places come out onto a road. Kerbau Road, Campbell Lane, Rotan Lane, Rowell Road and the park's paths are walks, at
 * the pavement's level.
 */
export const LITTLE_INDIA_KERBED: KerbedStreets = planKerbedStreets(LITTLE_INDIA_STREETS, FINISH, LITTLE_INDIA_EDGE, [
  // Serangoon Road between Tekka and the arcade, and where Rotan Lane comes out at the south end.
  ['serangoon', -108, 96], ['serangoon', 22, -168],
  // Kerbau Road and Rotan Lane out onto Race Course Road, Campbell Lane onto Clive Street by the heritage centre.
  ['race-course', -199, -10], ['race-course', -127, -170], ['clive', 6, 54],
  // Rowell Road onto Clive Street and Jalan Besar, and Syed Alwi Road at Mustafa.
  ['clive', 65, -66], ['jalan-besar', 212, -80], ['syed-alwi', 130, -120],
]);

/** A row of shophouses by the line of its front wall. The front faces the right of travel on the map (north up), the
 * houses stand `depth` behind the line, and each stretch may have a plain rear block of `backs` metres. */
export interface LittleIndiaRow { id: string; depth: number; points: readonly PlanPoint[]; backs: readonly number[] }
export const LITTLE_INDIA_ROWS: readonly LittleIndiaRow[] = [
  { id: 'serangoon-r1', depth: 14, points: [[-99.1, 139], [-99, 168.2]], backs: [0] },
  { id: 'serangoon-r2', depth: 14, points: [[-64.5, 12], [-76.4, 39.4]], backs: [0] },
  { id: 'serangoon-r3', depth: 14, points: [[-40.3, -36.5], [-48, -21.7], [-55.9, -5.9]], backs: [0, 0] },
  { id: 'serangoon-r4', depth: 14, points: [[6.4, -108.6], [-6.4, -89.9], [-18.3, -72.8], [-29.7, -55.1]], backs: [0, 0, 0] },
  { id: 'serangoon-l1', depth: 14, points: [[-105.1, 33.9], [-95.3, 10]], backs: [0] },
  { id: 'serangoon-l2', depth: 14, points: [[-88.8, -4], [-80, -22.2], [-70.9, -40.2], [-61.2, -58.3]], backs: [0, 6, 0] },
  { id: 'serangoon-l3', depth: 14, points: [[10.2, -174.4], [17, -197.2]], backs: [0] },
  { id: 'campbell-l1', depth: 12, points: [[-53.9, 43.4], [-34.8, 47.4], [-18.5, 48.3], [-0.7, 45.6]], backs: [14, 0, 14] },
  { id: 'buffalo-r1', depth: 11, points: [[-202, 32], [-183, 35.4], [-165.3, 34.4], [-143.5, 31.8], [-121.5, 32]], backs: [0, 0, 4, 12] },
  { id: 'kerbau-r1', depth: 11, points: [[-126.5, -12.7], [-106.1, -11.1]], backs: [14] },
  { id: 'kerbau-l1', depth: 11, points: [[-166.9, 7.4], [-193.8, 0.4]], backs: [0] },
  { id: 'race-course-r1', depth: 13, points: [[-163.4, -67.5], [-169.8, -54.1]], backs: [4] },
  { id: 'race-course-r2', depth: 13, points: [[-116.6, -166.5], [-123.3, -145], [-131.9, -124], [-143.2, -104.1], [-154.3, -85.5]], backs: [0, 0, 0, 0] },
  { id: 'race-course-r3', depth: 13, points: [[-107.5, -200.3], [-111.6, -185]], backs: [0] },
  { id: 'race-course-l1', depth: 13, points: [[-226.3, 44.5], [-221.7, 25.9], [-216.4, 6.3], [-210.8, -12.2], [-204.4, -30.8]], backs: [0, 4, 10, 6] },
  { id: 'sungei-l1', depth: 12, points: [[-79.1, 164.1], [-50.5, 161.6], [-22.8, 164]], backs: [6, 8] },
  { id: 'sungei-l2', depth: 12, points: [[-5.9, 166.4], [15.3, 168.8], [35.9, 169.4], [56.6, 167.5], [79.4, 164.3], [102.3, 161.9], [125.6, 162.1], [148, 164], [169.8, 166.4]], backs: [0, 14, 0, 14, 14, 14, 14, 0] },
  { id: 'sungei-l3', depth: 12, points: [[192.2, 167.5], [215.9, 165.7], [240.5, 162.1]], backs: [0, 0] },
  { id: 'jalan-besar-r1', depth: 13, points: [[196.4, 130.4], [194.3, 147.4]], backs: [0] },
  { id: 'jalan-besar-r2', depth: 13, points: [[203.8, 22.5], [202.2, 43.9], [201, 65.8], [199.9, 87.8], [198.4, 110]], backs: [0, 14, 0, 0] },
  { id: 'jalan-besar-r3', depth: 13, points: [[215.3, -29.6], [210.7, -12.5], [206.7, 2.8]], backs: [12, 0] },
  { id: 'jalan-besar-r4', depth: 13, points: [[226.8, -90.3], [223.1, -71.5], [219.4, -50.8]], backs: [0, 0] },
  { id: 'jalan-besar-l1', depth: 13, points: [[168.9, 150.1], [172.3, 122.7]], backs: [4] },
  { id: 'jalan-besar-l2', depth: 13, points: [[177.2, 46.5], [179, 21]], backs: [6] },
  { id: 'jalan-besar-l3', depth: 13, points: [[181.1, 5.1], [185.2, -13.4], [189.7, -29.7]], backs: [0, 0] },
  { id: 'jalan-besar-l4', depth: 13, points: [[193.2, -45.4], [197.3, -67.9]], backs: [0] },
  { id: 'jalan-besar-l5', depth: 13, points: [[200.3, -84.8], [204.7, -102.5]], backs: [0] },
  { id: 'jalan-besar-l6', depth: 13, points: [[210.9, -128.9], [213.7, -152.3], [216.4, -176.1], [219, -200]], backs: [14, 0, 0] },
  { id: 'syed-alwi-r1', depth: 13, points: [[69.3, -105.3], [44.5, -102.1], [21.1, -104.3]], backs: [0, 10] },
  { id: 'syed-alwi-r2', depth: 13, points: [[183.6, -104.9], [163, -104.1], [142.5, -105.5], [121.8, -109.3], [104, -112]], backs: [10, 12, 10, 0] },
  { id: 'syed-alwi-l1', depth: 13, points: [[23.3, -128], [40.4, -126.1]], backs: [0] },
  { id: 'clive-r1', depth: 12, points: [[0.4, 110.8], [-1.9, 129.9], [-2.9, 150.4]], backs: [0, 4] },
  { id: 'clive-l1', depth: 12, points: [[16.6, -2.9], [27.5, -26]], backs: [0] },
  { id: 'clive-l2', depth: 12, points: [[41.6, -51.3], [61, -77.8]], backs: [0] },
  { id: 'belilios-r1', depth: 12, points: [[-127.8, -80.6], [-98.8, -85.8]], backs: [0] },
  { id: 'belilios-l1', depth: 12, points: [[-82.2, -64.6], [-104.2, -65.2], [-129, -60.5]], backs: [0, 6] },
  { id: 'dunlop-r1', depth: 13, points: [[104.8, 21.8], [86.6, 23.7], [67.2, 22.9]], backs: [8, 8] },
  { id: 'dunlop-r2', depth: 13, points: [[239.5, 20.8], [220.5, 23.6]], backs: [0] },
  { id: 'dunlop-l1', depth: 13, points: [[-32, -0.1], [-14.8, -0.6], [4.1, -2.9]], backs: [0, 12] },
  { id: 'dunlop-l2', depth: 13, points: [[117.8, -0.1], [141.6, -1.8], [164.9, 1.5]], backs: [12, 0] },
  { id: 'dickson-r1', depth: 13, points: [[172, -31.1], [153.1, -31.5]], backs: [0] },
  { id: 'dickson-l1', depth: 13, points: [[-2.8, -47.9], [12.9, -49.1], [30, -51.1]], backs: [0, 12] },
  { id: 'dickson-l2', depth: 13, points: [[71.8, -48.7], [91.6, -44.9], [111.2, -44.3], [131.1, -47.6], [154.1, -51.5], [177.3, -50.3]], backs: [0, 10, 0, 0, 0] },
  { id: 'upper-weld-r1', depth: 12, points: [[96.9, 113.8], [76.9, 112.1], [56.1, 110.5], [37, 110], [16.8, 111.2]], backs: [4, 0, 14, 0] },
  { id: 'weld-r1', depth: 12, points: [[240.3, 133.3], [211.1, 130.2]], backs: [0] },
  { id: 'weld-l1', depth: 12, points: [[216.5, 110.1], [238.9, 112.9]], backs: [14] },
  { id: 'rotan-l1', depth: 12, points: [[-89.6, -184.7], [-67.2, -184.8], [-45.8, -181.8], [-26.5, -179.1], [-5.7, -177.2]], backs: [0, 0, 4, 0] },
];

/** The streets a map, the lamps and the street furniture follow: every road, and the two walking streets wide
 * enough to read. A car cannot stand on the district's edge, so each line stops short of it. */
const MAP_WALKS = ['kerbau', 'campbell'];
export const LITTLE_INDIA_MAP_ROADS = LITTLE_INDIA_STREETS.filter(street => street.kind === 'road' || MAP_WALKS.includes(street.id))
  .map(street => ({ points: planPath(street, 3)
    .map(([x, z]) => ({ x: Math.round(Math.max(-239, Math.min(239, x)) * 10) / 10, z: Math.round(Math.max(-199, Math.min(199, z)) * 10) / 10 }))
    .filter((point, i, all) => !i || point.x !== all[i - 1].x || point.z !== all[i - 1].z) }));

/** Landmarks, each by the rectangle it stands on. */
export const LITTLE_INDIA_TEMPLE = { minX: -96, maxX: -36, minZ: -152, maxZ: -96, gateZ: -124 };
export const LITTLE_INDIA_ARCADE = { minX: -86, maxX: -20, minZ: 66, maxZ: 122, rowDepth: 18, crossX: -53, crossWidth: 8 };
export const LITTLE_INDIA_HERITAGE = { minX: 18, maxX: 60, minZ: 36, maxZ: 74, height: 20 };
export const LITTLE_INDIA_MOSQUE = { minX: 54, maxX: 110, minZ: -28, maxZ: 4, gateX: 82 };
export const LITTLE_INDIA_CHURCH = { minX: 114, maxX: 148, minZ: 24, maxZ: 42 };
export const LITTLE_INDIA_MUSTAFA = { minX: 46, maxX: 176, minZ: -200, maxZ: -136, passage: [106, 114] as const };
export const LITTLE_INDIA_VILLA = { x: -150, z: -30 };
