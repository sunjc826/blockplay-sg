/** Katong / Joo Chiat's streets, open ground and terrace rows as built, from the `streets` plan
 * (src/plans/katong-joo-chiat-streets.ts; the owner approved the build in advance on 2026-12-16, without a verdict on
 * each level). The scene lays these out and the map draws them; the plan file is the proposal and is not read by the
 * game, so a later change to the drawing does not move a built street. Where the build departs from the drawing is
 * listed in docs/KATONG-JOO-CHIAT.md. Data and plain geometry only. Points are world metres, [x, z], north is -z.
 *
 * Joo Chiat Road comes in from Geylang Serai at the north edge and runs south to East Coast Road, which bows across
 * the south. Koon Seng Road, Joo Chiat Place and Joo Chiat Terrace run east from it to Still Road, with Tembeling
 * Road and Everitt Road crossing them; Dunman Road crosses the whole district, and Onan Road, Crane Road, Carpmael
 * Road and Ceylon Road are west of Joo Chiat Road. Back lanes run behind the rows. */
import { planPath, type PlanArea, type PlanPoint, type PlanStreet } from './level-plan';
import { planKerbedStreets, type PlanStreetFinish } from './plan-kerbed-streets';
import type { KerbedStreets } from './kerbed-streets';
import { roadOut } from './roads-out';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
type Rect = { minX: number; maxX: number; minZ: number; maxZ: number };
const rect = (r: Rect, grow = 0) => box(r.minX - grow, r.minZ - grow, r.maxX + grow, r.maxZ + grow);

/** The ground: everything out past the district's edge. */
export const KATONG_LAND: readonly PlanPoint[] = [[-272, -216], [272, -216], [272, 216], [-272, 216]];

/** Landmarks and lots, each by the ground it stands on. */
export const KATONG_YARD: Rect = { minX: -26, maxX: 22, minZ: -26.5, maxZ: -12 };
/** A house lot left open in Koon Seng Road's north row: a pocket garden that runs through to the back lane. */
export const KATONG_POCKET: Rect = { minX: -21.8, maxX: -7.6, minZ: -82, maxZ: -63.2 };
export const KATONG_RED_HOUSE: Rect = { minX: -250, maxX: -208, minZ: 92, maxZ: 110 };
export const KATONG_LAKSA: Rect = { minX: -117, maxX: -95, minZ: 81, maxZ: 98 };
export const KATONG_HINDU_TEMPLE: Rect = { minX: -194, maxX: -132, minZ: 58, maxZ: 90 };
export const KATONG_FOOD_CENTRE: Rect = { minX: -214, maxX: -164, minZ: -22, maxZ: 26 };
export const KATONG_CAR_PARK: Rect = { minX: -258, maxX: -222, minZ: -22, maxZ: 28 };
export const KATONG_FLATS_LOT: Rect = { minX: -258, maxX: -168, minZ: -204, maxZ: -106 };
export const KATONG_FLATS: readonly { x: number; z: number; height: number }[] = [{ x: -236, z: -182, height: 36 }, { x: -192, z: -128, height: 42 }];
export const KATONG_MOSQUE: Rect = { minX: -96, maxX: -65, minZ: -203, maxZ: -161 };
export const KATONG_KUAN_IM: Rect = { minX: 14, maxX: 74, minZ: -205, maxZ: -182 };
export const KATONG_FIELD: Rect = { minX: 200, maxX: 258, minZ: -120, maxZ: -54 };
export const KATONG_BUNGALOWS: Rect = { minX: 201, maxX: 258, minZ: -28, maxZ: 96 };
/** The middle of each bungalow; a house is twenty-two metres by fourteen. */
export const KATONG_BUNGALOW_HOUSES: readonly PlanPoint[] = [[234, -8], [236, 34], [234, 76]];
export const KATONG_SQUARE: Rect = { minX: -194, maxX: -72, minZ: 126, maxZ: 204 };
export const KATONG_STATION: Rect = { minX: -152, maxX: -106, minZ: 138, maxZ: 154 };
export const KATONG_HOTEL: Rect = { minX: -166, maxX: -130, minZ: 180, maxZ: 202 };
export const KATONG_ROXY: Rect = { minX: -256, maxX: -204, minZ: 150, maxZ: 200 };
export const KATONG_I12: Rect = { minX: -36, maxX: 22, minZ: 128, maxZ: 182 };
/** i12 Katong is two halves with an open court between them, this wide, from the road to the yard behind. */
export const KATONG_I12_COURT = 16;
export const KATONG_PARKWAY: Rect = { minX: 36, maxX: 96, minZ: 164, maxZ: 202 };
export const KATONG_CHURCH: Rect = { minX: 136, maxX: 178, minZ: 160, maxZ: 198 };
export const KATONG_VILLA: Rect = { minX: 214, maxX: 250, minZ: 168, maxZ: 190 };

