/** Little India redrawn round Serangoon Road, which runs on the slant from Tekka in the south-west to Mustafa in the
 * north-east, as the real road does, with the lanes going off both sides of it. A proposal at the sketch and the
 * ground plan, drawn together (LEVEL-DESIGN principle 34). The owner said on 2026-12-16 that the build may follow
 * without a verdict, so this file stays the proposal and the built ground is a copy in src/game/little-india-layout.ts;
 * docs/LITTLE-INDIA.md lists where the build departs from this drawing. Drawn from general knowledge of the area, with
 * no reference image captured.
 *
 * The district as it stood had its places on the wrong sides: the heritage centre and Campbell Lane stood west of the
 * middle beside the villa, and the arcade far to the east. Here Tekka, Buffalo Road, Kerbau Road with the villa, the
 * temple and Race Course Road are west of Serangoon Road; the arcade, Campbell Lane, the heritage centre, Dunlop
 * Street, Kampong Kapor and Mustafa are east of it. Tekka stays exactly where it stands. */
import type { LevelPlan, PlanBlock, PlanPoint } from '../game/level-plan';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** A row of shophouses by the line of its front wall. The front faces the right of travel on the map (north up);
 * the houses stand `depth` behind the line, and each stretch may have a plain rear block of `backs` metres. */
