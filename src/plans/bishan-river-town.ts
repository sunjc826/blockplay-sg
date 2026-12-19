/** Bishan redrawn round its river: Bishan-Ang Mo Kio Park across the whole map with the Kallang River let out of its
 * canal into a bending stream, banks that shelve to water shallow enough to wade, three footbridges and three lines
 * of stepping stones; Ang Mo Kio's blocks, a shelter court and the Mayflower market north of Avenue 1; and the town
 * south of the park, with Junction 8 between the bus interchange and the pools, the library and the community club on
 * Bishan Place, the station and the stadium across Bishan Road, Sin Ming's blocks and Kong Meng San in the south-west.
 * A proposal at the sketch and the ground plan, drawn together (LEVEL-DESIGN principle 34). The owner approved the
 * build in advance on 2026-12-16 ("they are sufficient for an end to end improvement without my intervention"), so
 * this file stays the proposal and the built ground is a copy in src/game/bishan-layout.ts; docs/BISHAN.md lists where
 * the build departs from this drawing. Drawn from general knowledge of the town, with no reference image captured.
 *
 * The district as it stood was two straight roads crossing three inside a ring road. The river was a sine wave of
 * boxes down a lawn with one straight path beside it; north of it stood two pairs of slabs and a shade court, each
 * alone on a square of lawn, and south of it a windowless mall, a station and three more pairs of slabs. The park's
 * oval pavilion (a reviewed reference feature), the housing precinct with its galleries, the ground-level station and
 * the field with the practice range keep their places and are not changed. */
import type { LevelPlan, PlanBlock, PlanPoint } from '../game/level-plan';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** A slab block by its middle, length, depth, and a turn in degrees, so blocks need not sit square. */
const slab = (x: number, z: number, length: number, depth: number, turn = 0): PlanPoint[] => {
  const c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180);
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => { const dx = a * length / 2, dz = b * depth / 2; return [Math.round((x + dx * c - dz * s) * 10) / 10, Math.round((z + dx * s + dz * c) * 10) / 10] as const; });
};
const ring = (x: number, z: number, radius: number, sides = 24): PlanPoint[] => Array.from({ length: sides }, (_, i) => [Math.round((x + Math.cos(i / sides * Math.PI * 2) * radius) * 10) / 10, Math.round((z + Math.sin(i / sides * Math.PI * 2) * radius) * 10) / 10] as const);