export const KATONG_AREAS: readonly PlanArea[] = [
  { id: 'field', kind: 'planting', name: 'Telok Kurau field', smooth: false, outline: rect(KATONG_FIELD) },
  { id: 'flats-lawn', kind: 'planting', name: 'Haig Road flats', smooth: false, outline: rect(KATONG_FLATS_LOT) },
  { id: 'dunman-green', kind: 'planting', smooth: false, outline: box(-258, -42, -186, -24) },
  { id: 'temple-garden', kind: 'planting', smooth: false, outline: box(-258, 69, -198, 87) },
  { id: 'square-lawn', kind: 'planting', smooth: false, outline: box(-194, 127, -168, 204) },
  { id: 'station-lawn', kind: 'planting', smooth: false, outline: box(-160, 126, -98, 136) },
  { id: 'villa-lawn', kind: 'planting', name: 'Karikal Mahal', smooth: false, outline: box(200, 126, 260, 162) },
  { id: 'bungalow-gardens', kind: 'planting', name: 'Still Road bungalows', smooth: false, outline: rect(KATONG_BUNGALOWS) },
  { id: 'church-lawn', kind: 'planting', smooth: false, outline: box(124, 150, 184, 158) },
  { id: 'church-garden', kind: 'planting', smooth: false, outline: box(179, 158, 184, 204) },
  { id: 'roxy-verge', kind: 'planting', smooth: false, outline: box(-260, 140, -200, 147) },
  { id: 'parkway-lawn', kind: 'planting', smooth: false, outline: box(32, 150, 98, 157) },
  { id: 'kuan-im-garden', kind: 'planting', smooth: false, outline: box(78, -204, 100, -192) },
  { id: 'yard-bed', kind: 'planting', smooth: false, outline: box(-25, -25.5, -15, -19) },
  { id: 'pocket-lawn', kind: 'planting', name: 'Koon Seng pocket garden', smooth: false, outline: rect(KATONG_POCKET) },
  { id: 'yard', kind: 'plaza', name: 'Back-lane yard', smooth: false, outline: rect(KATONG_YARD) },
  { id: 'red-house-yard', kind: 'plaza', name: 'Red House', smooth: false, outline: box(-260, 88, -200, 113) },
  { id: 'laksa-floor', kind: 'plaza', name: 'Katong laksa corner', smooth: false, outline: rect(KATONG_LAKSA, 1) },
  { id: 'temple-court', kind: 'plaza', name: 'Sri Senpaga Vinayagar temple', smooth: false, outline: rect(KATONG_HINDU_TEMPLE) },
  { id: 'food-centre-floor', kind: 'plaza', name: 'Dunman Food Centre', smooth: false, outline: rect(KATONG_FOOD_CENTRE, 2) },
  { id: 'car-park', kind: 'plaza', smooth: false, outline: rect(KATONG_CAR_PARK) },
  { id: 'flats-court', kind: 'plaza', smooth: false, outline: box(-226, -168, -202, -142) },
  { id: 'mosque-court', kind: 'plaza', name: 'Masjid Khalid', smooth: false, outline: rect(KATONG_MOSQUE, 1) },
  { id: 'kuan-im-court', kind: 'plaza', name: 'Kuan Im Tng temple', smooth: false, outline: box(14, -205, 74, -175) },
  { id: 'square-court', kind: 'plaza', name: 'Katong Square', smooth: false, outline: box(-168, 136, -72, 204) },
  { id: 'station-drive', kind: 'plaza', smooth: false, outline: box(-98, 124, -72, 137) },
  { id: 'roxy-plaza', kind: 'plaza', name: 'Roxy Square', smooth: false, outline: box(-260, 147, -200, 204) },
  { id: 'i12-floor', kind: 'plaza', name: 'i12 Katong', smooth: false, outline: box(-40, 122, 28, 204) },
  { id: 'parkway-plaza', kind: 'plaza', name: 'Parkway Parade', smooth: false, outline: box(28, 157, 100, 206) },
  { id: 'church-court', kind: 'plaza', name: 'Church of the Holy Family', smooth: false, outline: box(122, 158, 179, 206) },
  { id: 'villa-drive', kind: 'plaza', smooth: false, outline: box(200, 162, 260, 204) },
];