interface Row { id: string; depth: number; points: readonly PlanPoint[]; backs: readonly number[] }
const ROWS: readonly Row[] = [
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
  { id: 'race-course-r2', depth: 13, points: [[-116.6, -166.5], [-123.3, -145], [-131.9, -124], [-143.2, -104.1], [-154.3, -85.5]], backs: [4, 10, 0, 0] },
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
const round = (v: number) => Math.round(v * 10) / 10;
const rowBlocks = (row: Row): PlanBlock[] => row.points.slice(1).flatMap((b, i) => {
  const a = row.points[i], length = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / length, nz = (b[0] - a[0]) / length;
  const quad = (near: number, far: number): PlanPoint[] => [[round(a[0] - nx * near), round(a[1] - nz * near)], [round(b[0] - nx * near), round(b[1] - nz * near)], [round(b[0] - nx * far), round(b[1] - nz * far)], [round(a[0] - nx * far), round(a[1] - nz * far)]];
  const back = row.backs[i] ?? 0;
  return [{ id: `${row.id}-${i + 1}`, smooth: false, height: 10.5, outline: quad(0, row.depth) }, ...(back ? [{ id: `${row.id}-${i + 1}-back`, smooth: false, height: 8, outline: quad(row.depth, row.depth + back) }] : [])];
});

export const LITTLE_INDIA_SERANGOON_PLAN: LevelPlan = {
  id: 'serangoon', district: 'little-india', drawn: '2026-12-16',
  title: 'Serangoon Road on the slant, with lanes off both sides',
  summary: 'Today Little India is a grid of straight roads inside a ring road, with one building in the middle of each lawn and the places on the wrong sides of each other. This draws Serangoon Road bending from Tekka in the south-west to Mustafa in the north-east. Buffalo Road, Kerbau Road with the painted villa, the temple and Race Course Road are on its west side; the arcade, Campbell Lane, the heritage centre, Dunlop Street with a mosque, Kampong Kapor and Mustafa are on its east. Rows of shophouses with five-foot ways line every street and back lanes run behind them. Tekka stays where it is. On the ground plan the rows are the brown blocks and their plain rear halves the pale ones; what it cannot show is the stalls, garlands and signs.',
  threads: { sketch: 'little-india-serangoon-1-sketch', ground: 'little-india-serangoon-2-ground' },
  sketch: {
    places: [
      { id: 'tekka', name: 'Tekka Centre', at: [-170, 96], radius: 20, role: 'spawn', note: 'Stays where it is: the market hall with its aisle and the gallery upstairs. One team starts here. A forecourt of garland stalls opens it onto Serangoon Road.' },
      { id: 'mustafa', name: 'Mustafa', at: [110, -166], radius: 22, role: 'spawn', note: 'New. The big store on Syed Alwi Road, in two blocks with a covered passage between them. The other team starts in front of it.' },
      { id: 'arcade', name: 'Little India Arcade', at: [-53, 94], radius: 16, role: 'objective', note: 'Moves across the road to stand opposite Tekka, where the real one is: two rows of shops with a roofed passage between them and a way in on all four sides.' },
      { id: 'campbell-stalls', name: 'Campbell Lane', at: [-44, 55], radius: 10, role: 'objective', note: 'Moves east of Serangoon Road. A walking street of flower and garland stalls from the road to the heritage centre.' },
      { id: 'temple', name: 'Sri Veeramakaliamman Temple', at: [-64, -124], radius: 18, role: 'objective', note: 'Stays in the north-west but turns to face Serangoon Road. A walled court you can walk into, with the gate tower on the road and doors on two other sides.' },
      { id: 'mosque', name: 'Dunlop Street mosque', at: [82, -12], radius: 15, role: 'objective', note: 'New. A mosque in a walled court on Dunlop Street, as Abdul Gafoor stands there, with a gate on the street and one on the back lane.' },
      { id: 'villa', name: 'Kerbau Road villa', at: [-150, -26], radius: 12, role: 'landmark', note: 'The painted villa moves north of Buffalo Road onto Kerbau Road, a walking street, where the real one is.' },
      { id: 'heritage', name: 'Indian Heritage Centre', at: [38, 54], radius: 13, role: 'landmark', note: 'Moves to the end of Campbell Lane, east of Serangoon Road. It closes the view down the lane.' },
      { id: 'church', name: 'Kampong Kapor church', at: [131, 33], radius: 10, role: 'landmark', note: 'New. A church with a tower at the top of the green.' },
      { id: 'green', name: 'Kampong Kapor green', at: [136, 86], radius: 20, role: 'landmark', note: 'The east green stays a green and keeps the practice range, a little west of where it is.' },
      { id: 'farrer', name: 'Farrer Park field', at: [-214, -126], radius: 26, role: 'landmark', note: 'New. The old race course field: a football pitch, a pavilion and rain trees. Today this corner is a ring road and a row of shops.' },
      { id: 'race-course-rows', name: 'Race Course Road', at: [-176, -66], radius: 16, role: 'quarter', note: 'A second street behind Serangoon Road, with restaurant rows on its east side looking over the field.' },
      { id: 'buffalo-rows', name: 'Buffalo Road', at: [-160, 38], radius: 11, role: 'quarter', note: 'The street along Tekka’s north side, with vegetable and provision shops.' },
      { id: 'kapor', name: 'Kampong Kapor rows', at: [10, -18], radius: 22, role: 'quarter', note: 'Rows back to back between Dunlop Street and Dickson Road, with a back lane through the middle of each block.' },
      { id: 'rowell-lanes', name: 'Rowell Road back lanes', at: [136, -76], radius: 22, role: 'quarter', note: 'Rows and back lanes between Dickson Road and Syed Alwi Road.' },
      { id: 'jalan-besar-rows', name: 'Jalan Besar', at: [212, 60], radius: 18, role: 'quarter', note: 'A straight-ish road of shophouses down the east side.' },
      { id: 'sungei-rows', name: 'Sungei Road', at: [60, 166], radius: 18, role: 'quarter', note: 'The south road, with a planted verge along the old canal.' },
    ],
    links: [
      { from: 'tekka', to: 'arcade', kind: 'main', via: [[-110, 96]] },
      { from: 'arcade', to: 'campbell-stalls', kind: 'main' },
      { from: 'campbell-stalls', to: 'heritage', kind: 'main' },
      { from: 'tekka', to: 'buffalo-rows', kind: 'main', via: [[-150, 50]] },
      { from: 'buffalo-rows', to: 'villa', kind: 'side', via: [[-176, 6]] },
      { from: 'villa', to: 'race-course-rows', kind: 'side' },
      { from: 'race-course-rows', to: 'farrer', kind: 'side' },
      { from: 'race-course-rows', to: 'temple', kind: 'main', via: [[-120, -100]] },
      { from: 'campbell-stalls', to: 'kapor', kind: 'main', via: [[-30, 20]] },
      { from: 'kapor', to: 'temple', kind: 'main', via: [[-30, -70]] },
      { from: 'temple', to: 'mustafa', kind: 'main', via: [[10, -136]] },
      { from: 'kapor', to: 'mosque', kind: 'main', via: [[40, 2]] },
      { from: 'mosque', to: 'rowell-lanes', kind: 'side', via: [[100, -40]] },
      { from: 'rowell-lanes', to: 'mustafa', kind: 'main', via: [[110, -118]] },
      { from: 'mosque', to: 'church', kind: 'side' },
      { from: 'church', to: 'green', kind: 'side' },
      { from: 'heritage', to: 'green', kind: 'side', via: [[80, 70]] },
      { from: 'green', to: 'jalan-besar-rows', kind: 'side' },
      { from: 'jalan-besar-rows', to: 'rowell-lanes', kind: 'side', via: [[206, -40]] },
      { from: 'arcade', to: 'sungei-rows', kind: 'side', via: [[-12, 140]] },
      { from: 'sungei-rows', to: 'jalan-besar-rows', kind: 'side', via: [[160, 168]] },
      { from: 'tekka', to: 'sungei-rows', kind: 'side', via: [[-120, 168]] },
    ],
  },
  ground: {
    areas: [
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
    ],
    streets: [
      { id: 'serangoon', name: 'Serangoon Road', kind: 'road', width: 12, pavement: 4, path: [[-110, 205], [-114, 150], [-108, 96], [-92, 40], [-68, -14], [-40, -66], [-6, -116], [20, -160], [34, -205]] },
      { id: 'race-course', name: 'Race Course Road', kind: 'road', width: 8, pavement: 3, path: [[-224, 205], [-228, 150], [-224, 92], [-212, 34], [-194, -26], [-168, -84], [-138, -138], [-118, -205]] },
      { id: 'sungei', name: 'Sungei Road', kind: 'road', width: 10, pavement: 3, path: [[-245, 178], [-170, 172], [-110, 180], [-50, 174], [30, 182], [110, 174], [190, 180], [245, 174]] },
      { id: 'jalan-besar', name: 'Jalan Besar', kind: 'road', width: 10, pavement: 3, path: [[172, 205], [178, 174], [186, 110], [192, 16], [204, -36], [214, -90], [222, -119], [232, -205]] },
      { id: 'syed-alwi', name: 'Syed Alwi Road', kind: 'road', width: 9, pavement: 3, path: [[-3, -120], [50, -114], [100, -124], [160, -116], [245, -122]] },
      { id: 'clive', name: 'Clive Street', kind: 'road', width: 8, pavement: 2, path: [[-14, 174], [-12, 126], [-6, 90], [6, 54], [24, 6], [48, -42], [78, -84], [100, -124]] },
      { id: 'buffalo', name: 'Buffalo Road', kind: 'road', width: 8, pavement: 2, path: [[-95, 44], [-140, 42], [-180, 46], [-214, 40]] },
      { id: 'belilios', name: 'Belilios Road', kind: 'road', width: 7, pavement: 2, path: [[-42, -62], [-90, -76], [-136, -70], [-174, -78]] },
      { id: 'hastings', name: 'Hastings Road', kind: 'road', width: 7, pavement: 2, path: [[-112, 130], [-62, 134], [-12, 126]] },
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
    ],
    blocks: [
      { id: 'tekka-hall', name: 'Tekka Centre', keep: true, smooth: false, height: 12, outline: box(-208, 58, -132, 134) },
      { id: 'villa-house', name: 'Villa', smooth: false, height: 11, outline: box(-168, -42, -132, -18) },
      { id: 'temple-hall', name: 'Temple', smooth: false, height: 9, outline: box(-88, -138, -58, -110) },
      { id: 'temple-gate', smooth: false, height: 27, outline: box(-41, -130, -31, -118) },
      { id: 'arcade-north', name: 'Arcade', smooth: false, height: 10.5, outline: box(-86, 66, -20, 84) },
      { id: 'arcade-south', smooth: false, height: 10.5, outline: box(-86, 104, -20, 122) },
      { id: 'heritage-centre', name: 'Heritage Centre', smooth: false, height: 20, outline: box(18, 36, 60, 74) },
      { id: 'mosque-hall', name: 'Mosque', smooth: false, height: 9, outline: box(66, -24, 100, -4) },
      { id: 'church-hall', name: 'Church', smooth: false, height: 11, outline: box(114, 24, 148, 42) },
      { id: 'mustafa-west', name: 'Mustafa', smooth: false, height: 22, outline: box(46, -200, 106, -136) },
      { id: 'mustafa-east', smooth: false, height: 26, outline: box(114, -200, 176, -136) },
      { id: 'field-pavilion', name: 'Pavilion', smooth: false, height: 5, outline: box(-232, -112, -214, -100) },
      ...ROWS.flatMap(rowBlocks),
    ],
  },
};
