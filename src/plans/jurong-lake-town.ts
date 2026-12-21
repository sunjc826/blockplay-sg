/** Jurong Lake redrawn as the lake and the town beside it: the lake running north to south with the Chinese Garden
 * and the Japanese Garden on two islands in it, a promenade all the way round, Lakeside Garden on the west shore and
 * the Science Centre on the east; the East-West Line on its viaduct along the north, from Lakeside station to Jurong
 * East; Westgate and Jem either side of the station's plaza with JCube across the line, the bus interchange, Jurong
 * Town Hall and IMM south of them; and blocks of flats along Boon Lay Way, Yuan Ching Road and Jurong East Street 21.
 * A proposal at the sketch and the ground plan, drawn together (LEVEL-DESIGN principle 34). The owner approved the
 * build in advance on 2026-12-16 ("they are sufficient for an end to end improvement without my intervention") and
 * asked on 2026-12-21 to go on with the next maps, so this file stays the proposal and the built ground is a copy in
 * src/game/jurong-lake-layout.ts; docs/JURONG-LAKE.md lists where the build departs from this drawing. Drawn from
 * general knowledge of the place, with no reference image captured.
 *
 * The district as it stood was two straight roads crossing two inside a ring road. The lake was a square of water
 * with a square island joined to the shore by a straight causeway, the Japanese Garden a pond in a corner on the
 * mainland, the Science Centre across the town from the lake, and the MRT ran along the south side, so the town
 * was upside down. This turns it the right way up: the line and both stations are along the north, the malls stand
 * round Jurong East station, and both gardens are islands in a lake you can walk all the way round. The pagoda, the
 * malls' galleries, the Lone Tree and the two reviewed features are redrawn where the real place has them. Both
 * checkpoints keep their places. */
import type { LevelPlan, PlanBlock, PlanPoint } from '../game/level-plan';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** A slab block by its middle, length, depth, and a turn in degrees, so blocks need not sit square. */
const slab = (x: number, z: number, length: number, depth: number, turn = 0): PlanPoint[] => {
  const c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180);
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => { const dx = a * length / 2, dz = b * depth / 2; return [Math.round((x + dx * c - dz * s) * 10) / 10, Math.round((z + dx * s + dz * c) * 10) / 10] as const; });
};
const ring = (x: number, z: number, radius: number, sides = 24): PlanPoint[] => Array.from({ length: sides }, (_, i) => [Math.round((x + Math.cos(i / sides * Math.PI * 2) * radius) * 10) / 10, Math.round((z + Math.sin(i / sides * Math.PI * 2) * radius) * 10) / 10] as const);

/** The flats: id, middle, length, depth, turn, height over the void deck. */
const SLABS: readonly (readonly [string, number, number, number, number, number, number])[] = [
  ['ls-front', -232, -186, 44, 13, 3, 36],
  ['ls-back', -166, -212, 50, 13, -3, 42],
  ['ls-east', -134, -186, 38, 13, 5, 33],
  ['ls-mid', -214, -213, 28, 13, 2, 39],
  ['bl-west', -76, -186, 48, 13, 4, 39],
  ['bl-back', -4, -211, 44, 13, -3, 45],
  ['bl-east', 14, -184, 32, 13, -5, 36],
  ['yh-jth', 78, -192, 40, 13, 90, 42],
  ['yh-front', 204, -184, 46, 13, -4, 36],
  ['yh-back', 214, -211, 44, 13, 3, 45],
  ['yh-east', 253, -190, 34, 13, 88, 39],
  ['tj-north', -255, -86, 46, 13, 90, 36],
  ['tj-mid', -256, 14, 42, 13, 88, 42],
  ['tj-south', -254, 124, 46, 13, 92, 33],
  ['tj-far', -255, 196, 34, 13, 90, 39],
  ['je-imm', 254, 72, 40, 13, 90, 39],
  ['se-front', 100, 160, 48, 13, 3, 42],
  ['se-back', 96, 206, 44, 13, -3, 36],
  ['se-mid', 152, 184, 36, 13, 90, 45],
  ['se-east', 200, 158, 50, 13, -4, 39],
  ['se-far', 206, 206, 46, 13, 4, 42],
  ['se-edge', 252, 184, 36, 13, 92, 36],
];
/** The lake from the top of its bank. The two gardens are islands: the outline runs in round each of them along a slit,
 * so that they are left out of the water. */