/** The flats: id, middle, length, depth, turn, height over the void deck. The first of each group carries its name. */
const SLABS: readonly (readonly [string, number, number, number, number, number, number, string?])[] = [
  ['aw-north', -200, -192, 60, 13, 3, 36, 'Ang Mo Kio blocks'],
  ['aw-west', -240, -166, 40, 13, 90, 30],
  ['aw-south', -196, -148, 50, 13, -5, 42],
  ['court-north', -60, -188, 70, 13, 2, 39, 'Shelter court blocks'],
  ['court-west', -112, -150, 50, 13, 88, 33],
  ['court-east', -8, -152, 50, 13, 94, 45],
  ['mf-south', 68, -134, 56, 13, -3, 36, 'Mayflower blocks'],
  ['mf-east', 116, -172, 46, 13, 90, 42],
  ['ne-north', 200, -192, 58, 13, -3, 33, 'Ang Mo Kio Street 22 blocks'],
  ['ne-east', 242, -160, 44, 13, 88, 45],
  ['ne-south', 196, -142, 50, 13, 5, 39],
  ['sm-north', -196, 22, 58, 13, 4, 42, 'Sin Ming blocks'],
  ['sm-west', -240, 56, 44, 13, 90, 33],
  ['sm-south', -200, 88, 54, 13, -4, 36],
  ['sm-east', -160, 56, 40, 13, 94, 45],
  ['st14', 238, 60, 50, 13, 90, 39, 'Bishan Street 14 block'],
];
/** The river's water, bank to bank, from the west edge to the east. */
const RIVER: PlanPoint[] = [[-263.7, -43.7], [-254.7, -41.8], [-242.2, -39.2], [-231, -36.1], [-222.3, -31.7], [-212.9, -26], [-201.8, -21.7], [-190, -21.1], [-178.9, -22.8], [-168.5, -26.3], [-159.1, -31.9], [-151.5, -38.3], [-145.4, -42.8], [-140.3, -45.5], [-136.1, -47.1], [-132.5, -47.5], [-128, -46.6], [-122.5, -44.3], [-117, -41.1], [-111.4, -36.2], [-104.8, -29.4], [-96.6, -22.8], [-87.1, -18], [-76.7, -14.5], [-65.3, -13.5], [-54.1, -16.3], [-43.8, -21.3], [-34.7, -27.3], [-27.2, -34.5], [-21.3, -41.9], [-15.9, -48.1], [-9.9, -53.8], [-4, -58.8], [1.7, -62.4], [8.1, -64.7], [14.6, -66], [20.2, -65.7], [25.9, -63.4], [32.3, -59.2], [37.5, -54.5], [41, -49], [44.3, -41.4], [49, -33.1], [55.2, -25.8], [62.2, -19.3], [70.6, -14.2], [80.1, -11.4], [90.2, -10.5], [100.4, -11.8], [109.6, -16.2], [117.2, -22], [123.9, -27.9], [129.8, -34], [134.3, -39.5], [138, -42.5], [142.5, -43.9], [148.2, -44.4], [153.9, -43.8], [160.4, -41.3], [168.1, -37], [175.9, -32.6], [182.6, -28.9], [189.4, -25.1], [197.2, -22], [205.9, -19.4], [215.6, -17.6], [227, -17.6], [240.7, -20.4], [254.8, -24.8], [264.6, -27.9], [259.4, -44.1], [249.8, -41], [236.4, -36.9], [225, -34.4], [217.2, -34.5], [209.8, -36], [202.8, -38], [196.7, -40.5], [190.8, -43.7], [184.1, -47.4], [176.4, -51.8], [167.6, -56.7], [158.1, -60.2], [148.4, -61.4], [139.1, -60.6], [130, -57.5], [122.4, -51.7], [117.1, -45.4], [112.1, -40.1], [106.4, -35.2], [100.6, -30.6], [95.6, -28.2], [89.9, -27.5], [83.3, -28.1], [77.4, -29.8], [72.5, -32.8], [67.5, -37.6], [63, -42.9], [59.5, -49], [56, -57], [50.5, -65.5], [42.7, -72.6], [33.8, -78.5], [23.8, -82.3], [13.4, -82.9], [3.5, -81.1], [-5.7, -77.6], [-14, -72.6], [-21.3, -66.4], [-28.1, -59.9], [-34.4, -52.8], [-39.8, -45.9], [-45.3, -40.7], [-52.3, -36], [-60, -32.2], [-66.7, -30.5], [-73.1, -31.1], [-80.5, -33.7], [-87.4, -37.2], [-93.4, -41.9], [-99.7, -48.5], [-107, -54.9], [-114.9, -59.5], [-123, -62.9], [-131.5, -64.5], [-139.9, -63.7], [-147.3, -61], [-154.6, -57.2], [-162.1, -51.6], [-169, -45.7], [-175.5, -41.7], [-182.9, -39.4], [-190.9, -38], [-198.2, -38.3], [-205.3, -41.2], [-214.1, -46.5], [-225, -51.9], [-238.1, -55.7], [-251.2, -58.5], [-260.3, -60.3]];
const COURTS: readonly PlanPoint[] = [[-204, -170], [204, -167], [-200, 55], [-96, 172]];

