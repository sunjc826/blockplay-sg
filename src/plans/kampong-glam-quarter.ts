/** Kampong Glam redrawn as the quarter round the Sultan Mosque: Bussorah Street running up to the dome, Arab Street,
 * Haji Lane and Bali Lane on one side of it, Kandahar Street and the Istana in its walled grounds on the other, with
 * Beach Road and North Bridge Road across the ends and the Bugis malls on Victoria Street. A proposal at the sketch
 * and the ground plan, drawn together (LEVEL-DESIGN principle 34). The owner approved the build in advance on
 * 2026-12-16, so this file stays the proposal and the built ground is a copy in src/game/kampong-glam-layout.ts;
 * docs/KAMPONG-GLAM.md lists where the build departs from this drawing. Drawn from general knowledge of the area,
 * with no reference image captured.
 *
 * The map is turned from the compass so that the mosque and the Bussorah Street mall stay exactly where they stand:
 * the mall runs up the map from the mosque to Beach Road. The district as it stood was a grid of straight roads in a
 * ring road, with Haji Lane on the wrong side of the mosque, a mall where the lanes belong and terraces alone on
 * paving in the north. */
import type { LevelPlan, PlanBlock, PlanPoint } from '../game/level-plan';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** A row of shophouses by the line of its front wall. The front faces the right of travel on the map (north up);
 * the houses stand `depth` behind the line, and each stretch may have a plain rear block of `backs` metres. A `lane`
 * row stands straight on a narrow lane, with no covered walk in front. */