const LAKE: PlanPoint[] = [[-150, -98], [-144.3, -100.1], [-137.4, -102.1], [-130, -103.8], [-122.3, -105.1], [-115, -106], [-108, -106.4], [-100.9, -106.3], [-93.8, -105.9], [-95.2, -83.8], [-100, -84], [-104.7, -83.4], [-109.4, -82], [-114, -79.9], [-118.3, -77.2], [-122, -74], [-125.2, -70.2], [-127.9, -65.8], [-130.3, -60.8], [-132.3, -55.5], [-134, -50], [-135.5, -44.1], [-136.7, -37.8], [-137.5, -31.2], [-138, -24.5], [-138, -18], [-137.6, -11.4], [-136.8, -4.7], [-135.6, 1.9], [-134, 8.2], [-132, 14], [-129.5, 19.3], [-126.6, 24.4], [-123.3, 29], [-119.7, 32.9], [-116, 36], [-112, 38.2], [-107.5, 39.6], [-102.9, 40.3], [-98.4, 40.4], [-100, 62], [-105.2, 62.5], [-110.8, 63.6], [-116.4, 65.3], [-121.6, 67.4], [-126, 70], [-129.5, 73.2], [-132.5, 76.9], [-134.9, 81.1], [-136.7, 85.6], [-138, 90], [-138.7, 94.6], [-138.7, 99.5], [-138.2, 104.5], [-137.3, 109.4], [-136, 114], [-134.4, 118.5], [-132.4, 123], [-130, 127.2], [-127.2, 131], [-124, 134], [-120.2, 136.3], [-115.9, 138.1], [-111.3, 139.3], [-106.6, 139.9], [-102, 140], [-97.4, 139.5], [-92.7, 138.4], [-88.1, 136.7], [-83.8, 134.6], [-80, 132], [-76.8, 128.8], [-74, 125.1], [-71.6, 120.9], [-69.6, 116.4], [-68, 112], [-66.7, 107.4], [-65.8, 102.5], [-65.3, 97.5], [-65.3, 92.6], [-66, 88], [-67.3, 83.5], [-69.3, 79], [-71.8, 74.8], [-74.7, 71], [-78, 68], [-81.7, 65.7], [-85.9, 63.9], [-90.4, 62.7], [-95.2, 62.1], [-100, 62], [-98.4, 40.4], [-94, 40], [-89.7, 39.1], [-85.4, 37.7], [-81.2, 35.7], [-77.3, 33.1], [-74, 30], [-71.3, 26.2], [-69.1, 21.7], [-67.2, 16.7], [-65.6, 11.4], [-64, 6], [-62.4, 0.4], [-60.8, -5.6], [-59.5, -11.7], [-58.5, -17.9], [-58, -24], [-58, -30.1], [-58.4, -36.4], [-59.2, -42.6], [-60.4, -48.5], [-62, -54], [-64, -59.1], [-66.4, -64], [-69.2, -68.6], [-72.4, -72.6], [-76, -76], [-80.2, -78.8], [-85, -81.1], [-90.1, -82.8], [-95.2, -83.8], [-93.8, -105.9], [-86.8, -105.1], [-80, -104], [-73.2, -102.6], [-66.4, -101], [-59.8, -99], [-53.6, -96.6], [-48, -94], [-43.1, -91], [-38.7, -87.8], [-34.7, -84.2], [-31.2, -80.2], [-28, -76], [-25.1, -71.3], [-22.6, -66.3], [-20.5, -60.9], [-18.9, -55.5], [-18, -50], [-18.1, -44.6], [-19.1, -39], [-20.5, -33.4], [-21.7, -27.8], [-22, -22], [-21.1, -16.2], [-19.4, -10.2], [-17.5, -4.2], [-15.8, 1.8], [-15, 8], [-15.2, 14.3], [-16.2, 20.7], [-17.5, 27.1], [-18.9, 33.6], [-20, 40], [-21, 46.4], [-22.1, 52.8], [-23.1, 59.2], [-23.8, 65.6], [-24, 72], [-23.4, 78.4], [-22.2, 84.9], [-20.7, 91.3], [-19.5, 97.7], [-19, 104], [-19.2, 110.2], [-19.8, 116.4], [-20.9, 122.5], [-22.3, 128.4], [-24, 134], [-26.1, 139.3], [-28.5, 144.5], [-31.2, 149.4], [-34.4, 153.9], [-38, 158], [-42, 161.6], [-46.4, 164.8], [-51.2, 167.5], [-56.4, 169.9], [-62, 172], [-68.2, 173.8], [-74.9, 175.2], [-81.9, 176.3], [-89, 176.9], [-96, 177], [-102.9, 176.5], [-109.9, 175.6], [-116.8, 174.2], [-123.6, 172.3], [-130, 170], [-136.2, 167.3], [-142.4, 164.1], [-148.2, 160.4], [-153.5, 156.4], [-158, 152], [-161.9, 147], [-165.2, 141.4], [-167.9, 135.5], [-169.9, 129.6], [-171, 124], [-170.7, 118.5], [-169.2, 113.1], [-167.1, 107.7], [-165.4, 102.7], [-165, 98], [-166.1, 94], [-168.1, 90.7], [-170.7, 87.5], [-173.5, 84.1], [-176, 80], [-178.6, 75.1], [-181.4, 69.6], [-184.2, 63.8], [-186.5, 57.9], [-188, 52], [-188.7, 46.1], [-188.9, 40], [-188.5, 33.8], [-187.5, 27.8], [-186, 22], [-183.3, 16.5], [-179.5, 11.3], [-175.4, 6.2], [-172, 1.1], [-170, -4], [-170.1, -9.1], [-171.7, -14.2], [-174, -19.3], [-176, -24.5], [-177, -30], [-176.8, -35.8], [-176, -42], [-174.7, -48.2], [-173.3, -54.3], [-172, -60], [-170.9, -65.3], [-169.7, -70.5], [-168.5, -75.4], [-166.9, -79.9], [-165, -84], [-162.8, -87.5], [-160.5, -90.6], [-157.8, -93.3], [-154.4, -95.7]];
const CHINESE_GARDEN: PlanPoint[] = [[-100, -84], [-95.2, -83.8], [-90.1, -82.8], [-85, -81.1], [-80.2, -78.8], [-76, -76], [-72.4, -72.6], [-69.2, -68.6], [-66.4, -64], [-64, -59.1], [-62, -54], [-60.4, -48.5], [-59.2, -42.6], [-58.4, -36.4], [-58, -30.1], [-58, -24], [-58.5, -17.9], [-59.5, -11.7], [-60.8, -5.6], [-62.4, 0.4], [-64, 6], [-65.6, 11.4], [-67.2, 16.7], [-69.1, 21.7], [-71.3, 26.2], [-74, 30], [-77.3, 33.1], [-81.2, 35.7], [-85.4, 37.7], [-89.7, 39.1], [-94, 40], [-98.4, 40.4], [-102.9, 40.3], [-107.5, 39.6], [-112, 38.2], [-116, 36], [-119.7, 32.9], [-123.3, 29], [-126.6, 24.4], [-129.5, 19.3], [-132, 14], [-134, 8.2], [-135.6, 1.9], [-136.8, -4.7], [-137.6, -11.4], [-138, -18], [-138, -24.5], [-137.5, -31.2], [-136.7, -37.8], [-135.5, -44.1], [-134, -50], [-132.3, -55.5], [-130.3, -60.8], [-127.9, -65.8], [-125.2, -70.2], [-122, -74], [-118.3, -77.2], [-114, -79.9], [-109.4, -82], [-104.7, -83.4]];
const JAPANESE_GARDEN: PlanPoint[] = [[-100, 62], [-95.2, 62.1], [-90.4, 62.7], [-85.9, 63.9], [-81.7, 65.7], [-78, 68], [-74.7, 71], [-71.8, 74.8], [-69.3, 79], [-67.3, 83.5], [-66, 88], [-65.3, 92.6], [-65.3, 97.5], [-65.8, 102.5], [-66.7, 107.4], [-68, 112], [-69.6, 116.4], [-71.6, 120.9], [-74, 125.1], [-76.8, 128.8], [-80, 132], [-83.8, 134.6], [-88.1, 136.7], [-92.7, 138.4], [-97.4, 139.5], [-102, 140], [-106.6, 139.9], [-111.3, 139.3], [-115.9, 138.1], [-120.2, 136.3], [-124, 134], [-127.2, 131], [-130, 127.2], [-132.4, 123], [-134.4, 118.5], [-136, 114], [-137.3, 109.4], [-138.2, 104.5], [-138.7, 99.5], [-138.7, 94.6], [-138, 90], [-136.7, 85.6], [-134.9, 81.1], [-132.5, 76.9], [-129.5, 73.2], [-126, 70], [-121.6, 67.4], [-116.4, 65.3], [-110.8, 63.6], [-105.2, 62.5]];
const COURTS: readonly PlanPoint[] = [[110, 182], [205, 181], [-180, -190], [-30, -190]];