export const KATONG_STREETS: readonly PlanStreet[] = [
  { id: 'east-coast', name: 'East Coast Road', kind: 'road', width: 12, pavement: 4, path: [[-265, 126], [-200, 120], [-130, 110], [-56, 106], [10, 112], [80, 107], [150, 115], [188, 112], [215, 111], [233, 109.6], [248, 104.4], [255, 103], [262, 103], [269, 103], [297, 103]] },
  { id: 'koon-seng', name: 'Koon Seng Road', kind: 'road', width: 7, pavement: 2.5, path: [[-54, -52], [-8, -57], [42, -51], [80, -56], [118, -50], [155, -55], [187, -50]] },
  { id: 'joo-chiat', name: 'Joo Chiat Road', kind: 'road', width: 8, pavement: 3, path: [[-51.2, -242], [-51.2, -220], [-51.2, -212], [-51.2, -207], [-51.2, -203], [-51.4, -199.5], [-52.2, -194], [-54, -183], [-56.2, -172], [-57, -160], [-55.5, -150], [-52.7, -138], [-49.9, -126], [-47, -108], [-49.4, -92], [-58, -52], [-48, 2], [-59, 56], [-56, 106], [-51, 150], [-56, 210]] },
  { id: 'still', name: 'Still Road', kind: 'road', width: 10, pavement: 3, path: [[184, -210], [189, -155], [184, -100], [190, -45], [185, 10], [191, 62], [188, 112], [192, 160], [188, 210]] },
  { id: 'dunman', name: 'Dunman Road', kind: 'road', width: 9, pavement: 3, path: [[-265, 48], [-205, 40], [-150, 44], [-100, 36], [-54, 38], [0, 31], [42, 35], [110, 27], [150, 31], [187, 26]] },
  { id: 'tembeling', name: 'Tembeling Road', kind: 'road', width: 7, pavement: 2.5, path: [[44, -170], [39, -110], [44, -52], [39, -8], [43, 34], [38, 72], [42, 109]] },
  { id: 'everitt', name: 'Everitt Road', kind: 'road', width: 6, pavement: 2, path: [[116, -170], [121, -110], [116, -52], [122, -8], [118, 33]] },
  { id: 'joo-chiat-place', name: 'Joo Chiat Place', kind: 'road', width: 7, pavement: 2.5, path: [[-50, -111], [-5, -115], [41, -111], [80, -116], [118, -111], [155, -115], [187, -110]] },
  { id: 'joo-chiat-terrace', name: 'Joo Chiat Terrace', kind: 'road', width: 6, pavement: 2, path: [[-52, -169], [-5, -165], [42, -170], [80, -165], [117, -170], [155, -165], [186, -168]] },
  { id: 'onan', name: 'Onan Road', kind: 'road', width: 7, pavement: 2.5, path: [[-146, -210], [-151, -160], [-146, -104], [-152, -50], [-147, 0], [-151, 43]] },
  { id: 'ceylon', name: 'Ceylon Road', kind: 'road', width: 7, pavement: 2.5, path: [[-126, 40], [-121, 74], [-126, 110]] },
  { id: 'crane', name: 'Crane Road', kind: 'road', width: 6, pavement: 2, path: [[-150, -98], [-100, -91], [-52, -88]] },
  { id: 'carpmael', name: 'Carpmael Road', kind: 'road', width: 6, pavement: 2, path: [[-265, -70], [-210, -77], [-150, -71]] },
  { id: 'chapel', name: 'Chapel Road', kind: 'road', width: 6, pavement: 2, path: [[112, 110], [108, 150], [112, 208]] },
  { id: 'lane-a', kind: 'walk', width: 4, path: [[-46, -140], [-4, -139], [40, -141.5], [80, -139.5], [118, -141.5], [155, -139.5], [183, -140]] },
  { id: 'lane-b', kind: 'walk', width: 4, path: [[-46, -86], [-6, -89], [42, -84.5], [80, -89], [118, -84], [155, -88], [184, -85]] },
  { id: 'lane-c', kind: 'walk', width: 4, path: [[-45, -7], [-4, -10], [40, -8], [80, -12], [118, -10], [155, -14], [184, -12]] },
  { id: 'lane-d', kind: 'walk', width: 4, path: [[-120, 75], [-90, 72], [-57, 74], [-8, 71], [40, 72], [80, 68], [118, 70], [150, 68], [186, 69]] },
  { id: 'lane-w1', kind: 'walk', width: 4, path: [[-99, 28], [-103, -30], [-99, -84]] },
  { id: 'lane-w2', kind: 'walk', width: 4, path: [[-100, -100], [-104, -135], [-100, -158]] },
  { id: 'lane-s', kind: 'walk', width: 4, path: [[28, 142], [66, 139], [106, 142]] },
  { id: 'lane-s2', kind: 'walk', width: 4, path: [[114, 141], [150, 143], [186, 140]] },
];
export const katongStreet = (id: string) => KATONG_STREETS.find(street => street.id === id)!;