interface Row { id: string; depth: number; lane?: boolean; points: readonly PlanPoint[]; backs: readonly number[] }
const ROWS: readonly Row[] = [
  { id: 'arab-l1', depth: 13, points: [[54.6, 158.5], [55.5, 137.5], [56.4, 116.6], [57.3, 95.6]], backs: [4, 0, 0] },
  { id: 'arab-l2', depth: 13, points: [[64.4, -34.5], [66.1, -54.6], [66, -74.5], [64.6, -95.2], [63.4, -116.7]], backs: [0, 0, 0, 0] },
  { id: 'arab-l3', depth: 13, points: [[63.4, -131.3], [64.1, -152.5], [64.8, -166.6]], backs: [0, 0] },
  { id: 'arab-r1', depth: 13, points: [[88.1, -165.4], [87.2, -144.6], [86.7, -124], [87.4, -103.9]], backs: [0, 0, 0] },
  { id: 'arab-r2', depth: 13, points: [[88, -96], [89.4, -74.6], [89.4, -52.6], [87.5, -31]], backs: [0, 0, 0] },
  { id: 'arab-r3', depth: 13, points: [[85.8, -15.1], [84.7, 4.7], [85.6, 24.8], [86.7, 46.7], [86.4, 54.4]], backs: [0, 0, 0, 0] },
  { id: 'haji-l1', depth: 11, lane: true, points: [[113, 59], [115.1, 38.3], [114.4, 17.7], [113.2, -3.4], [113.2, -10.6]], backs: [0, 0, 0, 0] },
  { id: 'haji-l2', depth: 11, lane: true, points: [[114.2, -22.7], [116.9, -43.6], [118.2, -64.2], [116.8, -84.9], [116.1, -91.9]], backs: [0, 0, 0, 0] },
  { id: 'haji-l3', depth: 11, lane: true, points: [[115.3, -104], [115.6, -125.2], [116.7, -146.2], [117.6, -160.2]], backs: [0, 0, 0] },
  { id: 'haji-r1', depth: 11, lane: true, points: [[123.6, -165.8], [122.2, -144.9], [121.1, -124], [121, -103.2]], backs: [0, 0, 0] },
  { id: 'haji-r2', depth: 11, lane: true, points: [[121.4, -95.3], [123.3, -74.4], [123.5, -53], [121, -32], [120.1, -25.1]], backs: [0, 0, 0, 0] },
  { id: 'haji-r3', depth: 11, lane: true, points: [[119.1, -15.3], [119.2, 5.4], [120.6, 26.3], [120, 47.7], [119.2, 54.7]], backs: [0, 0, 0, 0] },
  { id: 'beach-l1', depth: 12, points: [[225, -163.6], [204, -165.1]], backs: [0] },
  { id: 'beach-l2', depth: 12, points: [[48.6, -165.1], [29, -165.1], [22.3, -164.8]], backs: [0, 0] },
  { id: 'beach-l3', depth: 12, points: [[4.8, -163.4], [-16.2, -161.6], [-37.3, -160], [-51.2, -158.9]], backs: [0, 0, 0] },
  { id: 'beach-l4', depth: 12, points: [[-67, -157.5], [-87.6, -155.5], [-107.9, -152.8], [-114.7, -151.8]], backs: [4, 0, 6] },
  { id: 'beach-l5', depth: 12, points: [[-130.5, -149.4], [-151.5, -146.3], [-165.6, -144.5]], backs: [4, 0] },
  { id: 'baghdad-l1', depth: 11, points: [[-44.3, -135], [-32, -133.3], [-12.8, -135], [1.6, -136.7]], backs: [0, 0, 0] },
  { id: 'baghdad-l2', depth: 11, points: [[17.6, -136.7], [37.8, -133.3], [43.8, -133.3]], backs: [0, 4] },
  { id: 'baghdad-r1', depth: 11, points: [[-30.3, -112.8], [-46.1, -114.6]], backs: [0] },
  { id: 'baghdad-r2', depth: 11, points: [[-67.7, -114.1], [-89.7, -110], [-113, -113.1]], backs: [4, 0] },
  { id: 'baghdad-r3', depth: 11, points: [[-132.8, -112], [-153.1, -107], [-174.8, -103.5]], backs: [0, 0] },
  { id: 'kandahar-l1', depth: 11, points: [[-67.4, 78.2], [-65.6, 57.4], [-64.3, 36.9], [-64.8, 17.2], [-67.1, -3.5], [-68.1, -25.8], [-66.5, -47.5], [-65.2, -67.5], [-66.8, -87], [-67.7, -93.9]], backs: [0, 0, 4, 0, 0, 0, 8, 0, 14] },
  { id: 'kandahar-r1', depth: 11, points: [[-48, -99.7], [-44.8, -70.8], [-45.9, -48.5], [-47.1, -34.7]], backs: [0, 0, 0] },
  { id: 'sultan-gate-l1', depth: 12, points: [[-131.2, -49.9], [-133.4, -70.9], [-133.9, -93.6]], backs: [10, 14] },
  { id: 'sultan-gate-r2', depth: 12, points: [[-112.5, -100.1], [-113.4, -93.6], [-113.2, -74.5]], backs: [4, 0] },
  { id: 'north-bridge-l1', depth: 13, points: [[39.6, 93.4], [18.4, 94.3]], backs: [0] },
  { id: 'north-bridge-l2', depth: 13, points: [[2.6, 95], [-10.7, 95.9]], backs: [0] },
  { id: 'north-bridge-l3', depth: 13, points: [[-80.6, 107.3], [-94.5, 109.7]], backs: [0] },
  { id: 'north-bridge-l4', depth: 13, points: [[-114.2, 113.1], [-134.9, 116.6], [-155.6, 120.2], [-169.4, 122.5]], backs: [0, 14, 0] },
  { id: 'north-bridge-r1', depth: 13, points: [[-224.6, 102.2], [-203.9, 98.6], [-197, 97.4]], backs: [0, 0] },
  { id: 'north-bridge-r2', depth: 13, points: [[-177.3, 94], [-156.6, 90.5], [-135.9, 87], [-115.2, 83.4], [-94.5, 79.9], [-80.9, 77.4]], backs: [0, 14, 0, 14, 0] },
  { id: 'north-bridge-r4', depth: 13, points: [[182, 57.1], [201.5, 54.5], [221.8, 50.6]], backs: [0, 0] },
  { id: 'victoria-r1', depth: 13, points: [[-168.8, 166.2], [-147.8, 165.2], [-126.8, 164.2], [-112.8, 163.5]], backs: [0, 0, 0] },
  { id: 'victoria-r2', depth: 13, points: [[-94.9, 162.7], [-81, 161.9]], backs: [0] },
  { id: 'victoria-r3', depth: 13, points: [[-11.5, 156.6], [2.7, 155.7]], backs: [0] },
  { id: 'victoria-r4', depth: 13, points: [[19, 154.9], [33.3, 154.6]], backs: [4] },
  { id: 'jalan-sultan-l1', depth: 12, points: [[-201, 81.8], [-204.1, 60.9], [-206.8, 39.6], [-209, 18.5], [-210.5, -3], [-210.6, -24.9], [-209.5, -46.4], [-207.6, -67.9], [-205, -89.1]], backs: [8, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'jalan-sultan-r1', depth: 12, points: [[-179.1, -90.1], [-181.8, -70.1], [-183.8, -49.5], [-185, -29], [-185.2, -8.9], [-184.1, 11.3], [-182.1, 31.9], [-181.4, 38.8]], backs: [0, 8, 0, 0, 0, 0, 0] },
  { id: 'jalan-sultan-r2', depth: 12, points: [[-179.9, 50.5], [-177, 71], [-175.9, 77.9]], backs: [0, 0] },
  { id: 'ophir-r1', depth: 13, points: [[201.3, -151.5], [200, -130], [198.6, -115.8]], backs: [8, 0] },
  { id: 'ophir-r2', depth: 13, points: [[190.4, -38.3], [188.5, -17.6], [186.9, 3.3], [185.5, 24], [184.8, 37.7]], backs: [14, 0, 14, 0] },
  { id: 'pisang-l1', depth: 12, points: [[1.6, 140.6], [2.7, 121], [2.3, 114.5]], backs: [0, 0] },
  { id: 'pisang-r1', depth: 12, points: [[22.5, 110.7], [22.8, 133.4]], backs: [4] },
  { id: 'klapa-l1', depth: 12, points: [[-115.2, 147.8], [-116.1, 132]], backs: [0] },
  { id: 'klapa-r1', depth: 12, points: [[-95.1, 124.7], [-95.1, 143.4]], backs: [0] },
  { id: 'bali-r1', depth: 11, lane: true, points: [[146.9, 58], [145.7, 31], [146.9, 4]], backs: [0, 0] },
];
const round = (v: number) => Math.round(v * 10) / 10;
const rowBlocks = (row: Row): PlanBlock[] => row.points.slice(1).flatMap((b, i) => {
  const a = row.points[i], length = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / length, nz = (b[0] - a[0]) / length;
  const quad = (near: number, far: number): PlanPoint[] => [[round(a[0] - nx * near), round(a[1] - nz * near)], [round(b[0] - nx * near), round(b[1] - nz * near)], [round(b[0] - nx * far), round(b[1] - nz * far)], [round(a[0] - nx * far), round(a[1] - nz * far)]];
  const back = row.backs[i] ?? 0;
  return [{ id: `${row.id}-${i + 1}`, smooth: false, height: row.lane ? 9 : 10.5, outline: quad(0, row.depth) }, ...(back ? [{ id: `${row.id}-${i + 1}-back`, smooth: false, height: 8, outline: quad(row.depth, row.depth + back) }] : [])];
});

export const KAMPONG_GLAM_QUARTER_PLAN: LevelPlan = {
  id: 'quarter', district: 'kampong-glam', drawn: '2026-12-16',
  title: 'The mosque at the head of Bussorah Street, with its lanes round it',
  summary: 'Today Kampong Glam is a grid of straight roads inside a ring road. The mosque and the palm mall are right, but Haji Lane is on the wrong side of them, a mall stands where the lanes belong, and the north is terraces alone on paving. This keeps the mosque and Bussorah Street exactly where they are and draws the quarter round them. Arab Street, Haji Lane and Bali Lane run side by side on the right, with a field on Ophir Road where the bazaar is held. Kandahar Street and Sultan Gate are on the left, and the Istana moves a little way to stand in walled grounds at the end of Sultan Gate. Beach Road crosses the top and North Bridge Road passes behind the mosque, on a slant. The mall moves down to Victoria Street beside Bugis Junction. A small mosque closes each west corner. On the ground plan the rows are the brown blocks and their plain rear halves the pale ones; what it cannot show is the carpets, murals, tables and signs.',
  threads: { sketch: 'kampong-glam-quarter-1-sketch', ground: 'kampong-glam-quarter-2-ground' },
  sketch: {
    places: [
      { id: 'mosque', name: 'Sultan Mosque', at: [10, 20], radius: 22, role: 'objective', note: 'Stays exactly where it is, facing up Bussorah Street. Its court gets a wall with gates on Muscat Street, Arab Street, Kandahar Street and North Bridge Road, so it is walked through and round.' },
      { id: 'bussorah-mall', name: 'Bussorah Street', at: [10, -76], radius: 16, role: 'objective', note: 'Stays: the palm mall with its cream shop rows, and the dome at the end of it. It carries on north to Beach Road as a narrower street.' },
      { id: 'muscat-arches', name: 'Muscat Street', at: [44, -28], radius: 9, role: 'landmark', note: 'New. The walk across the front of the mosque, from Arab Street to Kandahar Street, under two arches.' },
      { id: 'arab-shops', name: 'Arab Street', at: [76, -70], radius: 13, role: 'objective', note: 'Moves to run past the side of the mosque from Beach Road to Victoria Street: textile and carpet shops under five-foot ways.' },
      { id: 'haji-shops', name: 'Haji Lane', at: [119, -64], radius: 11, role: 'objective', note: 'Moves from the west side to its real side, behind Arab Street. Narrow, painted, bent twice so it is never seen from end to end, with two passages across to Arab Street.' },
      { id: 'bali-cafes', name: 'Bali Lane', at: [149, 26], radius: 10, role: 'quarter', note: 'New. A short lane of cafes with one row of houses and a lawn on its other side, as the real one has.' },
      { id: 'field', name: 'Ophir field bazaar', at: [156, -96], radius: 20, role: 'spawn', note: 'New. The open field on Ophir Road, kept as grass under rain trees, with the bazaar on it: rows of food stalls under tents. One team starts here.' },
      { id: 'kandahar-fronts', name: 'Kandahar Street', at: [-57, -62], radius: 13, role: 'objective', note: 'New. The restaurant street on the other side of the mall, from Beach Road past the mosque to North Bridge Road.' },
      { id: 'istana', name: 'Istana Kampong Gelam', at: [-126, 0], radius: 26, role: 'spawn', note: 'The Malay Heritage Centre moves a short way west so that Kandahar Street can pass, and stands in walled grounds with a gate on each side. The other team starts here.' },
      { id: 'gate-street', name: 'Sultan Gate', at: [-118, -84], radius: 13, role: 'landmark', note: 'New. The short street that ends at the Istana’s gate, with the yellow mansion beside it.' },
      { id: 'hajjah', name: 'Hajjah Fatimah Mosque', at: [-214, -118], radius: 14, role: 'landmark', note: 'New. A small mosque with a leaning tower in the north-west corner, off Jalan Sultan.' },
      { id: 'malabar', name: 'Malabar Mosque', at: [-212, 148], radius: 14, role: 'landmark', note: 'New. The blue-tiled mosque where Jalan Sultan meets Victoria Street.' },
      { id: 'sultan-rows', name: 'Jalan Sultan', at: [-196, 10], radius: 16, role: 'quarter', note: 'The west road, with a row of shophouses down each side.' },
      { id: 'beach-rows', name: 'Beach Road', at: [-50, -160], radius: 18, role: 'quarter', note: 'The north road. Rows face it, back to back with the rows on Baghdad Street.' },
      { id: 'kubor', name: 'Jalan Kubor green', at: [-46, 128], radius: 20, role: 'landmark', note: 'A green under old trees between North Bridge Road and Victoria Street, with Jalan Klapa and Jalan Pisang either side.' },
      { id: 'pisang-rows', name: 'Jalan Pisang', at: [20, 124], radius: 14, role: 'quarter', note: 'Rows of shophouses between the two big roads.' },
      { id: 'golden', name: 'Golden Landmark', at: [120, 116], radius: 24, role: 'objective', note: 'The mall with its two floors of shops moves here from the east side, where the lanes are now, and its station entrance opens on Victoria Street.' },
      { id: 'bugis', name: 'Bugis Junction', at: [205, 117], radius: 18, role: 'landmark', note: 'New. Two blocks of shops with a street between them under a glass roof.' },
      { id: 'parkview', name: 'Parkview Square', at: [212, -76], radius: 16, role: 'landmark', note: 'New. A brown stone tower on a plaza across Ophir Road, tall enough to steer by from the field.' },
    ],
    links: [
      { from: 'bussorah-mall', to: 'mosque', kind: 'main' },
      { from: 'bussorah-mall', to: 'beach-rows', kind: 'main', via: [[11, -150]] },
      { from: 'mosque', to: 'muscat-arches', kind: 'main' },
      { from: 'muscat-arches', to: 'arab-shops', kind: 'main', via: [[72, -34]] },
      { from: 'arab-shops', to: 'haji-shops', kind: 'main', via: [[98, -99]] },
      { from: 'haji-shops', to: 'field', kind: 'main', via: [[132, -100]] },
      { from: 'haji-shops', to: 'bali-cafes', kind: 'side', via: [[130, -20]] },
      { from: 'bali-cafes', to: 'golden', kind: 'side', via: [[150, 72]] },
      { from: 'arab-shops', to: 'golden', kind: 'main', via: [[72, 60]] },
      { from: 'field', to: 'parkview', kind: 'side' },
      { from: 'golden', to: 'bugis', kind: 'side' },
      { from: 'mosque', to: 'kandahar-fronts', kind: 'main', via: [[-50, -28]] },
      { from: 'kandahar-fronts', to: 'gate-street', kind: 'main', via: [[-90, -121]] },
      { from: 'gate-street', to: 'istana', kind: 'main' },
      { from: 'kandahar-fronts', to: 'istana', kind: 'side', via: [[-80, 0]] },
      { from: 'istana', to: 'sultan-rows', kind: 'side' },
      { from: 'sultan-rows', to: 'hajjah', kind: 'side', via: [[-194, -90]] },
      { from: 'gate-street', to: 'beach-rows', kind: 'side', via: [[-124, -150]] },
      { from: 'sultan-rows', to: 'malabar', kind: 'side', via: [[-186, 110]] },
      { from: 'istana', to: 'kubor', kind: 'side', via: [[-100, 60], [-100, 96]] },
      { from: 'mosque', to: 'kubor', kind: 'side', via: [[-52, 70]] },
      { from: 'kubor', to: 'pisang-rows', kind: 'side' },
      { from: 'pisang-rows', to: 'golden', kind: 'side', via: [[60, 124]] },
      { from: 'malabar', to: 'kubor', kind: 'side', via: [[-140, 170]] },
    ],
  },
  ground: {
    areas: [
      { id: 'beach-verge', kind: 'planting', smooth: false, outline: [[-230, -200], [230, -200], [230, -192], [100, -191], [-20, -191], [-100, -186], [-160, -176], [-230, -168]] },
      { id: 'victoria-verge', kind: 'planting', smooth: false, outline: [[-230, 200], [-230, 198], [-60, 190], [20, 184], [100, 182], [230, 174], [230, 200]] },
      { id: 'istana-grounds', kind: 'planting', name: 'Istana grounds', smooth: false, outline: box(-168, -46, -84, 46) },
      { id: 'bazaar-field', kind: 'planting', name: 'Ophir field', smooth: false, outline: [[138, -154], [179, -154], [174, -92], [168, -36], [138, -36]] },
      { id: 'bali-lawn', kind: 'planting', smooth: false, outline: [[156, -4], [166, -6], [163, 40], [163, 58], [155, 60], [153, 30]] },
      { id: 'pisang-green', kind: 'planting', name: 'Jalan Kubor green', outline: [[-70, 104], [-22, 96], [-18, 154], [-72, 162]] },
      { id: 'mosque-court', kind: 'plaza', smooth: false, outline: box(-40, -22, 60, 64) },
      { id: 'gedung-yard', kind: 'plaza', smooth: false, outline: box(-114, -74, -88, -48) },
      { id: 'hajjah-court', kind: 'plaza', name: 'Hajjah Fatimah Mosque', smooth: false, outline: box(-229, -148, -199, -90) },
      { id: 'malabar-court', kind: 'plaza', name: 'Malabar Mosque', smooth: false, outline: box(-229, 124, -195, 174) },
      { id: 'golden-floor', kind: 'plaza', name: 'Golden Landmark', smooth: false, outline: box(77.5, 82.5, 162.5, 155.5) },
      { id: 'bugis-floor', kind: 'plaza', name: 'Bugis Junction', smooth: false, outline: box(181, 82, 229, 152) },
      { id: 'parkview-plaza', kind: 'plaza', name: 'Parkview Square', smooth: false, outline: box(192, -112, 229, -36) },
    ],
    streets: [
      { id: 'beach', name: 'Beach Road', kind: 'road', width: 12, pavement: 4, path: [[-230, -152], [-160, -160], [-90, -170], [-20, -176], [40, -180], [110, -176], [170, -181], [230, -178]] },
      { id: 'north-bridge', name: 'North Bridge Road', kind: 'road', width: 12, pavement: 4, path: [[-230, 118], [-160, 106], [-90, 94], [-20, 82], [50, 78], [120, 70], [180, 72], [230, 64]] },
      { id: 'victoria', name: 'Victoria Street', kind: 'road', width: 12, pavement: 4, path: [[-230, 184], [-150, 180], [-70, 176], [10, 170], [90, 168], [160, 161], [230, 160]] },
      { id: 'ophir', name: 'Ophir Road', kind: 'road', width: 10, pavement: 3, path: [[190, -200], [188, -140], [182, -80], [176, -20], [172, 40], [172, 100], [171, 160], [172, 200]] },
      { id: 'jalan-sultan', name: 'Jalan Sultan', kind: 'road', width: 10, pavement: 3, path: [[-170, -200], [-178, -150], [-192, -90], [-198, -20], [-194, 40], [-184, 110], [-178, 160], [-176, 200]] },
      { id: 'arab', name: 'Arab Street', kind: 'road', width: 8, pavement: 3, path: [[77, -178], [75, -120], [78, -60], [73, 0], [75, 50], [70, 80], [68, 120], [66, 166]] },
      { id: 'kandahar', name: 'Kandahar Street', kind: 'road', width: 7, pavement: 2, path: [[-56, -174], [-60, -120], [-55, -70], [-58, -20], [-54, 30], [-58, 88]] },
      { id: 'baghdad', name: 'Baghdad Street', kind: 'road', width: 7, pavement: 2, path: [[73, -126], [40, -123], [10, -127], [-30, -123], [-58, -126], [-92, -120], [-122, -124], [-160, -116], [-190, -112]] },
      { id: 'sultan-gate', name: 'Sultan Gate', kind: 'road', width: 7, pavement: 2, path: [[-126, -166], [-120, -125], [-124, -88], [-121, -50]] },
      { id: 'pisang', name: 'Jalan Pisang', kind: 'road', width: 7, pavement: 2, path: [[8, 80], [13, 124], [8, 170]] },
      { id: 'klapa', name: 'Jalan Klapa', kind: 'road', width: 7, pavement: 2, path: [[-100, 96], [-106, 134], [-100, 177]] },
      { id: 'muscat', name: 'Muscat Street', kind: 'walk', width: 9, path: [[72, -30], [40, -27], [10, -28], [-25, -26], [-57, -29]] },
      { id: 'bussorah', name: 'Bussorah Street', kind: 'walk', width: 12, smooth: false, path: [[10, -124], [10, -30]] },
      { id: 'bussorah-north', kind: 'walk', width: 10, path: [[10, -128], [12, -152], [9, -178]] },
      { id: 'haji', name: 'Haji Lane', kind: 'walk', width: 5, path: [[121, -170], [118, -110], [121, -60], [116, -10], [118, 36], [114, 72]] },
      { id: 'bali', name: 'Bali Lane', kind: 'walk', width: 6, path: [[176, -14], [162, -21], [152, -10], [149, 30], [151, 72]] },
      { id: 'haji-passage', kind: 'walk', width: 4, path: [[80, -18], [98, -21], [116, -18], [136, -21], [154, -16]] },
      { id: 'field-passage', kind: 'walk', width: 4, path: [[80, -98], [98, -101], [116, -98], [140, -100]] },
    ],
    blocks: [
      { id: 'mosque-hall', name: 'Sultan Mosque', keep: true, smooth: false, height: 30, outline: box(-25, -7, 45, 47) },
      { id: 'bussorah-west', name: 'Bussorah Street', keep: true, smooth: false, height: 11, outline: box(-27, -114, -13, -42) },
      { id: 'bussorah-east', keep: true, smooth: false, height: 11, outline: box(33, -114, 47, -42) },
      { id: 'istana-house', name: 'Istana Kampong Gelam', smooth: false, height: 18, outline: box(-152, -19, -100, 15) },
      { id: 'gedung-kuning', name: 'Yellow mansion', smooth: false, height: 11, outline: box(-112, -70, -92, -54) },
      { id: 'hajjah-hall', name: 'Hajjah Fatimah Mosque', smooth: false, height: 10, outline: box(-225, -134, -205, -96) },
      { id: 'hajjah-tower', smooth: false, height: 24, outline: box(-212, -146, -204, -138) },
      { id: 'malabar-hall', name: 'Malabar Mosque', smooth: false, height: 12, outline: box(-225, 130, -201, 162) },
      { id: 'golden-landmark', name: 'Golden Landmark', smooth: false, height: 31, outline: box(89, 86, 151, 130) },
      { id: 'bugis-north', name: 'Bugis Junction', smooth: false, height: 16, outline: box(183, 84, 227, 112) },
      { id: 'bugis-south', smooth: false, height: 16, outline: box(183, 122, 227, 150) },
      { id: 'parkview-tower', name: 'Parkview Square', smooth: false, height: 70, base: 8, outline: box(198, -100, 226, -52) },
      ...ROWS.flatMap(rowBlocks),
    ],
  },
};