export const BISHAN_RIVER_TOWN_PLAN: LevelPlan = {
  id: 'river-town', district: 'bishan', drawn: '2026-12-19',
  title: 'The river let out of its canal, and the town south of it',
  summary: 'Today Bishan is straight roads inside a ring road, a river drawn as a sine wave with one straight path beside it, and pairs of slabs each alone on a square of lawn. This keeps the park\'s oval pavilion, the housing precinct with its galleries, the station and the field with the practice range where they stand. The river becomes a bending stream across the whole map in a shallow valley: its banks shelve to the water, it can be waded, and it is crossed dry by three footbridges and three lines of stepping stones. Marymount Road and Bishan Road cross it on causeways. The park has a path on each bank, a lotus pond in the west, a playground lawn and a café inside the big bend, steps down to the water, and Recycle Hill in the east. Ang Mo Kio Avenue 1 bends along the park\'s north side with blocks round courts, the shelter court between three blocks and the Mayflower market beyond it. South of the park Junction 8 gets a way through it, with the bus interchange on Bishan Place to its north, the library and the community club to its west and the pools to its south. The station and the stadium are across Bishan Road. Sin Ming\'s blocks and Kong Meng San monastery take the south-west. The grass stays. What the ground plan cannot show is the banks\' slope, the void decks, the stalls and the furniture.',
  threads: { sketch: 'bishan-river-town-1-sketch', ground: 'bishan-river-town-2-ground' },
  sketch: {
    places: [
      { id: 'marymount-end', name: 'Marymount end', at: [-116, -72], radius: 11, role: 'spawn', note: 'One team starts here, on the north bank by Marymount Road.' },
      { id: 'bishan-road-end', name: 'Bishan Road end', at: [116, -76], radius: 11, role: 'spawn', note: 'The other team starts here, on the north bank by Bishan Road.' },
      { id: 'bend', name: 'The bend', at: [10, -93], radius: 11, role: 'objective', note: 'Where the river swings north and squeezes the park connector against Avenue 1.' },
      { id: 'peninsula', name: 'Peninsula', at: [18, -52], radius: 9, role: 'objective', note: 'The tongue of lawn inside the bend, with water on three sides.' },
      { id: 'playground', name: 'Playground lawn', at: [8, -20], radius: 13, role: 'objective', note: 'New. A playground of mounds and a café with a terrace, on the big lawn south of the bend.' },
      { id: 'shelter-court', name: 'Shelter court', at: [-60, -140], radius: 18, role: 'objective', note: 'Stays where it is, and gets three blocks of flats round it in place of open lawn.' },
      { id: 'junction-8', name: 'Junction 8', at: [75, 108], radius: 22, role: 'objective', note: 'Stays where it is and gets a way through it at the ground, from Bishan Place to the pools.' },
      { id: 'pavilion', name: 'Park pavilion', at: [-60, -84], radius: 9, role: 'landmark', note: 'Stays exactly as it stands.' },
      { id: 'gallery-steps', name: 'Riverside steps', at: [98, -38], radius: 8, role: 'landmark', note: 'New. Stone steps down the north bank to the water.' },
      { id: 'hill', name: 'Recycle Hill', at: [196, -84], radius: 13, role: 'landmark', note: 'New. A mound with the old canal\'s concrete slabs stood on its top.' },
      { id: 'interchange', name: 'Bus interchange', at: [76, 49], radius: 11, role: 'landmark', note: 'Moves from the south side of Junction 8 to the north, on Bishan Place.' },
      { id: 'public-library', name: 'Library', at: [9, 77], radius: 8, role: 'landmark', note: 'New. Its reading pods stick out over the lane.' },
      { id: 'club', name: 'Community club', at: [10, 121], radius: 8, role: 'landmark' },
      { id: 'bishan-station', name: 'Bishan station', at: [200, 60], radius: 12, role: 'landmark', note: 'Stays exactly as it stands, at the ground.' },
      { id: 'pagoda', name: 'Pagoda of 10,000 Buddhas', at: [-164, 148], radius: 8, role: 'landmark', note: 'New. A square hall under a golden stupa.' },
      { id: 'river-park', name: 'Bishan-Ang Mo Kio Park', at: [-62, -36], radius: 24, role: 'quarter', note: 'The river bends through it. A path follows each bank, with a footbridge and stepping stones between.' },
      { id: 'pond-gardens', name: 'Pond Gardens', at: [-200, -72], radius: 30, role: 'quarter', note: 'West of Marymount Road: a lotus pond with a deck and a loop path. The Toa Payoh checkpoint is at its west end.' },
      { id: 'river-plains', name: 'River Plains', at: [190, -40], radius: 28, role: 'quarter', note: 'East of Bishan Road: Recycle Hill, a footbridge and a dog run.' },
      { id: 'amk-west', name: 'Ang Mo Kio blocks', at: [-204, -168], radius: 24, role: 'quarter' },
      { id: 'mayflower', name: 'Mayflower market', at: [70, -168], radius: 24, role: 'quarter', note: 'New. A market and food centre under one roof, with a block of flats either side.' },
      { id: 'amk-east', name: 'Street 22 blocks', at: [204, -166], radius: 24, role: 'quarter' },
      { id: 'sin-ming', name: 'Sin Ming blocks', at: [-200, 55], radius: 26, role: 'quarter', note: 'Four blocks round a court.' },
      { id: 'kong-meng-san', name: 'Kong Meng San', at: [-198, 146], radius: 28, role: 'quarter', note: 'New. The monastery: a walled court with a gate, a great hall and the pagoda.' },
      { id: 'precinct', name: 'Bishan precinct', at: [-60, 105], radius: 28, role: 'quarter', note: 'Stays exactly as it stands: two blocks with galleries round a court.' },
      { id: 'pools', name: 'Swimming complex', at: [80, 164], radius: 17, role: 'quarter', note: 'New. Two pools on a paved deck south of Junction 8.' },
      { id: 'stadium', name: 'Bishan Stadium', at: [188, 128], radius: 26, role: 'quarter', note: 'The field keeps the practice range and gets a track, a grandstand and a sports hall.' },
    ],
    links: [
      { from: 'marymount-end', to: 'river-park', kind: 'main' },
      { from: 'river-park', to: 'bend', kind: 'main', via: [[-30, -76]] },
      { from: 'bend', to: 'bishan-road-end', kind: 'main', via: [[56, -76]] },
      { from: 'river-park', to: 'playground', kind: 'main', via: [[-31, -44]] },
      { from: 'playground', to: 'peninsula', kind: 'main' },
      { from: 'playground', to: 'bishan-road-end', kind: 'main', via: [[60, -2], [80, -22], [96, -52]] },
      { from: 'playground', to: 'junction-8', kind: 'main', via: [[26, 30], [26, 68]] },
      { from: 'shelter-court', to: 'river-park', kind: 'main', via: [[-60, -104]] },
      { from: 'junction-8', to: 'stadium', kind: 'main', via: [[140, 70], [152, 110]] },
      { from: 'pond-gardens', to: 'marymount-end', kind: 'side', via: [[-150, -78]] },
      { from: 'pond-gardens', to: 'amk-west', kind: 'side', via: [[-212, -122]] },
      { from: 'pond-gardens', to: 'sin-ming', kind: 'side', via: [[-186, -32], [-192, 4]] },
      { from: 'sin-ming', to: 'kong-meng-san', kind: 'side', via: [[-198, 106]] },
      { from: 'sin-ming', to: 'precinct', kind: 'side', via: [[-134, 40]] },
      { from: 'precinct', to: 'junction-8', kind: 'side', via: [[-4, 66]] },
      { from: 'precinct', to: 'kong-meng-san', kind: 'side', via: [[-130, 160]] },
      { from: 'junction-8', to: 'pools', kind: 'side' },
      { from: 'pools', to: 'stadium', kind: 'side', via: [[142, 176]] },
      { from: 'bishan-road-end', to: 'river-plains', kind: 'side', via: [[136, -80]] },
      { from: 'river-plains', to: 'amk-east', kind: 'side', via: [[176, -118]] },
      { from: 'river-plains', to: 'stadium', kind: 'side', via: [[212, -6], [178, 24]] },
      { from: 'mayflower', to: 'bend', kind: 'side', via: [[62, -114]] },
      { from: 'mayflower', to: 'shelter-court', kind: 'side', via: [[16, -150]] },
      { from: 'mayflower', to: 'amk-east', kind: 'side', via: [[138, -162]] },
      { from: 'shelter-court', to: 'amk-west', kind: 'side', via: [[-140, -152]] },
    ],
  },

  ground: {
    areas: [
      // The town is grass from edge to edge and stays so (principle 28): roads, squares and blocks sit on it.
      { id: 'lawns', kind: 'planting', smooth: false, outline: box(-255, -210, 255, 210) },
      { id: 'park-lawn', kind: 'planting', name: 'Bishan-Ang Mo Kio Park', smooth: false, outline: [[-255, -124], [-246, -122.6], [-225, -120], [-205.5, -115.2], [-185, -110], [-162.8, -105.6], [-140, -102], [-117.5, -99.9], [-95, -99], [-72.5, -99.5], [-50, -101], [-27.5, -103.7], [-5, -106], [17.5, -105.7], [40, -104], [62.5, -100.7], [85, -98], [107.5, -98.1], [130, -100], [152.8, -104.4], [175, -108], [194.9, -106.6], [215, -104], [241, -102.7], [255, -102], [255, 9], [241, 11.1], [215, 13], [194.1, 12], [175, 11], [158.6, 12.9], [142, 15], [121.4, 15.4], [100, 15], [79.9, 13.5], [60, 12], [40, 11.5], [20, 12], [0, 14.3], [-20, 17], [-40, 19.1], [-60, 20], [-80.4, 18.2], [-100, 15], [-119.5, 10.7], [-134, 7], [-136, 4], [-200, 10], [-255, 8]] },
      { id: 'stadium-field', kind: 'planting', name: 'Bishan Stadium', smooth: false, outline: box(158, 92, 212, 162) },
      { id: 'recycle-hill', kind: 'planting', name: 'Recycle Hill', outline: ring(196, -84, 18, 12) },
      { id: 'interchange-floor', kind: 'plaza', name: 'Bus interchange', smooth: false, outline: [[30, 30], [124, 30], [124, 62], [30, 62]] },
      { id: 'bishan-place', kind: 'plaza', name: 'Bishan Place', smooth: false, outline: [[20, 62], [136, 62], [136, 76], [20, 76]] },
      { id: 'library-lane', kind: 'plaza', smooth: false, outline: [[-4, 60], [30, 60], [30, 146], [-4, 146]] },
      { id: 'junction-8-floor', kind: 'plaza', name: 'Junction 8', smooth: false, outline: [[30, 76], [136, 76], [136, 146], [30, 146]] },
      { id: 'pool-deck', kind: 'plaza', name: 'Swimming complex', smooth: false, outline: [[34, 146], [126, 146], [126, 182], [34, 182]] },
      { id: 'station-forecourt', kind: 'plaza', name: 'Bishan station', smooth: false, outline: [[154, 30], [212, 30], [212, 90], [154, 90]] },
      { id: 'stadium-apron', kind: 'plaza', smooth: false, outline: [[212, 96], [232, 96], [232, 162], [212, 162]] },
      { id: 'sports-hall-apron', kind: 'plaza', smooth: false, outline: [[158, 162], [232, 162], [232, 186], [158, 186]] },
      { id: 'monastery-court', kind: 'plaza', name: 'Kong Meng San', smooth: false, outline: [[-246, 116], [-150, 116], [-150, 176], [-246, 176]] },
      { id: 'food-centre-floor', kind: 'plaza', name: 'Mayflower market', smooth: false, outline: [[34, -194], [102, -194], [102, -146], [34, -146]] },
      { id: 'shelter-court-paving', kind: 'plaza', name: 'Shelter court', smooth: false, outline: [[-84, -160], [-36, -160], [-36, -120], [-84, -120]] },
      { id: 'cafe-terrace', kind: 'plaza', smooth: false, outline: [[14, -16], [40, -16], [40, 6], [14, 6]] },
      { id: 'pavilion-apron', kind: 'plaza', smooth: false, outline: [[-81, -91.5], [-39, -91.5], [-39, -76.5], [-81, -76.5]] },
      ...COURTS.map(([x, z], i) => ({ id: `court-${i + 1}`, kind: 'plaza' as const, smooth: false, outline: box(x - 9, z - 7, x + 9, z + 7) })),
      { id: 'kallang-river', kind: 'water', name: 'Kallang River', smooth: false, outline: RIVER },
      { id: 'lotus-pond', kind: 'water', name: 'Lotus pond', outline: ring(-198, -88, 13, 12) },
      { id: 'pool-1', kind: 'water', smooth: false, outline: box(44, 154, 88, 170) },
      { id: 'pool-2', kind: 'water', smooth: false, outline: box(96, 154, 116, 168) },
    ],
    streets: [
      { id: 'amk-avenue-1', name: 'Ang Mo Kio Avenue 1', kind: 'road', width: 10, path: [[-262, -132], [-225, -128], [-185, -118], [-140, -110], [-95, -107], [-50, -109], [-5, -114], [40, -112], [85, -106], [130, -108], [175, -116], [215, -112], [262, -110]] },
      { id: 'marymount-road', name: 'Marymount Road', kind: 'road', width: 10, path: [[-144, -222], [-142, -180], [-138, -140], [-140, -110], [-134, -80], [-132, -52], [-130, -20], [-134, 14], [-138, 50], [-136, 95], [-130, 140], [-128, 190], [-126, 222]] },
      { id: 'bishan-road', name: 'Bishan Road', kind: 'road', width: 10, path: [[140, -222], [138, -180], [134, -140], [132, -108], [136, -76], [134, -48], [138, -16], [142, 22], [146, 62], [144, 100], [140, 140], [136, 194], [134, 222]] },
      { id: 'bishan-street-22', name: 'Bishan Street 22', kind: 'road', width: 8, path: [[-134, 14], [-100, 22], [-60, 27], [-20, 24], [20, 19], [60, 19], [100, 22], [142, 22], [175, 18], [215, 20], [262, 16]] },
      { id: 'braddell-road', name: 'Braddell Road', kind: 'road', width: 10, path: [[-262, 186], [-200, 189], [-128, 190], [-60, 188], [0, 192], [60, 196], [136, 194], [200, 196], [262, 192]] },
      { id: 'sin-ming-avenue', name: 'Sin Ming Avenue', kind: 'road', width: 8, path: [[-262, 104], [-215, 108], [-175, 104], [-136, 100]] },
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
      { id: 'footbridge-west', name: 'West river footbridge', kind: 'bridge', width: 4, deck: 2.6, smooth: false, path: [[-80, -48], [-80, -4]] },
      { id: 'footbridge-east', name: 'East river footbridge', kind: 'bridge', width: 4, deck: 2.6, smooth: false, path: [[80, -44], [80, 0]] },
      { id: 'footbridge-plains', name: 'River Plains footbridge', kind: 'bridge', width: 4, deck: 2.6, smooth: false, path: [[212, -50], [212, -6]] },
      { id: 'stones-pond-gardens', name: 'Stepping stones', kind: 'walk', width: 2, smooth: false, path: [[-186, -52], [-186, -12]] },
      { id: 'stones-middle', name: 'Stepping stones', kind: 'walk', width: 2, smooth: false, path: [[-43, -55], [-19, -33]] },
      { id: 'stones-gallery', name: 'Stepping stones', kind: 'walk', width: 2, smooth: false, path: [[104, -42], [104, -5]] },
    ],
    blocks: [
      { id: 'park-pavilion', name: 'Park pavilion', keep: true, smooth: false, height: 6.5, outline: box(-80, -91, -40, -77) },
      { id: 'precinct-north-block', name: 'Bishan precinct', keep: true, smooth: false, height: 41, outline: box(-102, 84.5, -18, 99.5) },
      { id: 'precinct-south-block', keep: true, smooth: false, height: 47, outline: box(-97, 110.5, -23, 125.5) },
      { id: 'station', name: 'Bishan station', keep: true, smooth: false, height: 7, outline: box(189, 34, 211, 86) },
      { id: 'interchange-hall', name: 'Bus interchange', smooth: false, height: 8, base: 6, outline: box(34, 38, 118, 60) },
      { id: 'junction-8-west', name: 'Junction 8', smooth: false, height: 26, outline: box(30, 76, 68, 140) },
      { id: 'junction-8-east', smooth: false, height: 26, outline: box(82, 76, 120, 140) },
      { id: 'junction-8-atrium-roof', smooth: false, height: 26, base: 8, outline: box(68, 76, 82, 140) },
      { id: 'library', name: 'Library', smooth: false, height: 20, outline: box(-2, 62, 20, 92) },
      { id: 'community-club', name: 'Community club', smooth: false, height: 13, outline: box(-2, 104, 21, 138) },
      { id: 'grandstand', name: 'Grandstand', smooth: false, height: 9, outline: box(216, 100, 230, 154) },
      { id: 'sports-hall', name: 'Sports hall', smooth: false, height: 12, outline: box(162, 168, 228, 184) },
      { id: 'pool-block', name: 'Changing rooms', smooth: false, height: 5, outline: box(42, 175, 118, 181) },
      { id: 'food-centre', name: 'Mayflower market', smooth: false, height: 9, outline: box(38, -190, 98, -160) },
      { id: 'shade-court', name: 'Shelter court', smooth: false, height: 7, base: 6, outline: box(-80, -155, -40, -125) },
      { id: 'main-hall', name: 'Hall of Great Compassion', smooth: false, height: 15, outline: box(-218, 134, -182, 158) },
      { id: 'columbarium', smooth: false, height: 8, outline: box(-243, 138, -233, 172) },
      { id: 'bell-tower', smooth: false, height: 11, outline: box(-240, 122, -232, 130) },
      { id: 'stupa-pagoda', name: 'Pagoda of 10,000 Buddhas', smooth: false, height: 30, outline: box(-172, 140, -156, 156) },
      { id: 'park-cafe', name: 'Park café', smooth: false, height: 4.5, outline: box(18, -3, 36, 5) },
      { id: 'park-toilets', smooth: false, height: 3.4, outline: box(-118, -96, -108, -90) },
      ...SLABS.map(([id, x, z, length, depth, turn, height, name]): PlanBlock => ({ id, ...(name ? { name } : {}), smooth: false, height: height + 3.4, outline: slab(x, z, length, depth, turn) })),
    ],
  },
};