/**
 * How each road's edges are finished (kerbed-streets), within the pavement the plan gives it. East Coast Road and Joo
 * Chiat Road are the shophouse streets, their five-foot ways opening onto granite footways with grey kerbs. Dunman
 * Road, Still Road and Onan Road have plain concrete, with grass verges under trees where the pavement has room (laid
 * by the scene). The terrace streets between them, Koon Seng Road among them, have painted kerbs and concrete. The
 * rows' five-foot ways come out to the kerb, so no street has room for a verge, and where a row's straight front cuts
 * the inside of a street's bend the carriageway is what is left between the five-foot ways: each street keeps one
 * width, the narrowest it has. One row on Joo Chiat Road was bent back to follow the road past Koon Seng Road.
 */
const SIDE: PlanStreetFinish = { kerb: 'painted', verge: 'none', footway: 'concrete' };
const FINISH: Record<string, PlanStreetFinish> = {
  'east-coast': { kerb: 'plain', verge: 'none', footway: 'pavers', width: 11.6, outs: [roadOut('katong-joo-chiat-to-changi')] },
  'joo-chiat': { kerb: 'plain', verge: 'none', footway: 'pavers', width: 7.4, centre: true, outs: [roadOut('katong-joo-chiat-to-geylang')] },
  dunman: { kerb: 'plain', verge: 'none', footway: 'concrete', width: 8.4 },
  still: { kerb: 'plain', verge: 'none', footway: 'concrete', width: 9.8 },
  onan: { kerb: 'plain', verge: 'none', footway: 'concrete', width: 6.4 },
  'koon-seng': SIDE, tembeling: SIDE, everitt: SIDE, 'joo-chiat-place': { ...SIDE, width: 6.2 }, 'joo-chiat-terrace': { ...SIDE, width: 5.6 },
  ceylon: SIDE, crane: SIDE, carpmael: SIDE, chapel: SIDE,
};
/** Where the district ends; the scene's bounds are these. */
export const KATONG_EDGE = { minX: -265, maxX: 265, minZ: -210, maxZ: 210 };
/**
 * The roads at street level: carriageways a kerb below the pavements, zebras where the back lanes cross a street and
 * two on East Coast Road by the malls. The back lanes are walks, at the pavement's level.
 */
export const KATONG_KERBED: KerbedStreets = planKerbedStreets(KATONG_STREETS, FINISH, KATONG_EDGE, [
  // The back lanes over Tembeling Road and Everitt Road, and the lane behind East Coast Road over Joo Chiat Road.
  ['tembeling', 41, -141.5], ['everitt', 118.9, -84], ['everitt', 121.9, -10.2], ['joo-chiat', -59, 74],
  // East Coast Road between the laksa corner and i12, and by Katong Square.
  ['east-coast', -6, 111], ['east-coast', -172, 117],
]);

