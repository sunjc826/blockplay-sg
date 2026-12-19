/** Punggol redrawn round its waterway: My Waterway @ Punggol bending across the whole town between planted banks, with
 * a promenade each side and seven ways over it; Waterway Point and the town square on its south bank, with the
 * station, the bus interchange and One Punggol behind them; the LRT on a viaduct north over the water to Riviera;
 * precincts of flats with roof gardens round the rest; and Punggol Promenade along the strait to Punggol Point, its
 * jetty, a lookout, a riding stable and the seafood restaurants of the Settlement.
 * A proposal at the sketch and the ground plan, drawn together (LEVEL-DESIGN principle 34). The owner approved the
 * build in advance on 2026-12-16 ("they are sufficient for an end to end improvement without my intervention") and
 * asked for Punggol on 2026-12-19, so this file stays the proposal and the built ground is a copy in
 * src/game/punggol-layout.ts; docs/PUNGGOL.md lists where the build departs from this drawing. Drawn from general
 * knowledge of the town, with no reference image captured.
 *
 * The district as it stood was three straight roads crossing four inside a ring road. The waterway was a straight
 * channel of six boxes along the map's north side and the sea a square of water in its south-east corner, so the
 * strait lay south of the town. The mall stood alone on a lawn a hundred metres from the water, the LRT ran down
 * the east edge past nothing, and seven slabs stood each on its own square. This turns the town the right way up:
 * north is the top of the map and the strait is along it. Nothing keeps its place; the mall's galleries, the
 * waterway footbridge, the jetty, the LRT and its train, the olive and white flats and the precinct green arena are
 * all redrawn where the real town has them. */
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
  ['nw-bank', -160, -72, 46, 13, -14, 42, 'Waterway Terraces'],
  ['nw-west', -228, -93, 30, 13, 4, 36],
  ['nw-shore', -158, -132, 48, 13, 8, 45],
  ['n-bank', 48, -104, 40, 13, 8, 48, 'Sentul Crescent blocks'],
  ['ne-bank', 187, -98, 26, 13, -6, 42],
  ['ne-shore', 206, -143, 44, 13, 6, 45, 'Northshore blocks'],
  ['w-bank', -152, 12, 48, 13, -8, 45, 'West bank blocks'],
  ['w-far', -216, -2, 40, 13, -16, 39],
  ['e-bank', 181, 2, 34, 13, -12, 45, 'East bank blocks'],
  ['e-far', 236, -2, 28, 13, 84, 42],
  ['tw-court', -68, 22, 40, 13, 4, 48],
  ['te-bank', 118, -18, 36, 13, -8, 45, 'Town blocks'],
  ['te-court', 117, 26, 26, 13, 6, 51],
  ['sw-north', -200, 68, 54, 13, 6, 48, 'South-west precinct'],
  ['sw-west', -242, 96, 36, 13, 88, 42],
  ['sw-south', -206, 111, 44, 13, -4, 51],
  ['sw-east', -146, 92, 38, 13, 94, 45],
  ['se-north', 200, 66, 54, 13, -6, 51, 'South-east precinct'],
  ['se-east', 243, 96, 36, 13, 90, 45],
  ['se-south', 206, 110, 44, 13, 4, 42],
  ['se-west', 168, 99, 32, 13, 86, 48],
  ['sc-east', 118, 92, 38, 13, 90, 48],
  ['fs-west', -214, 162, 52, 13, 4, 45, 'Edgefield blocks'],
  ['fs-mid', 46, 164, 48, 13, -3, 48],
  ['fs-east', 120, 162, 36, 13, 90, 42],
  ['fs-far', 212, 162, 46, 13, -4, 51],
];
/** The waterway from the top of one bank to the top of the other, and the strait's shore from west to east. */
const WATERWAY: PlanPoint[] = [[-255, -75.8], [-246.1, -73], [-233, -69.3], [-220.4, -65.2], [-207.7, -60.1], [-196.6, -55.1], [-186.2, -51.5], [-174.2, -48.6], [-161.8, -46.6], [-150.3, -46], [-139.2, -47.1], [-127.8, -49.6], [-117.1, -53], [-107.9, -57.5], [-97.9, -63.8], [-86.6, -70.4], [-75.9, -75.9], [-64.3, -81.5], [-50.9, -85.7], [-36.8, -87.4], [-23, -87.2], [-9.7, -85.9], [3.5, -83.8], [15, -81.4], [24.9, -79.3], [36.1, -75.5], [47, -70.9], [57.2, -68], [67.7, -67.8], [78.9, -68.6], [90.2, -69.9], [100.5, -71.5], [110.9, -73.7], [121.5, -75.8], [131, -77.5], [140.7, -79.1], [151.4, -80], [162.7, -80.1], [174.5, -79.4], [186.7, -77.7], [199, -74.5], [210.3, -70.7], [220.2, -67.4], [230.1, -64.4], [239.3, -61.6], [247, -59.7], [251.9, -58.8], [255, -58.4], [255, -58], [255, -30.3], [251.1, -30.7], [244.8, -31.6], [236.5, -33.4], [226.9, -36.1], [216.9, -39.1], [206.4, -42.4], [195.7, -46.1], [185.9, -49.2], [176.7, -51], [167, -51.9], [157.2, -52.1], [148.3, -51.8], [140.3, -50.7], [131.3, -49.1], [121.6, -47.3], [111.4, -45.2], [99.8, -43], [87.8, -41.4], [75.3, -40.2], [61.8, -39.7], [47.8, -40.4], [33.9, -41.3], [21.1, -43.2], [9, -47], [-1.5, -52.5], [-9.9, -56.9], [-19.3, -58.8], [-30.2, -59.5], [-40.5, -59], [-49.3, -57.2], [-58.2, -53.5], [-68.2, -48.3], [-78.2, -43], [-88.2, -36.7], [-100.2, -29.9], [-113.7, -24.6], [-127.5, -20.8], [-142.1, -18.5], [-157.3, -18.1], [-172.4, -19.8], [-186.8, -22.8], [-200.8, -26.7], [-213.4, -32], [-224.3, -36.8], [-235.3, -40.7], [-247.1, -44.3], [-255, -47.1]];
const SHORE: PlanPoint[] = [[-255, -134], [-249.7, -137.6], [-237.5, -141.8], [-225, -146], [-212.1, -150.1], [-198.8, -154.3], [-185, -158], [-170.4, -161], [-155.2, -163.6], [-140, -166], [-125, -168.1], [-110, -170.1], [-95, -172], [-79.8, -173.9], [-64.6, -175.9], [-50, -178], [-36.1, -180.5], [-22.8, -183.3], [-10, -186], [2.4, -188.8], [14.3, -191.6], [25, -194], [34, -195.8], [41.8, -197.1], [50, -198], [59.3, -198.5], [69, -198.6], [78, -198], [85.5, -196.6], [92.3, -194.5], [100, -192], [109.2, -188.9], [119.3, -185.3], [130, -182], [141.3, -179.1], [153.1, -176.4], [165, -174], [176.7, -171.8], [188.3, -169.8], [200, -168], [212, -166.5], [223.9, -165.3], [235, -164], [244.2, -162.6], [252.5, -161.2], [255, -160]];
const COURTS: readonly PlanPoint[] = [[-212, 90], [220, 90], [120, 4], [170, 164], [-66, 42]];