export const JURONG_LAKE_TOWN_PLAN: LevelPlan = {
  id: 'lake-town', district: 'jurong-lake', drawn: '2026-12-21',
  title: 'The lake with both gardens in it, and the town round the station',
  summary: 'Today Jurong Lake is a square of water with a square island on a straight causeway, the Japanese Garden is a pond in a corner, the Science Centre is across the town from the lake, and the MRT runs along the south, so the town is upside down. This turns it so that north is up. The lake runs north to south with a curved shore and a promenade all the way round. The Chinese Garden and the Japanese Garden are two islands in it, reached by the Pagoda Bridge from the north shore, the White Rainbow Bridge from the east, the Bridge of Double Beauty between them and a timber bridge to the west shore. Lakeside Garden is on the west shore with its play garden, the Lone Tree and a boardwalk across a cove; the Science Centre and the garden\'s entrance are on the east. The East-West Line runs on its viaduct along the north from Lakeside station to Jurong East, where Westgate and Jem stand either side of the station\'s plaza, with JCube across the line and the bus interchange, Jurong Town Hall and IMM to the south. Flats stand along Boon Lay Way, Yuan Ching Road and Jurong East Street 21. The grass stays (principle 28). Both checkpoints keep their places; the practice range moves to a lawn on the south-east shore. Drawn at the sketch and the ground plan, from general knowledge with no reference image captured. What the ground plan cannot show: the shops and lobbies at the foot of each block, the trees, the gardens\' pavilions, and that the lake lies half a metre below the promenade behind a line of rocks.',
  threads: { sketch: 'jurong-lake-town-1-sketch', ground: 'jurong-lake-town-2-ground' },
  sketch: {
    places: [
      { id: 'jcube-end', name: 'JCube end', at: [134, -166], radius: 7, role: 'spawn', note: 'One team starts here, north of the line.' },
      { id: 'gateway-end', name: 'Gateway Road end', at: [140, -8], radius: 7, role: 'spawn', note: 'The other team starts here, by the bus interchange.' },
      { id: 'plaza', name: 'Station plaza', at: [134, -80], radius: 9, role: 'objective', note: 'New. Between Westgate and Jem, under the link bridge.' },
      { id: 'westgate', name: 'Westgate', at: [96, -82], radius: 15, role: 'objective', note: 'Moves to the station. Two galleries of shops round an open court.' },
      { id: 'jem', name: 'Jem', at: [172, -82], radius: 15, role: 'objective', note: 'Moves to the station, with its white front on Jurong Gateway Road.' },
      { id: 'pagoda', name: 'Cloud Pagoda', at: [-100, -58], radius: 11, role: 'objective', note: 'At the north end of the Chinese Garden, on a stone terrace.' },
      { id: 'bonsai', name: 'Bonsai garden', at: [-109, 7], radius: 11, role: 'objective', note: 'New. Walled courts with moon gates.' },
      { id: 'japanese', name: 'Japanese Garden', at: [-102, 100], radius: 17, role: 'objective', note: 'Now an island: a guest house, a koi pond, a raked gravel court and stone lanterns.' },
      { id: 'entrance', name: 'Garden entrance', at: [16, -30], radius: 9, role: 'objective', note: 'New. The plaza at the foot of the White Rainbow Bridge. A player arrives here.' },
      { id: 'science', name: 'Science Centre', at: [14, 62], radius: 17, role: 'objective', note: 'Moves to the lake\'s east shore, with the Omni-Theatre\'s drum.' },
      { id: 'forest-ramble', name: 'Forest Ramble', at: [-203, -78], radius: 10, role: 'objective', note: 'New. The play garden of Lakeside Garden.' },
      { id: 'white-rainbow', name: 'White Rainbow Bridge', at: [-42, -30], radius: 7, role: 'landmark', note: 'New. The stone bridge that rises over the water to the garden\'s main arch.' },
      { id: 'double-beauty', name: 'Bridge of Double Beauty', at: [-96, 51], radius: 6, role: 'landmark', note: 'New. Between the two gardens.' },
      { id: 'pagoda-bridge', name: 'Pagoda Bridge', at: [-100, -95], radius: 6, role: 'landmark', note: 'New. From the north shore.' },
      { id: 'twin-pagodas', name: 'Twin pagodas', at: [-128, -37], radius: 5, role: 'landmark' },
      { id: 'stone-boat', name: 'Stone Boat', at: [-70, 6], radius: 5, role: 'landmark' },
      { id: 'rasau', name: 'Rasau Walk', at: [-171, 42], radius: 7, role: 'landmark', note: 'New. A boardwalk across the cove.' },
      { id: 'lone-tree', name: 'Lone Tree', at: [-208, 50], radius: 6, role: 'landmark', note: 'The iron tree, on the grassland.' },
      { id: 'lakeside-mrt', name: 'Lakeside station', at: [-182, -126], radius: 9, role: 'landmark', note: 'New.' },
      { id: 'jurong-east-mrt', name: 'Jurong East station', at: [134, -128], radius: 9, role: 'landmark', note: 'Moves to the north with the line.' },
      { id: 'jcube', name: 'JCube', at: [134, -193], radius: 14, role: 'landmark', note: 'New.' },
      { id: 'interchange', name: 'Bus interchange', at: [98, 1], radius: 12, role: 'landmark' },
      { id: 'town-hall', name: 'Jurong Town Hall', at: [103, 75], radius: 14, role: 'landmark', note: 'New.' },
      { id: 'imm', name: 'IMM', at: [198, 76], radius: 18, role: 'landmark' },
      { id: 'boathouse', name: 'Water sports centre', at: [-129, 192], radius: 10, role: 'landmark', note: 'New. A boathouse and a jetty on the south shore.' },
      { id: 'cove', name: 'Clusia Cove', at: [-206, -30], radius: 9, role: 'quarter', note: 'Sand and a shelter by the west shore.' },
      { id: 'south-lawn', name: 'South lawn', at: [9, 167], radius: 18, role: 'quarter', note: 'The practice range moves here.' },
      { id: 'lakeside-blocks', name: 'Lakeside blocks', at: [-190, -198], radius: 24, role: 'quarter' },
      { id: 'boon-lay-blocks', name: 'Boon Lay Way blocks', at: [-30, -196], radius: 24, role: 'quarter' },
      { id: 'yuhua', name: 'Yuhua blocks', at: [216, -196], radius: 24, role: 'quarter' },
      { id: 'taman-jurong', name: 'Taman Jurong blocks', at: [-246, 20], radius: 14, role: 'quarter', note: 'Along Yuan Ching Road, facing the lake.' },
      { id: 'street-21', name: 'Street 21 precinct', at: [170, 182], radius: 30, role: 'quarter' },
    ],
    links: [
      { from: 'jcube-end', to: 'plaza', kind: 'main', via: [[134, -140]] },
      { from: 'gateway-end', to: 'plaza', kind: 'main', via: [[136, -40]] },
      { from: 'plaza', to: 'westgate', kind: 'main' },
      { from: 'plaza', to: 'jem', kind: 'main' },
      { from: 'jcube-end', to: 'westgate', kind: 'main', via: [[96, -140]] },
      { from: 'jcube-end', to: 'jem', kind: 'main', via: [[172, -140]] },
      { from: 'gateway-end', to: 'westgate', kind: 'main', via: [[96, -40]] },
      { from: 'gateway-end', to: 'jem', kind: 'main', via: [[172, -40]] },
      { from: 'westgate', to: 'entrance', kind: 'side', via: [[52, -86], [34, -64]] },
      { from: 'entrance', to: 'white-rainbow', kind: 'main' },
      { from: 'white-rainbow', to: 'pagoda', kind: 'main', via: [[-84, -30], [-98, -40]] },
      { from: 'pagoda', to: 'pagoda-bridge', kind: 'side' },
      { from: 'pagoda-bridge', to: 'lakeside-mrt', kind: 'side', via: [[-100, -116], [-150, -114]] },
      { from: 'pagoda', to: 'bonsai', kind: 'main', via: [[-88, -18]] },
      { from: 'pagoda', to: 'twin-pagodas', kind: 'side' },
      { from: 'twin-pagodas', to: 'bonsai', kind: 'side', via: [[-127, -10]] },
      { from: 'white-rainbow', to: 'stone-boat', kind: 'side', via: [[-72, -30], [-76, -8]] },
      { from: 'bonsai', to: 'double-beauty', kind: 'main', via: [[-84, 22]] },
      { from: 'stone-boat', to: 'double-beauty', kind: 'side', via: [[-82, 24]] },
      { from: 'double-beauty', to: 'japanese', kind: 'main' },
      { from: 'japanese', to: 'rasau', kind: 'side', via: [[-150, 103], [-176, 98]] },
      { from: 'rasau', to: 'cove', kind: 'side', via: [[-178, -16]] },
      { from: 'japanese', to: 'lone-tree', kind: 'side', via: [[-152, 103], [-190, 98]] },
      { from: 'lone-tree', to: 'cove', kind: 'side', via: [[-206, 10]] },
      { from: 'cove', to: 'forest-ramble', kind: 'side' },
      { from: 'forest-ramble', to: 'lakeside-mrt', kind: 'side', via: [[-197, -104]] },
      { from: 'lakeside-mrt', to: 'lakeside-blocks', kind: 'side', via: [[-184, -156]] },
      { from: 'forest-ramble', to: 'taman-jurong', kind: 'side', via: [[-224, -78], [-244, -30]] },
      { from: 'lone-tree', to: 'boathouse', kind: 'side', via: [[-186, 136], [-160, 172]] },
      { from: 'boathouse', to: 'south-lawn', kind: 'side', via: [[-96, 181], [-40, 166]] },
      { from: 'south-lawn', to: 'science', kind: 'side', via: [[-18, 120]] },
      { from: 'science', to: 'entrance', kind: 'side', via: [[-16, 10]] },
      { from: 'science', to: 'interchange', kind: 'side', via: [[44, 22], [60, 14]] },
      { from: 'interchange', to: 'gateway-end', kind: 'side' },
      { from: 'interchange', to: 'town-hall', kind: 'side', via: [[102, 34]] },
      { from: 'gateway-end', to: 'imm', kind: 'side', via: [[146, 24]] },
      { from: 'town-hall', to: 'street-21', kind: 'side', via: [[131, 118], [134, 160]] },
      { from: 'imm', to: 'street-21', kind: 'side', via: [[236, 123]] },
      { from: 'south-lawn', to: 'street-21', kind: 'side', via: [[47, 148], [70, 150]] },
      { from: 'jcube', to: 'jcube-end', kind: 'side' },
      { from: 'jcube', to: 'yuhua', kind: 'side', via: [[172, -180]] },
      { from: 'jcube', to: 'boon-lay-blocks', kind: 'side', via: [[60, -164], [-10, -160]] },
      { from: 'boon-lay-blocks', to: 'pagoda-bridge', kind: 'side', via: [[-12, -150], [-60, -116]] },
    ],
  },

  ground: {
    areas: [
      // The district is grass from edge to edge and stays so (principle 28): roads, squares and blocks sit on it.
      { id: 'lawns', kind: 'planting', smooth: false, outline: box(-270, -230, 270, 230) },
      { id: 'range-lawn', kind: 'planting', name: 'South lawn', smooth: false, outline: box(-22, 126, 40, 208) },
      { id: 'chinese-garden', kind: 'planting', name: 'Chinese Garden', smooth: false, outline: CHINESE_GARDEN },
      { id: 'japanese-garden', kind: 'planting', name: 'Japanese Garden', smooth: false, outline: JAPANESE_GARDEN },
      { id: 'station-plaza', kind: 'plaza', name: 'Jurong East station', smooth: false, outline: [[122, -116], [146, -116], [146, -41], [122, -41]] },
      { id: 'westgate-floor', kind: 'plaza', name: 'Westgate', smooth: false, outline: [[68, -114], [122, -114], [122, -48], [68, -48]] },
      { id: 'jem-floor', kind: 'plaza', name: 'Jem', smooth: false, outline: [[146, -114], [200, -114], [200, -48], [146, -48]] },
      { id: 'jcube-apron', kind: 'plaza', name: 'JCube', smooth: false, outline: [[100, -218], [168, -218], [168, -168], [100, -168]] },
      { id: 'interchange-floor', kind: 'plaza', name: 'Bus interchange', smooth: false, outline: [[62, -20], [134, -20], [134, 22], [62, 22]] },
      { id: 'imm-apron', kind: 'plaza', name: 'IMM', smooth: false, outline: [[156, 36], [240, 36], [240, 114], [156, 114]] },
      { id: 'town-hall-forecourt', kind: 'plaza', name: 'Jurong Town Hall', smooth: false, outline: [[68, 44], [140, 44], [140, 106], [68, 106]] },
      { id: 'science-forecourt', kind: 'plaza', name: 'Science Centre', smooth: false, outline: [[-12, 18], [38, 18], [38, 106], [-12, 106]] },
      { id: 'entrance-plaza', kind: 'plaza', name: 'Chinese Garden entrance', smooth: false, outline: [[2, -44], [30, -44], [30, -16], [2, -16]] },
      { id: 'lakeside-forecourt', kind: 'plaza', name: 'Lakeside station', smooth: false, outline: [[-206, -122], [-158, -122], [-158, -104], [-206, -104]] },
      { id: 'pagoda-terrace', kind: 'plaza', name: 'Cloud Pagoda', smooth: false, outline: [[-116, -72], [-84, -72], [-84, -44], [-116, -44]] },
      { id: 'bonsai-court', kind: 'plaza', name: 'Bonsai garden', smooth: false, outline: [[-123, -7], [-97, -7], [-97, 19], [-123, 19]] },
      { id: 'gravel-garden', kind: 'plaza', name: 'Raked gravel garden', smooth: false, outline: [[-122, 112], [-100, 112], [-100, 128], [-122, 128]] },
      { id: 'cafe-terrace', kind: 'plaza', smooth: false, outline: [[-216, 108], [-190, 108], [-190, 128], [-216, 128]] },
      { id: 'boathouse-apron', kind: 'plaza', name: 'Water sports centre', smooth: false, outline: [[-154, 180], [-104, 180], [-104, 204], [-154, 204]] },
      ...COURTS.map(([x, z], i) => ({ id: `court-${i + 1}`, kind: 'plaza' as const, smooth: false, outline: box(x - 9, z - 7, x + 9, z + 7) })),
      { id: 'lake', kind: 'water', name: 'Jurong Lake', smooth: false, outline: LAKE },
      { id: 'koi-pond', kind: 'water', name: 'Koi pond', smooth: false, outline: [[-81.6, 104], [-82.1, 107.1], [-83.5, 109.7], [-85.6, 111.4], [-88, 112], [-90.4, 111.4], [-92.5, 109.7], [-93.9, 107.1], [-94.4, 104], [-93.9, 100.9], [-92.5, 98.3], [-90.4, 96.6], [-88, 96], [-85.6, 96.6], [-83.5, 98.3], [-82.1, 100.9]] },
    ],
    streets: [
      { id: 'boon-lay-way', name: 'Boon Lay Way', kind: 'road', width: 10, path: [[-285, -152], [-245, -150], [-200, -154], [-150, -160], [-100, -158], [-50, -150], [0, -148], [50, -152], [100, -158], [150, -160], [200, -154], [245, -150], [285, -150]] },
      { id: 'yuan-ching-road', name: 'Yuan Ching Road', kind: 'road', width: 8, path: [[-226, -153], [-228, -110], [-224, -60], [-230, -10], [-234, 40], [-228, 90], [-222, 140], [-226, 190], [-228, 245]] },
      { id: 'jurong-town-hall-road', name: 'Jurong Town Hall Road', kind: 'road', width: 10, path: [[52, -245], [50, -200], [48, -152], [52, -100], [58, -50], [54, 0], [48, 50], [52, 100], [58, 150], [54, 200], [52, 245]] },
      { id: 'jurong-gateway-road', name: 'Jurong Gateway Road', kind: 'road', width: 8, path: [[56, -30], [100, -34], [150, -32], [200, -18], [245, 12], [285, 16]] },
      { id: 'jurong-east-street-21', name: 'Jurong East Street 21', kind: 'road', width: 8, path: [[55, 128], [100, 124], [150, 128], [200, 134], [245, 130], [285, 130]] },
      { id: 'lake-promenade', kind: 'walk', width: 5, smooth: false, path: [[-151.5, -101.4], [-130.7, -107.4], [-108.1, -110.1], [-86.3, -108.8], [-65.4, -104.6], [-46.3, -97.3], [-32.1, -86.8], [-21.9, -73.1], [-15.3, -56.3], [-15.5, -38.2], [-18.3, -22.2], [-14, -5.3], [-11.5, 14.6], [-15.3, 34.3], [-18.4, 53.4], [-20.3, 71.9], [-17.1, 90.5], [-15.5, 110.4], [-18.7, 129.4], [-25.2, 146.2], [-35.4, 160.6], [-49.5, 170.8], [-67.3, 177.4], [-88.8, 180.6], [-110.5, 179.3], [-131.4, 173.4], [-150.3, 163.4], [-165, 149.1], [-173.5, 130.6], [-172.7, 111.9], [-168.7, 98.3], [-173.6, 89.8], [-181.9, 76.8], [-190, 59], [-192.6, 39.9], [-189.5, 20.7], [-178.4, 4], [-173.7, -8.5], [-179.6, -23.5], [-179.6, -42.6], [-175.6, -60.8], [-172, -76.5], [-165.9, -89.6], [-156.3, -98.9], [-151.5, -101.4]] },
      { id: 'viaduct-walk', name: 'Park connector', kind: 'walk', width: 4, path: [[-220, -116], [-160, -114], [-100, -116], [-40, -113], [10, -114], [42, -112]] },
      { id: 'garden-walk-west', name: 'Lakeside Garden walk', kind: 'walk', width: 4, path: [[-196, -106], [-200, -70], [-196, -30], [-206, 10], [-204, 60], [-190, 98], [-182, 136], [-174, 166]] },
      { id: 'rasau-landing-north', kind: 'walk', width: 4, path: [[-171, -8], [-178, -16], [-192, -22]] },
      { id: 'rasau-landing-south', kind: 'walk', width: 4, path: [[-171, 92], [-176, 98], [-187, 100]] },
      { id: 'japanese-landing', kind: 'walk', width: 4, path: [[-172, 103], [-180, 104], [-188, 104]] },
      { id: 'play-walk', kind: 'walk', width: 3, path: [[-220, -78], [-210, -80], [-200, -70]] },
      { id: 'cafe-walk', kind: 'walk', width: 3, path: [[-218, 118], [-214, 118]] },
      { id: 'north-landing', kind: 'walk', width: 5, path: [[-100, -110], [-100, -116]] },
      { id: 'chinese-main', name: 'Chinese Garden walk', kind: 'walk', width: 5, path: [[-100, -80], [-100, -72]] },
      { id: 'chinese-spine', kind: 'walk', width: 5, path: [[-100, -44], [-98, -30], [-86, -18], [-80, 0], [-82, 20], [-94, 36]] },
      { id: 'chinese-arch-walk', kind: 'walk', width: 6, path: [[-78, -30], [-98, -30]] },
      { id: 'chinese-west', kind: 'walk', width: 3, path: [[-112, -44], [-122, -36], [-126.5, -14], [-127, 10], [-118, 28], [-98, 34]] },
      { id: 'chinese-east', kind: 'walk', width: 3, path: [[-88, -44], [-72, -46], [-66, -30]] },
      { id: 'japanese-spine', kind: 'walk', width: 4, path: [[-96, 66], [-98, 80], [-104, 96], [-116, 103], [-132, 103]] },
      { id: 'japanese-loop', kind: 'walk', width: 3, path: [[-98, 80], [-78, 86], [-74, 106], [-82, 124], [-98, 132], [-116, 132], [-128, 120], [-128, 104]] },
      { id: 'entrance-walk', kind: 'walk', width: 5, path: [[43, -84], [34, -64], [28, -44]] },
      { id: 'science-walk', kind: 'walk', width: 4, path: [[-13, 28], [-8, 26]] },
      { id: 'science-road-walk', kind: 'walk', width: 4, path: [[38, 24], [44, 22]] },
      { id: 'j-walk', name: 'J-Walk', kind: 'walk', width: 5, path: [[138, -25], [142, 0], [146, 24], [158, 38]] },
      { id: 'interchange-walk', kind: 'walk', width: 4, path: [[100, 22], [102, 34], [100, 44]] },
      { id: 'town-hall-walk', kind: 'walk', width: 4, path: [[128, 106], [131, 118]] },
      { id: 'imm-walk', kind: 'walk', width: 4, path: [[234, 114], [236, 123]] },
      { id: 'jcube-walk', kind: 'walk', width: 5, path: [[134, -168], [134, -165]] },
      { id: 'south-lawn-walk', kind: 'walk', width: 4, path: [[-16, 150], [10, 146], [34, 150], [47, 148]] },
      { id: 'west-blocks-walk', kind: 'walk', width: 3, path: [[-240, -40], [-244, 30], [-241, 70]] },
      { id: 'linkway-se', kind: 'walk', width: 3, path: [[132, 140], [134, 160], [130, 176], [128, 198]] },
      { id: 'linkway-se-east', kind: 'walk', width: 3, path: [[236, 140], [234, 165], [230, 196]] },
      { id: 'linkway-nw', kind: 'walk', width: 3, path: [[-186, -166], [-198, -176], [-199, -190], [-198, -198]] },
      { id: 'linkway-n', kind: 'walk', width: 3, path: [[-12, -158], [-10, -176], [-10, -198]] },
      { id: 'linkway-ne', kind: 'walk', width: 3, path: [[172, -166], [170, -190], [178, -204]] },
      { id: 'mrt-viaduct', name: 'East-West Line viaduct', kind: 'bridge', width: 11, deck: 12.6, smooth: false, path: [[-270, -128], [270, -128]] },
      { id: 'bridge-north', name: 'Pagoda Bridge', kind: 'bridge', width: 6, deck: 0.1, smooth: false, path: [[-100, -110], [-100, -80]] },
      { id: 'bridge-white-rainbow', name: 'White Rainbow Bridge', kind: 'bridge', width: 6, deck: 3, smooth: false, path: [[-66, -30], [-10, -30]] },
      { id: 'bridge-double-beauty', name: 'Bridge of Double Beauty', kind: 'bridge', width: 6, deck: 0.1, smooth: false, path: [[-96, 36], [-96, 66]] },
      { id: 'bridge-japanese', name: 'Japanese Garden bridge', kind: 'bridge', width: 6, deck: 0.1, smooth: false, path: [[-172, 103], [-132, 103]] },
      { id: 'bridge-rasau', name: 'Rasau Walk', kind: 'bridge', width: 6, deck: 0.1, smooth: false, path: [[-171, -8], [-171, 92]] },
      { id: 'bridge-jetty', name: 'Water sports jetty', kind: 'bridge', width: 4, deck: 0.1, smooth: false, path: [[-120, 150], [-120, 178]] },
    ],
    blocks: [
      { id: 'cloud-pagoda', name: 'Cloud Pagoda', smooth: false, height: 48, outline: ring(-100, -58, 11, 8) },
      { id: 'bonsai-garden', name: 'Bonsai garden', smooth: false, height: 3, outline: box(-123, -7, -97, 19) },
      { id: 'tea-house', name: 'Tea house', smooth: false, height: 6, outline: box(-118, -24, -104, -12) },
      { id: 'guest-house', name: 'Guest house', smooth: false, height: 5, outline: box(-124, 78, -106, 90) },
      { id: 'westgate-mall', name: 'Westgate', smooth: false, height: 26, outline: box(70, -112, 122, -52) },
      { id: 'jem-mall', name: 'Jem', smooth: false, height: 30, outline: box(146, -112, 198, -52) },
      { id: 'jcube-mall', name: 'JCube', smooth: false, height: 24, outline: box(104, -216, 164, -178) },
      { id: 'lakeside-station', name: 'Lakeside station', smooth: false, height: 22, base: 13, outline: box(-206, -138, -158, -118) },
      { id: 'jurong-east-station', name: 'Jurong East station', smooth: false, height: 23, base: 13, outline: box(104, -140, 164, -116) },
      { id: 'bus-interchange', name: 'Bus interchange', smooth: false, height: 7, base: 6, outline: box(66, -16, 130, 18) },
      { id: 'imm-mall', name: 'IMM', smooth: false, height: 22, outline: box(160, 42, 236, 110) },
      { id: 'jurong-town-hall', name: 'Jurong Town Hall', smooth: false, height: 26, outline: box(74, 52, 132, 98) },
      { id: 'science-centre', name: 'Science Centre', smooth: false, height: 16, outline: box(-4, 54, 32, 102) },
      { id: 'omni-theatre', name: 'Omni-Theatre', smooth: false, height: 24, outline: ring(14, 30, 11, 16) },
      { id: 'garden-cafe', name: 'Garden café', smooth: false, height: 5, outline: box(-212, 112, -194, 124) },
      { id: 'boathouse-shed', name: 'Water sports centre', smooth: false, height: 6, outline: box(-150, 186, -108, 200) },
      ...SLABS.map(([id, x, z, length, depth, turn, height]): PlanBlock => ({ id, smooth: false, height: height + 3.4, outline: slab(x, z, length, depth, turn) })),
    ],
  },
};