/** A row of terrace houses by the line of its front wall. The front faces the right of travel on the map (north up),
 * the houses stand `depth` behind the line, and each stretch may have a plain rear block of `backs` metres. A `shop`
 * row is the shophouses of the main roads, a `home` row a side street's terrace of houses, and an `ornate` row one of
 * Koon Seng Road's, which stands back behind a strip of front gardens. `named` marks houses that are one of the
 * district's known shops, by their place in the row counted from its first point. */
export type KatongHouse = 'kim-choo' | 'rumah-bebe' | 'antique-house';
export interface KatongRow { id: string; kind: 'shop' | 'home' | 'ornate'; depth: number; points: readonly PlanPoint[]; backs: readonly number[]; named?: Readonly<Record<number, KatongHouse>> }
/** How far an ornate row's front garden runs out from its five-foot way. */
export const KATONG_GARDEN = 2.6;
export const KATONG_ROWS: readonly KatongRow[] = [
  { id: 'east-coast-l1', kind: 'shop', depth: 13, points: [[-196.6, 109.2], [-171.2, 105.4]], backs: [0] },
  { id: 'east-coast-l2', kind: 'shop', depth: 13, points: [[-91.7, 96.6], [-67.3, 95.7]], backs: [4] },
  { id: 'east-coast-l3', kind: 'shop', depth: 13, points: [[-48.7, 96], [-19.6, 99.1]], backs: [4], named: { 0: 'kim-choo', 1: 'kim-choo', 2: 'rumah-bebe', 3: 'rumah-bebe' } },
  { id: 'east-coast-l3b', kind: 'shop', depth: 13, points: [[-14.2, 99.65], [2.2, 101.4], [18.1, 101.5], [32.5, 100.4]], backs: [4, 0, 10] },
  { id: 'east-coast-l4', kind: 'shop', depth: 13, points: [[48.3, 98.6], [62.7, 97.3], [80.6, 96.7], [98.4, 98.1], [142.6, 104.3], [158.4, 104.6], [178.6, 103]], backs: [8, 8, 10, 10, 0, 0] },
  { id: 'east-coast-r1', kind: 'shop', depth: 13, points: [[103.8, 119.6], [87.6, 117.7], [71.6, 117.4], [28.4, 121.4]], backs: [4, 0, 0], named: { 2: 'antique-house', 3: 'antique-house' } },
  { id: 'east-coast-r2', kind: 'shop', depth: 13, points: [[178.9, 123.7], [159.2, 125.2], [149.5, 125.3], [131.6, 123.8], [117.4, 121.8]], backs: [0, 0, 0, 0] },
  { id: 'koon-seng-l1', kind: 'ornate', depth: 12, points: [[-42, -66.8], [-22.5, -69.2]], backs: [0] },
  { id: 'koon-seng-l1b', kind: 'ornate', depth: 12, points: [[-6.8, -69.9], [6.3, -68.8], [32.8, -64.7]], backs: [0, 0] },
  { id: 'koon-seng-l2', kind: 'ornate', depth: 12, points: [[50.5, -64.5], [69, -68], [80, -68.9], [92.1, -67.7], [108.9, -64.1]], backs: [0, 0, 0, 0] },
  { id: 'koon-seng-l3', kind: 'ornate', depth: 12, points: [[125.5, -63.5], [144, -66.9], [161, -67.6], [174.1, -65.8]], backs: [0, 0, 0] },
  { id: 'koon-seng-r1', kind: 'ornate', depth: 12, points: [[33.8, -38.6], [6, -42.8]], backs: [0] },
  { id: 'koon-seng-r1b', kind: 'ornate', depth: 12, points: [[0, -43.5], [-25.8, -42.9], [-46.1, -40.1]], backs: [0, 0] },
  { id: 'koon-seng-r2', kind: 'ornate', depth: 12, points: [[110.5, -37.7], [87.5, -42.3], [50.7, -38.6]], backs: [10, 0] },
  { id: 'koon-seng-r3', kind: 'ornate', depth: 12, points: [[179.9, -38.3], [166.7, -40.9], [155, -42.1], [125.8, -37.5]], backs: [8, 0, 10] },
  { id: 'joo-chiat-l1', kind: 'shop', depth: 13, points: [[-42.9, -202.5], [-47.7, -175.4]], backs: [0] },
  { id: 'joo-chiat-l2', kind: 'shop', depth: 13, points: [[-48.7, -160.6], [-45.6, -143.1]], backs: [0] },
  { id: 'joo-chiat-l3', kind: 'shop', depth: 13, points: [[-42.4, -131.6], [-39.8, -119.9]], backs: [0] },
  { id: 'joo-chiat-l4', kind: 'shop', depth: 13, points: [[-39, -104.1], [-40.3, -94.3]], backs: [0] },
  { id: 'joo-chiat-l5', kind: 'shop', depth: 13, points: [[-44.1, -23.8], [-41.1, -11.3]], backs: [0] },
  { id: 'joo-chiat-l6', kind: 'shop', depth: 13, points: [[-40, -3.5], [-40.3, 10], [-42.7, 22.6]], backs: [14, 0] },
  { id: 'joo-chiat-l7', kind: 'shop', depth: 13, points: [[-49.1, 46.6], [-50.7, 56.6], [-51, 69.4]], backs: [0, 14] },
  { id: 'joo-chiat-r1', kind: 'shop', depth: 13, points: [[-57.2, -94.9], [-55.6, -113.8], [-57.9, -125.5], [-63.4, -146], [-65.1, -157.8]], backs: [0, 12, 0, 14] },
  { id: 'joo-chiat-r2', kind: 'shop', depth: 13, points: [[-61.6, 29.1], [-57.8, 14.2], [-56.3, 1.9], [-57.7, -10.1], [-64.5, -36.3], [-65.9, -45.4], [-66.6, -56], [-61.5, -78.7]], backs: [0, 14, 0, 14, 14, 0, 0] },
  { id: 'joo-chiat-r3', kind: 'shop', depth: 13, points: [[-67.6, 67.8], [-66.4, 48.5]], backs: [0] },
  { id: 'still-l1', kind: 'home', depth: 12, points: [[194.4, -201.2], [197.6, -171], [198.3, -155.3], [197.5, -140.3], [195.5, -125.2]], backs: [14, 14, 14, 14] },
  { id: 'still-l2', kind: 'home', depth: 12, points: [[199.1, -49.3], [198.7, -32.2]], backs: [14] },
  { id: 'still-r1', kind: 'home', depth: 12, points: [[178.7, -173.4], [175.4, -202.9]], backs: [0] },
  { id: 'still-r2', kind: 'home', depth: 12, points: [[179, -143.1], [179.6, -159]], backs: [0] },
  { id: 'still-r3', kind: 'home', depth: 12, points: [[176.1, -120.5], [177.9, -133.6]], backs: [0] },
  { id: 'still-r4', kind: 'home', depth: 12, points: [[175, -93], [174.8, -104.8]], backs: [0] },
  { id: 'still-r5', kind: 'home', depth: 12, points: [[176.1, 18.7], [175.9, 3.5], [176.9, -8.2]], backs: [0, 14] },
  { id: 'still-r6', kind: 'home', depth: 12, points: [[181.7, 64.4], [178.6, 37.1]], backs: [0] },
  { id: 'still-r7', kind: 'home', depth: 12, points: [[180.3, 87.5], [181.5, 73]], backs: [14] },
  { id: 'dunman-l1', kind: 'home', depth: 12, points: [[-139.1, 34], [-103.3, 27.5]], backs: [0] },
  { id: 'dunman-l2', kind: 'home', depth: 12, points: [[-94.5, 27], [-77.7, 28.1]], backs: [0] },
  { id: 'dunman-l3', kind: 'home', depth: 12, points: [[-23.3, 24.9], [-6.8, 22.6], [5.2, 22.3], [32.3, 25.9]], backs: [0, 14, 0] },
  { id: 'dunman-l4', kind: 'home', depth: 12, points: [[50.7, 25.5], [93.2, 19.7], [113.2, 18.2]], backs: [0, 0] },
  { id: 'dunman-l5', kind: 'home', depth: 12, points: [[127.2, 19.2], [146.3, 22.1], [161.7, 21.2]], backs: [0, 4] },
  { id: 'dunman-r1', kind: 'home', depth: 12, points: [[-197.1, 48.9], [-219.6, 50], [-256.7, 55.6]], backs: [14, 0] },
  { id: 'dunman-r2', kind: 'home', depth: 12, points: [[-82.3, 45.3], [-99.8, 44.8], [-116.5, 47.4]], backs: [10, 0] },
  { id: 'dunman-r3', kind: 'home', depth: 12, points: [[33, 43.6], [9.8, 40.3], [0.2, 39.8], [-11.8, 40.9], [-34.3, 44.5]], backs: [0, 14, 0, 0] },
  { id: 'dunman-r4', kind: 'home', depth: 12, points: [[113.2, 35.8], [95.3, 37.2], [49.3, 43.3]], backs: [14, 0] },
  { id: 'dunman-r5', kind: 'home', depth: 12, points: [[164, 38.7], [145.5, 39.7], [123.1, 36.4]], backs: [12, 12] },
  { id: 'tembeling-l1', kind: 'home', depth: 11, points: [[51, -162.2], [49.2, -145.3]], backs: [0] },
  { id: 'tembeling-l2', kind: 'home', depth: 11, points: [[48.4, -137.4], [47.2, -121.8]], backs: [0] },
  { id: 'tembeling-l3', kind: 'home', depth: 11, points: [[47, -103.5], [48.3, -89.1]], backs: [0] },
  { id: 'tembeling-l4', kind: 'home', depth: 11, points: [[48.7, -24.4], [47.3, -14.9]], backs: [6] },
  { id: 'tembeling-l5', kind: 'home', depth: 11, points: [[46.9, -4], [48.5, 11]], backs: [14] },
  { id: 'tembeling-l6', kind: 'home', depth: 11, points: [[47.7, 57.2], [46.3, 65.5]], backs: [4] },
  { id: 'tembeling-r1', kind: 'home', depth: 11, points: [[33.5, -144.9], [35.1, -159.9]], backs: [0] },
  { id: 'tembeling-r2', kind: 'home', depth: 11, points: [[31.5, -119.7], [32.5, -134.8]], backs: [0] },
  { id: 'tembeling-r3', kind: 'home', depth: 11, points: [[32.3, -91.4], [31.4, -104]], backs: [0] },
  { id: 'tembeling-r4', kind: 'home', depth: 11, points: [[32.4, 8.1], [31.3, -4.6]], backs: [12] },
  { id: 'tembeling-r5', kind: 'home', depth: 11, points: [[30.4, 68.1], [31.6, 58.4]], backs: [8] },
  { id: 'everitt-l1', kind: 'home', depth: 11, points: [[124.4, -159.9], [126, -144.9]], backs: [0] },
  { id: 'everitt-l2', kind: 'home', depth: 11, points: [[127, -134.8], [128, -120.6]], backs: [0] },
  { id: 'everitt-l3', kind: 'home', depth: 11, points: [[128.1, -104], [127.2, -91.5]], backs: [0] },
  { id: 'everitt-l4', kind: 'home', depth: 11, points: [[129.3, -6.9], [128.8, 4.7]], backs: [6] },
  { id: 'everitt-r1', kind: 'home', depth: 11, points: [[111.3, -145.4], [109.5, -162.2]], backs: [0] },
  { id: 'everitt-r2', kind: 'home', depth: 11, points: [[113.3, -121.8], [112.1, -137.5]], backs: [0] },
  { id: 'everitt-r3', kind: 'home', depth: 11, points: [[112.2, -89.1], [113.5, -103.5]], backs: [0] },
  { id: 'everitt-r4', kind: 'home', depth: 11, points: [[114.3, 3.4], [114.7, -6]], backs: [14] },
  { id: 'joo-chiat-place-l1', kind: 'home', depth: 11, points: [[-23.8, -121.7], [-5.2, -122.8], [16.7, -121]], backs: [0, 0] },
  { id: 'joo-chiat-place-l2', kind: 'home', depth: 11, points: [[63.9, -122.1], [80.3, -123.8], [96.5, -122]], backs: [0, 0] },
  { id: 'joo-chiat-place-l3', kind: 'home', depth: 11, points: [[142.5, -121.8], [161.4, -122.4]], backs: [0] },
  { id: 'joo-chiat-place-r1', kind: 'home', depth: 11, points: [[17.7, -105.2], [-4.4, -107.2], [-23.4, -106.1]], backs: [0, 0] },
  { id: 'joo-chiat-place-r2', kind: 'home', depth: 11, points: [[99.5, -105.5], [88.2, -107.6], [60.9, -105.6]], backs: [0, 0] },
  { id: 'joo-chiat-place-r3', kind: 'home', depth: 11, points: [[159.7, -106.9], [141.9, -105.9]], backs: [0] },
  { id: 'joo-chiat-terrace-l1', kind: 'home', depth: 11, points: [[-31.3, -174], [-5.3, -172.3], [11.7, -173.8]], backs: [14, 0] },
  { id: 'joo-chiat-terrace-l2', kind: 'home', depth: 11, points: [[76.5, -172.5], [106.7, -176.4], [116.6, -177.3], [127.6, -176.5], [151.1, -172.6], [163.8, -172.6]], backs: [0, 12, 12, 14, 0] },
  { id: 'joo-chiat-terrace-r1', kind: 'home', depth: 11, points: [[18.7, -160.1], [-5.1, -157.7], [-28.9, -159.1]], backs: [0, 0] },
  { id: 'joo-chiat-terrace-r2', kind: 'home', depth: 11, points: [[94.3, -159.2], [80.1, -157.7], [65.9, -159.2]], backs: [0, 0] },
  { id: 'joo-chiat-terrace-r3', kind: 'home', depth: 11, points: [[163.8, -157.9], [153.9, -157.8], [141.2, -159.3]], backs: [0, 0] },
  { id: 'onan-l1', kind: 'home', depth: 11, points: [[-139, -203], [-141.9, -180.4], [-143.2, -160.2], [-142.4, -147.1], [-138.9, -118.2], [-138.2, -103.4]], backs: [14, 4, 0, 14, 0] },
  { id: 'onan-l2', kind: 'home', depth: 11, points: [[-139.3, -88.6], [-143.3, -62], [-144.2, -49.9], [-143.5, -37.8], [-139.5, -5.6], [-140, 16.4]], backs: [0, 14, 0, 14, 12] },
  { id: 'onan-r1', kind: 'home', depth: 11, points: [[-156.5, -78.9], [-153.9, -101.9]], backs: [0] },
  { id: 'onan-r2', kind: 'home', depth: 11, points: [[-157.9, -26.9], [-159.8, -50], [-158.6, -64.9]], backs: [14, 0] },
  { id: 'crane-l1', kind: 'home', depth: 11, points: [[-124.2, -101.5], [-106.5, -99.1]], backs: [6] },
  { id: 'crane-l2', kind: 'home', depth: 11, points: [[-95.8, -98], [-73.2, -96.4]], backs: [0] },
  { id: 'crane-r1', kind: 'home', depth: 11, points: [[-103.3, -84], [-125.3, -86.9]], backs: [12] },
  { id: 'crane-r2', kind: 'home', depth: 11, points: [[-78, -82], [-95.2, -83.2]], backs: [14] },
  { id: 'carpmael-l1', kind: 'home', depth: 11, points: [[-254.4, -79.1], [-226.2, -83.3], [-210.7, -84.3], [-192.9, -83.5], [-170.7, -81]], backs: [6, 6, 6, 6] },
  { id: 'carpmael-r1', kind: 'home', depth: 11, points: [[-172.6, -66.6], [-194.2, -69], [-210.3, -69.7], [-232.4, -67.8], [-256.9, -63.9]], backs: [4, 0, 14, 0] },
];

/** The streets a map, the lamps and the street furniture follow: every road. A car cannot stand on the district's
 * edge, so each line stops short of it. */
export const KATONG_MAP_ROADS = KATONG_STREETS.filter(street => street.kind === 'road')
  .map(street => ({ points: planPath(street, 3)
    .map(([x, z]) => ({ x: Math.round(Math.max(-259, Math.min(259, x)) * 10) / 10, z: Math.round(Math.max(-204, Math.min(204, z)) * 10) / 10 }))
    .filter((point, i, all) => !i || point.x !== all[i - 1].x || point.z !== all[i - 1].z) }));