export const PUNGGOL_WATERWAY_TOWN_PLAN: LevelPlan = {
  id: 'waterway-town', district: 'punggol', drawn: '2026-12-19',
  title: 'The waterway through the middle, the strait along the north',
  summary: 'Today Punggol is a grid of straight roads inside a ring road, with the waterway as a straight channel of boxes along one side, the sea as a square in a corner on the wrong side of the town, and the mall alone on a lawn far from the water. This turns the map so that north is up and the strait is along the top, and bends My Waterway across the whole town between planted banks, with a promenade each side and seven ways over it: the Jewel, Kelong, Adventure and Sunrise footbridges, two road bridges and a crossing under the LRT. Waterway Point and the town square stand on the south bank with the station, the bus interchange and One Punggol behind them. The LRT runs north over the water on its viaduct to Riviera. Old Punggol Road leads under its rain trees to Punggol Point, where the jetty, a lookout, a riding stable and the Settlement\'s seafood restaurants are, and Punggol Promenade follows the shore from edge to edge. Flats stand in precincts with a car park under a roof garden. The grass stays (principle 28). Nothing keeps its place: the old layout had the town upside down. The Upper Thomson checkpoint moves from the old north edge to the south one, and the practice range to the school field. Drawn at the sketch and the ground plan, from general knowledge with no reference image captured. What the ground plan cannot show: the shops and lobbies at the foot of each block, the trees, and that the waterway lies a metre below the town behind a rail.',
  threads: { sketch: 'punggol-waterway-town-1-sketch', ground: 'punggol-waterway-town-2-ground' },
  sketch: {
    places: [
      { id: 'safra-end', name: 'SAFRA end', at: [-101, -24], radius: 8, role: 'spawn', note: 'One team starts here, on the south bank by Punggol Road.' },
      { id: 'station-end', name: 'Station end', at: [104, 8], radius: 8, role: 'spawn', note: 'The other team starts here, on the south bank east of the viaduct.' },
      { id: 'square', name: 'Town square', at: [10, -40], radius: 10, role: 'objective', note: 'New. Between the mall and the water, with steps up to the mall\'s galleries.' },
      { id: 'mall-court', name: 'Waterway Point', at: [10, 4], radius: 17, role: 'objective', note: 'Moves to the south bank. Two galleries of shops round an open court, with two ways through at the ground.' },
      { id: 'north-lawn', name: 'North bank lawn', at: [10, -100], radius: 11, role: 'objective', note: 'Between the Kelong and Adventure bridges, on the far side from the mall.' },
      { id: 'the-point', name: 'Punggol Point', at: [65, -186], radius: 10, role: 'objective', note: 'The plaza at the jetty\'s foot, where Old Punggol Road ends.' },
      { id: 'hawker', name: 'One Punggol', at: [-56, 93], radius: 18, role: 'objective', note: 'New. A hawker centre\'s open hall beside the library and community club.' },
      { id: 'jewel-landing', name: 'Jewel Bridge', at: [-190, -38], radius: 9, role: 'objective', note: 'New. A round deck under a dome, half way over the water.' },
      { id: 'kelong', name: 'Kelong Bridge', at: [-40, -73], radius: 7, role: 'landmark', note: 'New. Timber, on stilts, with a hut half way over.' },
      { id: 'adventure', name: 'Adventure Bridge', at: [24, -62], radius: 7, role: 'landmark', note: 'New. A suspension bridge from the town square to the north bank.' },
      { id: 'sunrise', name: 'Sunrise Bridge', at: [212, -55], radius: 7, role: 'landmark', note: 'The arched footbridge, moved to the waterway\'s east end.' },
      { id: 'the-jetty', name: 'Jetty', at: [64, -214], radius: 6, role: 'landmark', note: 'Moves to the north shore, at the end of Old Punggol Road.' },
      { id: 'the-lookout', name: 'Lookout', at: [29, -198], radius: 5, role: 'landmark' },
      { id: 'the-settlement', name: 'Punggol Settlement', at: [140, -156], radius: 12, role: 'landmark', note: 'New. Seafood restaurants with a terrace facing the strait.' },
      { id: 'ranch', name: 'Punggol Ranch', at: [-42, -150], radius: 11, role: 'landmark', note: 'New. A stable and a paddock beside the old road.' },
      { id: 'punggol-lrt', name: 'Punggol station', at: [88, 34], radius: 9, role: 'landmark', note: 'The LRT\'s town stop, above the North East Line.' },
      { id: 'riviera', name: 'Riviera station', at: [90, -99], radius: 8, role: 'landmark', note: 'New. The LRT\'s stop north of the water.' },
      { id: 'interchange', name: 'Bus interchange', at: [34, 89], radius: 13, role: 'landmark' },
      { id: 'safra-club', name: 'SAFRA Punggol', at: [-66, -6], radius: 11, role: 'landmark' },
      { id: 'field', name: 'School field', at: [-49, 165], radius: 16, role: 'landmark', note: 'The practice range moves here.' },
      { id: 'point-park', name: 'Punggol Point Park', at: [48, -160], radius: 15, role: 'quarter', note: 'A lily pond, a sand playground and a shelter behind the beach.' },
      { id: 'old-road', name: 'Old Punggol Road', at: [-76, -128], radius: 9, role: 'quarter', note: 'The lane to the jetty under its old rain trees.' },
      { id: 'terraces', name: 'Waterway Terraces', at: [-190, -92], radius: 28, role: 'quarter', note: 'Blocks that step down to green roofs, between the waterway and the strait.' },
      { id: 'north-east', name: 'Northshore', at: [200, -124], radius: 26, role: 'quarter' },
      { id: 'west-bank', name: 'West bank precinct', at: [-184, 4], radius: 26, role: 'quarter', note: 'The precinct green arena is redrawn here.' },
      { id: 'east-bank', name: 'East bank blocks', at: [200, -2], radius: 24, role: 'quarter' },
      { id: 'town-east', name: 'Town blocks', at: [130, -4], radius: 13, role: 'quarter' },
      { id: 'south-west', name: 'South-west precinct', at: [-200, 90], radius: 30, role: 'quarter', note: 'Four blocks round a court, with a car park under a roof garden.' },
      { id: 'south-east', name: 'South-east precinct', at: [206, 90], radius: 30, role: 'quarter' },
      { id: 'edgefield', name: 'Edgefield blocks', at: [150, 162], radius: 26, role: 'quarter' },
      { id: 'edgefield-west', name: 'Edgefield west', at: [-196, 162], radius: 24, role: 'quarter' },
    ],
    links: [
      { from: 'safra-end', to: 'square', kind: 'main', via: [[-60, -46], [-30, -50]] },
      { from: 'station-end', to: 'square', kind: 'main', via: [[70, -20], [56, -38]] },
      { from: 'safra-end', to: 'mall-court', kind: 'main', via: [[-60, 8], [-40, 2]] },
      { from: 'station-end', to: 'mall-court', kind: 'main', via: [[64, 2]] },
      { from: 'square', to: 'mall-court', kind: 'main' },
      { from: 'square', to: 'adventure', kind: 'main' },
      { from: 'adventure', to: 'north-lawn', kind: 'main' },
      { from: 'kelong', to: 'north-lawn', kind: 'main', via: [[-38, -94]] },
      { from: 'safra-end', to: 'kelong', kind: 'main', via: [[-70, -42]] },
      { from: 'station-end', to: 'riviera', kind: 'side', via: [[78, -30], [78, -80]] },
      { from: 'riviera', to: 'north-lawn', kind: 'side', via: [[50, -80]] },
      { from: 'mall-court', to: 'interchange', kind: 'side', via: [[10, 54]] },
      { from: 'mall-court', to: 'punggol-lrt', kind: 'side', via: [[60, 24]] },
      { from: 'interchange', to: 'hawker', kind: 'side', via: [[-12, 92]] },
      { from: 'hawker', to: 'field', kind: 'side', via: [[-72, 124]] },
      { from: 'safra-club', to: 'safra-end', kind: 'side' },
      { from: 'old-road', to: 'ranch', kind: 'side' },
      { from: 'ranch', to: 'the-point', kind: 'side', via: [[14, -170]] },
      { from: 'old-road', to: 'kelong', kind: 'side', via: [[-54, -114]] },
      { from: 'the-point', to: 'the-jetty', kind: 'side' },
      { from: 'the-point', to: 'the-lookout', kind: 'side' },
      { from: 'the-point', to: 'point-park', kind: 'side' },
      { from: 'the-point', to: 'the-settlement', kind: 'side', via: [[100, -178]] },
      { from: 'the-settlement', to: 'riviera', kind: 'side', via: [[138, -124], [150, -104]] },
      { from: 'the-settlement', to: 'north-east', kind: 'side', via: [[190, -160]] },
      { from: 'north-east', to: 'sunrise', kind: 'side', via: [[208, -96]] },
      { from: 'sunrise', to: 'east-bank', kind: 'side' },
      { from: 'east-bank', to: 'town-east', kind: 'side', via: [[160, 6]] },
      { from: 'town-east', to: 'station-end', kind: 'side' },
      { from: 'terraces', to: 'old-road', kind: 'side', via: [[-140, -104]] },
      { from: 'terraces', to: 'jewel-landing', kind: 'side' },
      { from: 'jewel-landing', to: 'west-bank', kind: 'side' },
      { from: 'west-bank', to: 'safra-end', kind: 'side', via: [[-130, -14]] },
      { from: 'west-bank', to: 'south-west', kind: 'side', via: [[-184, 40]] },
      { from: 'south-west', to: 'hawker', kind: 'side', via: [[-120, 80]] },
      { from: 'south-west', to: 'edgefield-west', kind: 'side', via: [[-170, 128]] },
      { from: 'edgefield-west', to: 'field', kind: 'side', via: [[-112, 170]] },
      { from: 'field', to: 'edgefield', kind: 'side', via: [[60, 140]] },
      { from: 'edgefield', to: 'south-east', kind: 'side', via: [[160, 130]] },
      { from: 'south-east', to: 'east-bank', kind: 'side', via: [[206, 40]] },
      { from: 'south-east', to: 'interchange', kind: 'side', via: [[120, 70]] },
    ],
  },

  ground: {
    areas: [
      // The town is grass from edge to edge and stays so (principle 28): roads, squares and blocks sit on it.
      { id: 'lawns', kind: 'planting', smooth: false, outline: box(-255, -230, 255, 215) },
      { id: 'school-field', kind: 'planting', name: 'School field', smooth: false, outline: box(-84, 144, -14, 186) },
      { id: 'paddock', kind: 'planting', name: 'Paddock', smooth: false, outline: box(-26, -149, 10, -137) },
      { id: 'town-square', kind: 'plaza', name: 'Town square', smooth: false, outline: [[-34, -37], [54, -37], [54, -28], [-34, -28]] },
      { id: 'mall-floor', kind: 'plaza', name: 'Waterway Point', smooth: false, outline: [[-34, -28], [54, -28], [54, 34], [-34, 34]] },
      { id: 'mall-steps', kind: 'plaza', smooth: false, outline: [[22, 34], [38, 34], [38, 54], [22, 54]] },
      { id: 'station-plaza', kind: 'plaza', name: 'Punggol station', smooth: false, outline: [[54, 8], [108, 8], [108, 52], [54, 52]] },
      { id: 'interchange-floor', kind: 'plaza', name: 'Bus interchange', smooth: false, outline: [[-8, 70], [76, 70], [76, 108], [-8, 108]] },
      { id: 'hub-floor', kind: 'plaza', name: 'One Punggol', smooth: false, outline: [[-92, 70], [-16, 70], [-16, 116], [-92, 116]] },
      { id: 'safra-apron', kind: 'plaza', name: 'SAFRA Punggol', smooth: false, outline: [[-94, -30], [-44, -30], [-44, 8], [-94, 8]] },
      { id: 'point-plaza', kind: 'plaza', name: 'Punggol Point', smooth: false, outline: [[50, -196], [80, -196], [80, -180], [50, -180]] },
      { id: 'settlement-terrace', kind: 'plaza', name: 'Punggol Settlement', smooth: false, outline: [[114, -168], [166, -168], [166, -144], [114, -144]] },
      { id: 'riviera-apron', kind: 'plaza', smooth: false, outline: [[74, -114], [102, -114], [102, -84], [74, -84]] },
      ...COURTS.map(([x, z], i) => ({ id: `court-${i + 1}`, kind: 'plaza' as const, smooth: false, outline: box(x - 9, z - 7, x + 9, z + 7) })),
      { id: 'strait', kind: 'water', name: 'Johor Strait', smooth: false, outline: [...SHORE, [255, -230], [-255, -230]] },
      { id: 'waterway', kind: 'water', name: 'My Waterway @ Punggol', smooth: false, outline: WATERWAY },
      { id: 'lily-pond', kind: 'water', name: 'Lily pond', outline: ring(34, -160, 8, 12) },
    ],
    streets: [
      { id: 'punggol-central', name: 'Punggol Central', kind: 'road', width: 10, path: [[-262, 29], [-245, 28], [-215, 30], [-180, 40], [-140, 52], [-100, 58], [-60, 60], [-20, 62], [20, 63], [60, 62], [100, 58], [140, 50], [180, 40], [215, 30], [245, 28], [262, 29]] },
      { id: 'punggol-road', name: 'Punggol Road', kind: 'road', width: 10, path: [[-112, 222], [-112, 198], [-108, 160], [-102, 124], [-104, 84], [-100, 58], [-106, 20], [-112, -8], [-112, -22], [-112, -58], [-110, -76], [-104, -96]] },
      { id: 'punggol-way', name: 'Punggol Way', kind: 'road', width: 10, path: [[150, 222], [150, 198], [146, 160], [142, 124], [146, 84], [140, 50], [146, 14], [152, -20], [152, -48], [152, -84], [150, -104]] },
      { id: 'punggol-field', name: 'Punggol Field', kind: 'road', width: 10, path: [[-262, 186], [-190, 192], [-112, 198], [-40, 199], [20, 197], [80, 199], [150, 198], [210, 192], [262, 188]] },
      { id: 'edgefield-plains', name: 'Edgefield Plains', kind: 'road', width: 8, path: [[-262, 126], [-200, 132], [-150, 128], [-102, 124], [-60, 130], [0, 136], [60, 132], [110, 126], [142, 124], [190, 130], [262, 126]] },
      { id: 'sentul-crescent', name: 'Sentul Crescent', kind: 'road', width: 8, path: [[-104, -96], [-70, -112], [-30, -124], [20, -130], [60, -128], [100, -118], [128, -108], [150, -104]] },
      { id: 'northshore-drive', name: 'Northshore Drive', kind: 'road', width: 8, path: [[-104, -96], [-140, -104], [-180, -110], [-220, -116], [-262, -114]] },
      { id: 'seventeenth-avenue', name: 'Punggol Seventeenth Avenue', kind: 'road', width: 8, path: [[150, -104], [185, -119], [220, -124], [262, -120]] },
      { id: 'north-promenade', name: 'Waterway promenade', kind: 'walk', width: 5, smooth: false, path: [[-238.9, -74.2], [-201.4, -60.5], [-167.7, -50.4], [-134, -51.1], [-104, -63.4], [-71.1, -81.7], [-30, -90.5], [9.7, -85.6], [42, -76.2], [73.3, -71.1], [105.4, -75.6], [135.6, -81.3], [168.8, -82.8], [205.3, -75.6], [235.5, -65.8], [254.3, -61.5]] },
      { id: 'south-promenade', name: 'Waterway promenade', kind: 'walk', width: 5, smooth: false, path: [[-247.7, -41.3], [-214, -29], [-172.7, -16.8], [-127, -17.9], [-87.3, -33.8], [-57.4, -50.6], [-30, -56.5], [-1.7, -49.4], [33.5, -38.3], [75.2, -37.2], [111.6, -42.2], [140.4, -47.7], [166.7, -48.9], [195.2, -43.1], [226.2, -33.2], [250.5, -27.7]] },
      { id: 'coast-promenade', name: 'Punggol Promenade', kind: 'walk', width: 5, smooth: false, path: [[-243.6, -130.6], [-205.5, -143.2], [-162.8, -153.4], [-117.5, -160.1], [-72.2, -165.9], [-29.4, -172.9], [8.4, -181.2], [37.9, -187.5], [64.2, -189.6], [88.9, -186.6], [114.2, -178.1], [147.2, -168.7], [182.5, -161.7], [218, -156.9], [248.3, -152.9]] },
      { id: 'old-punggol-road', name: 'Old Punggol Road', kind: 'walk', width: 6, path: [[-104, -96], [-84, -122], [-56, -142], [-22, -156], [14, -170], [44, -180], [60, -186]] },
      { id: 'point-road', name: 'Punggol Point Road', kind: 'walk', width: 5, path: [[150, -104], [138, -124], [120, -138], [100, -152], [84, -170], [72, -184]] },
      { id: 'viaduct-walk', name: 'Park connector', kind: 'walk', width: 4, path: [[78, 190], [77, 150], [79, 110], [78, 70], [78, 30], [78, -30], [78, -84], [78, -116]] },
      { id: 'punggol-walk', name: 'Punggol Walk', kind: 'walk', width: 6, path: [[62, -34], [64, -8], [62, 20], [66, 54]] },
      { id: 'mall-west-lane', kind: 'walk', width: 5, path: [[-40, -36], [-39, -8], [-41, 20], [-38, 54]] },
      { id: 'kelong-walk', kind: 'walk', width: 4, path: [[-40, -94], [-44, -106], [-52, -116]] },
      { id: 'adventure-walk', kind: 'walk', width: 4, path: [[24, -88], [18, -104], [16, -122]] },
      { id: 'jewel-walk-north', kind: 'walk', width: 4, path: [[-190, -60], [-192, -80], [-188, -104]] },
      { id: 'jewel-walk-south', kind: 'walk', width: 4, path: [[-190, -16], [-186, 8], [-184, 34]] },
      { id: 'sunrise-walk-north', kind: 'walk', width: 4, path: [[212, -88], [209, -100], [206, -112]] },
      { id: 'sunrise-walk-south', kind: 'walk', width: 4, path: [[212, -22], [208, -4], [206, 22]] },
      { id: 'point-park-walk', kind: 'walk', width: 4, path: [[20, -136], [36, -146], [52, -150], [70, -150], [86, -146], [100, -152]] },
      { id: 'lily-walk', kind: 'walk', width: 3, path: [[46, -150], [48, -164], [44, -178]] },
      { id: 'interchange-walk', kind: 'walk', width: 5, path: [[10, 54], [10, 70]] },
      { id: 'checkpoint-walk', kind: 'walk', width: 4, path: [[20, 189], [20, 206]] },
      { id: 'linkway-sw', kind: 'walk', width: 3, path: [[-162, 50], [-160, 70], [-160, 100], [-166, 112], [-170, 124]] },
      { id: 'linkway-hub', kind: 'walk', width: 3, path: [[-70, 116], [-72, 122]] },
      { id: 'lrt-viaduct', name: 'LRT viaduct', kind: 'bridge', width: 7, deck: 13, smooth: false, path: [[86, -128], [86, 60]] },
      { id: 'bridge-jewel', name: 'Jewel Bridge', kind: 'bridge', width: 5, deck: 0.1, smooth: false, path: [[-190, -55], [-190, -21]] },
      { id: 'bridge-punggol-road', name: 'Punggol Road bridge', kind: 'bridge', width: 17, deck: 0.1, smooth: false, path: [[-112, -62], [-112, -21]] },
      { id: 'bridge-kelong', name: 'Kelong Bridge', kind: 'bridge', width: 5, deck: 0.1, smooth: false, path: [[-40, -89], [-40, -57]] },
      { id: 'bridge-adventure', name: 'Adventure Bridge', kind: 'bridge', width: 6, deck: 0.1, smooth: false, path: [[24, -82], [24, -41]] },
      { id: 'bridge-viaduct', name: 'Riviera crossing', kind: 'bridge', width: 5, deck: 0.1, smooth: false, path: [[78, -70], [78, -39]] },
      { id: 'bridge-punggol-way', name: 'Punggol Way bridge', kind: 'bridge', width: 17, deck: 0.1, smooth: false, path: [[152, -82], [152, -50]] },
      { id: 'bridge-sunrise', name: 'Sunrise Bridge', kind: 'bridge', width: 6, deck: 3.8, smooth: false, path: [[212, -92], [212, -19]] },
      { id: 'jetty', name: 'Punggol Point jetty', kind: 'bridge', width: 6, deck: .1, smooth: false, path: [[64, -196], [64, -226]] },
    ],
    blocks: [
      { id: 'mall-north', name: 'Waterway Point', smooth: false, height: 15, outline: box(-30, -28, 50, -14) },
      { id: 'mall-south', smooth: false, height: 59, base: 15, outline: box(-30, 16, 50, 30) },
      { id: 'mall-west', smooth: false, height: 15, outline: box(-30, -14, -16, 16) },
      { id: 'mall-east', smooth: false, height: 15, outline: box(36, -14, 50, 16) },
      { id: 'safra', name: 'SAFRA Punggol', smooth: false, height: 14, outline: box(-90, -26, -48, 4) },
      { id: 'punggol-station', name: 'Punggol station', smooth: false, height: 21, base: 13, outline: box(82, 16, 99, 44) },
      { id: 'riviera-station', name: 'Riviera station', smooth: false, height: 21, base: 13, outline: box(82, -112, 99, -86) },
      { id: 'bus-interchange', name: 'Bus interchange', smooth: false, height: 7, base: 6, outline: box(-4, 74, 72, 104) },
      { id: 'hawker-centre', name: 'One Punggol hawker centre', smooth: false, height: 7.5, base: 6, outline: box(-88, 74, -52, 112) },
      { id: 'one-punggol', name: 'One Punggol', smooth: false, height: 22, outline: box(-48, 74, -20, 112) },
      { id: 'school', name: 'Edgefield Secondary', smooth: false, height: 15, outline: box(-8, 146, 6, 184) },
      { id: 'settlement', name: 'Punggol Settlement', smooth: false, height: 10, outline: box(118, -162, 162, -148) },
      { id: 'stable', name: 'Punggol Ranch', smooth: false, height: 5.6, outline: box(-76, -162, -44, -153) },
      { id: 'car-park-sw', name: 'Roof-garden car park', smooth: false, height: 9, outline: box(-190, 84, -166, 100) },
      { id: 'car-park-se', smooth: false, height: 9, outline: box(182, 84, 204, 98) },
      { id: 'car-park-nw', smooth: false, height: 9, outline: box(-222, -134.5, -196, -124) },
      { id: 'car-park-south', smooth: false, height: 9, outline: box(-178, 152, -152, 168) },
      { id: 'lookout', name: 'Lookout', smooth: false, height: 1.2, outline: box(22, -203, 36, -192) },
      ...SLABS.map(([id, x, z, length, depth, turn, height, name]): PlanBlock => ({ id, ...(name ? { name } : {}), smooth: false, height: height + 3.4, outline: slab(x, z, length, depth, turn) })),
    ],
  },
};
