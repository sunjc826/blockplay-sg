/** Upper Thomson redrawn along its road, with the reservoir forest to the west: Upper Thomson Road bending down the
 * middle from the north edge to the south; west of it the eating strip's shophouses with their five-foot way and
 * roadside parking, the coffee shop on the Venus Drive corner, Casuarina Road's row and Thomson Ridge's, the landed
 * houses of Thomson Hills, Soo Chow Garden and Windsor Park on roads that bend, a plant nursery on the Lornie Road
 * corner, and then the forest of the Central Catchment, with Windsor Nature Park's pavilion on Venus Drive, its
 * trails, the Hanguana Trail's boardwalk past a marsh and a lookout tower, and Lower Peirce Reservoir in the
 * north-west with its boardwalk along the bank, a fishing jetty and the reservoir park on Old Upper Thomson Road;
 * east of it Upper Thomson station, Thomson Plaza with two arcades through it, Shunfu Mart's hawker centre, the
 * flats of Sin Ming and Shunfu, a community club and the neighbourhood green. A proposal at the sketch and the
 * ground plan, drawn together (LEVEL-DESIGN principle 34). The owner approved the build in advance on 2026-12-16
 * ("they are sufficient for an end to end improvement without my intervention") and asked on 2026-12-21 and 22 to go
 * on with the next maps, so this file stays the proposal and the built ground is a copy in
 * src/game/upper-thomson-layout.ts; docs/UPPER-THOMSON.md lists where the build departs from this drawing. Drawn from
 * general knowledge of the place, with no reference image captured.
 *
 * The district as it stood was three straight roads crossing three inside a ring road. The reservoir was two
 * rectangles of water on the west edge with the main road between them on a causeway, the forest a strip of trees
 * six wide, the eating strip one row of shops facing a second across a coffee shop, and the mall, the station box and
 * the food centre stood alone on lawns. The road that carries the district's name ran east and west. North was
 * already up and the reservoir already west; this turns the road to run north and south, puts the forest and the
 * reservoir where the trails really meet the estates' roads, and moves every checkpoint to the road that leads to
 * its district. */
import type { LevelPlan, PlanBlock, PlanPoint } from '../game/level-plan';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** A slab block by its middle, length, depth, and a turn in degrees, so blocks need not sit square. */
const slab = (x: number, z: number, length: number, depth: number, turn = 0): PlanPoint[] => {
  const c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180);
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => { const dx = a * length / 2, dz = b * depth / 2; return [Math.round((x + dx * c - dz * s) * 10) / 10, Math.round((z + dx * s + dz * c) * 10) / 10] as const; });
};
/** The flats: id, middle, length, depth, turn, height over the void deck. */
const SLABS: readonly (readonly [string, number, number, number, number, number, number])[] = [
  ['sm-n1', 86, -136, 44, 13, -4, 36],
  ['sm-n2', 96, -184, 42, 13, 3, 42],
  ['sm-n3', 160, -146, 44, 13, 6, 39],
  ['sm-n4', 222, -134, 44, 13, -3, 45],
  ['sm-n5', 214, -190, 46, 13, 3, 36],
  ['sm-e1', 216, -72, 46, 13, 4, 42],
  ['sm-e2', 222, -26, 40, 13, -5, 36],
  ['sf-1', 96, 80, 48, 13, 2, 39],
  ['sf-2', 148, 46, 40, 13, 90, 42],
  ['sf-3', 224, 34, 44, 13, -3, 36],
  ['sf-4', 226, 76, 44, 13, 4, 45],
  ['sf-5', 220, 178, 46, 13, 2, 39],
];
/** The landed houses: the middle of each, and the side its gate is on. Each is 11 m across its front and 13 m deep. */
const HOUSES: readonly (readonly [number, number, 'n' | 's' | 'e' | 'w'])[] = [[-34, -82, 'w'], [-34, -69, 'w'], [-34, -56, 'w'], [-34, -43, 'w'], [-34, -30, 'w'], [-34, -17, 'w'], [-78, -82, 'e'], [-78, -69, 'e'], [-78, -56, 'e'], [-78, -43, 'e'], [-78, -30, 'e'], [-78, -17, 'e'], [-20, -114.5, 's'], [-33, -116, 's'], [-46, -118.5, 's'], [-59, -123.5, 's'], [-72, -131, 's'], [-20, -139.5, 'n'], [-33, -139.5, 'n'], [-46, -140.5, 'n'], [-59, -143.5, 'n'], [-33, 22, 'w'], [-33, 35, 'w'], [-33, 48, 'w'], [-33, 61, 'w'], [-33, 74, 'w'], [-33, 87, 'w'], [-33, 100, 'w'], [10.5, 72, 'e'], [10.5, 85, 'e'], [10.5, 98, 'e'], [10.5, 111, 'e'], [-81, 22, 'e'], [-81, 35, 'e'], [-81, 48, 'e'], [-81, 61, 'e'], [-77, 74, 'e'], [-74.5, 87, 'e'], [-74.5, 100, 'e'], [-74.5, 113, 'e'], [-96.5, 35, 'w'], [-96.5, 48, 'w'], [-96.5, 61, 'w'], [-96.5, 74, 'w'], [-95, 87, 'w']];
const house = ([x, z, face]: readonly [number, number, string]): PlanPoint[] => face === 'e' || face === 'w' ? box(x - 6.5, z - 5.2, x + 6.5, z + 5.2) : box(x - 5.2, z - 6.5, x + 5.2, z + 6.5);
const COURTS: readonly PlanPoint[] = [[164, -190], [216, -49], [224, 55], [-14, 92]];

export const UPPER_THOMSON_ROAD_AND_RESERVOIR_PLAN: LevelPlan = {
  id: 'road-and-reservoir', district: 'upper-thomson', drawn: '2026-12-22',
  title: 'Upper Thomson Road down the middle, the eating strip and the estates beside it, and the reservoir forest to the west',
  summary: 'Today Upper Thomson is three straight roads crossing three inside a ring road. The reservoir is two rectangles of water on the west edge, the forest a strip of trees beside them, and the mall, the station and the food centre stand alone on lawns. The road the district is named for runs east and west. This runs Upper Thomson Road down the middle with bends in it. West of it are the eating strip\'s shophouses in two rows with a roofed lane between them, a five-foot way under one long awning and parking in front, the coffee shop on the Venus Drive corner, Casuarina Road\'s row to the north and Thomson Ridge\'s to the south, and behind them the landed houses of Thomson Hills, Soo Chow Garden and Windsor Park on roads that bend, with a plant nursery on the Lornie Road corner. West of the houses is the forest: Windsor Nature Park\'s pavilion at the bend of Venus Drive, trails from it to the Hanguana Trail\'s boardwalk past a marsh, to a lookout tower and north to Lower Peirce Reservoir, whose boardwalk follows the bank to a fishing jetty and the reservoir park on Old Upper Thomson Road. East of the main road are Upper Thomson station, Thomson Plaza with two arcades crossing in an atrium, Shunfu Mart\'s hawker centre across Bright Hill Drive, the flats of Sin Ming and Shunfu, a community club and the neighbourhood green. The grass stays (principle 28) and the forest floor is leaf litter. All six checkpoints move to the roads that lead to their districts; the practice range moves to the neighbourhood green. Drawn at the sketch and the ground plan, from general knowledge with no reference image captured. What the ground plan cannot show: the awnings, tables and parked cars of the strip, the shops at the foot of each block, the trees, that the forest stands thick everywhere off its trails, and that the reservoir lies half a metre below its bank behind a timber rail. The forest\'s low rise is not in this plan: the district is flat.',
  threads: { sketch: 'upper-thomson-road-and-reservoir-1-sketch', ground: 'upper-thomson-road-and-reservoir-2-ground' },
  sketch: {
    places: [
      { id: 'strip-north-end', name: 'Strip, north end', at: [-4, -89], radius: 6, role: 'spawn', note: 'One team starts here, by Thomson Hills Drive.' },
      { id: 'strip-south-end', name: 'Strip, south end', at: [-4, -4], radius: 6, role: 'spawn', note: 'The other team starts here, by Venus Drive.' },
      { id: 'strip', name: 'Eating strip', at: [8, -66], radius: 10, role: 'objective', note: 'Moves beside the main road. Shophouses, a five-foot way under one awning and parking in front.' },
      { id: 'lane', name: 'Shop lane', at: [-6, -47], radius: 7, role: 'objective', note: 'New. A roofed lane between the two rows, through to the back lane.' },
      { id: 'coffee-shop', name: 'Coffee shop', at: [-5, -14], radius: 8, role: 'objective', note: 'Moves to the Venus Drive corner. Open on two sides.' },
      { id: 'plaza', name: 'Thomson Plaza', at: [100, -56], radius: 20, role: 'objective', note: 'Moves beside the station. Two arcades cross in an atrium.' },
      { id: 'mart', name: 'Shunfu Mart', at: [100, 46], radius: 15, role: 'objective', note: 'The food centre, as a hawker hall under one roof.' },
      { id: 'pavilion', name: 'Windsor Nature Park', at: [-136, 25], radius: 9, role: 'objective', note: 'New. The pavilion at the bend of Venus Drive, where the trails start.' },
      { id: 'marsh', name: 'Hanguana boardwalk', at: [-160, 84], radius: 11, role: 'objective', note: 'New. A timber walk past a marsh pool.' },
      { id: 'tower', name: 'Lookout tower', at: [-216, 104], radius: 7, role: 'objective', note: 'New. A deck over the forest\'s edge, up one stair.' },
      { id: 'boardwalk', name: 'Lower Peirce boardwalk', at: [-178, -108], radius: 11, role: 'objective', note: 'Moves to the reservoir\'s bank, behind a timber rail.' },
      { id: 'jetty', name: 'Fishing jetty', at: [-150, -180], radius: 8, role: 'objective', note: 'New. Out over the water from the reservoir park.' },
      { id: 'reservoir', name: 'Lower Peirce Reservoir', at: [-204, -150], radius: 30, role: 'landmark', note: 'One sheet of water with a curved bank, in the north-west.' },
      { id: 'reservoir-park', name: 'Reservoir park', at: [-113, -190], radius: 10, role: 'landmark', note: 'New. Shelters, a car park and the park\'s sign on Old Upper Thomson Road.' },
      { id: 'bay', name: 'Boardwalk bay', at: [-222, -80], radius: 7, role: 'landmark', note: 'New. A deck out among the reeds.' },
      { id: 'station', name: 'Upper Thomson station', at: [47, -84], radius: 7, role: 'landmark', note: 'Moves to the plaza\'s forecourt.' },
      { id: 'casuarina', name: 'Casuarina Road shops', at: [8, -128], radius: 9, role: 'landmark', note: 'New. The prata row.' },
      { id: 'ridge', name: 'Thomson Ridge shops', at: [-2, 36], radius: 9, role: 'landmark', note: 'New.' },
      { id: 'nursery', name: 'Thomson nursery', at: [-27, 190], radius: 13, role: 'landmark', note: 'New. Plant beds under shade nets.' },
      { id: 'green', name: 'Neighbourhood green', at: [120, 163], radius: 24, role: 'landmark', note: 'The practice range moves here.' },
      { id: 'club', name: 'Community club', at: [218, 133], radius: 11, role: 'landmark', note: 'New.' },
      { id: 'thomson-hills', name: 'Thomson Hills houses', at: [-45, -128], radius: 16, role: 'quarter' },
      { id: 'soo-chow', name: 'Soo Chow Garden houses', at: [-56, -50], radius: 18, role: 'quarter' },
      { id: 'windsor-park', name: 'Windsor Park houses', at: [-58, 72], radius: 24, role: 'quarter' },
      { id: 'sin-ming', name: 'Sin Ming flats', at: [152, -162], radius: 24, role: 'quarter' },
      { id: 'sin-ming-east', name: 'Sin Ming Road flats', at: [218, -48], radius: 16, role: 'quarter' },
      { id: 'shunfu', name: 'Shunfu flats', at: [206, 55], radius: 20, role: 'quarter' },
      { id: 'forest', name: 'The forest', at: [-200, 6], radius: 22, role: 'quarter', note: 'Thick everywhere off its trails.' },
    ],
    links: [
      { from: 'strip-north-end', to: 'strip', kind: 'main' },
      { from: 'strip-south-end', to: 'coffee-shop', kind: 'main' },
      { from: 'coffee-shop', to: 'strip', kind: 'main', via: [[9, -30]] },
      { from: 'strip', to: 'lane', kind: 'main' },
      { from: 'strip-north-end', to: 'lane', kind: 'side', via: [[-19, -70]] },
      { from: 'strip-south-end', to: 'lane', kind: 'side', via: [[-19, -26]] },
      { from: 'strip', to: 'plaza', kind: 'main', via: [[24, -47], [46, -50]] },
      { from: 'station', to: 'plaza', kind: 'side' },
      { from: 'strip', to: 'station', kind: 'side', via: [[24, -74]] },
      { from: 'plaza', to: 'mart', kind: 'main', via: [[100, 4]] },
      { from: 'mart', to: 'ridge', kind: 'side', via: [[28, 36]] },
      { from: 'mart', to: 'shunfu', kind: 'side', via: [[135, 46], [176, 50]] },
      { from: 'mart', to: 'green', kind: 'side', via: [[131, 102]] },
      { from: 'green', to: 'club', kind: 'side' },
      { from: 'plaza', to: 'sin-ming-east', kind: 'side', via: [[165, -44]] },
      { from: 'plaza', to: 'sin-ming', kind: 'side', via: [[120, -100]] },
      { from: 'strip-north-end', to: 'casuarina', kind: 'side', via: [[-7, -100]] },
      { from: 'casuarina', to: 'thomson-hills', kind: 'side' },
      { from: 'casuarina', to: 'reservoir-park', kind: 'main', via: [[0, -158], [-40, -160], [-72, -172]] },
      { from: 'reservoir-park', to: 'jetty', kind: 'main' },
      { from: 'jetty', to: 'boardwalk', kind: 'main', via: [[-147, -146]] },
      { from: 'boardwalk', to: 'bay', kind: 'main', via: [[-198, -75]] },
      { from: 'thomson-hills', to: 'boardwalk', kind: 'side', via: [[-106, -120], [-150, -124]] },
      { from: 'strip-south-end', to: 'soo-chow', kind: 'side', via: [[-40, 4]] },
      { from: 'coffee-shop', to: 'pavilion', kind: 'main', via: [[-58, 2], [-96, 8]] },
      { from: 'soo-chow', to: 'pavilion', kind: 'side', via: [[-96, -50], [-102, 0]] },
      { from: 'pavilion', to: 'marsh', kind: 'main', via: [[-156, 26]] },
      { from: 'pavilion', to: 'forest', kind: 'main', via: [[-176, 34]] },
      { from: 'forest', to: 'boardwalk', kind: 'main', via: [[-172, -40], [-190, -60]] },
      { from: 'forest', to: 'bay', kind: 'side', via: [[-244, 60], [-247, -24]] },
      { from: 'marsh', to: 'tower', kind: 'side', via: [[-186, 70]] },
      { from: 'marsh', to: 'windsor-park', kind: 'side', via: [[-152, 132], [-105, 122]] },
      { from: 'windsor-park', to: 'ridge', kind: 'side', via: [[-16, 40]] },
      { from: 'windsor-park', to: 'nursery', kind: 'side', via: [[-48, 152]] },
      { from: 'ridge', to: 'strip-south-end', kind: 'side', via: [[-17, 8]] },
    ],
  },

  ground: {
    areas: [
      // The district is grass from edge to edge and stays so (principle 28): roads, squares and blocks sit on it.
      { id: 'lawns', kind: 'planting', smooth: false, outline: box(-259, -219, 259, 219) },
      { id: 'forest-floor', kind: 'planting', name: 'The forest', smooth: false, outline: [[-259, -219], [-103, -219], [-101, -196], [-86, -176], [-101, -146], [-98, -122], [-90, -108], [-90, -4], [-106, -1], [-126, 24], [-129, 70], [-117, 112], [-92, 143], [-64, 158], [-92, 177], [-121, 201], [-128, 219], [-259, 219]] },
      { id: 'neighbourhood-green', kind: 'planting', name: 'Neighbourhood green', smooth: false, outline: box(62, 120, 178, 206) },
      { id: 'reservoir-park-lawn', kind: 'planting', name: 'Lower Peirce Reservoir Park', smooth: false, outline: box(-128, -214, -99, -160) },
      { id: 'nursery-yard', kind: 'pavement', name: 'Thomson nursery', smooth: false, outline: box(-60, 169, 6, 210) },
      { id: 'strip-parking', kind: 'pavement', name: 'Strip parking', smooth: false, outline: box(6.5, -86, 12, -24) },
      { id: 'ridge-parking', kind: 'pavement', smooth: false, outline: box(10.5, 18, 15.5, 54) },
      { id: 'strip-five-foot-way', kind: 'plaza', name: 'Eating strip', smooth: false, outline: [[2, -88], [6.5, -88], [6.5, -6], [2, -6]] },
      { id: 'shop-lane-floor', kind: 'plaza', name: 'Shop lane', smooth: false, outline: [[-16, -52], [2, -52], [2, -42], [-16, -42]] },
      { id: 'coffee-shop-floor', kind: 'plaza', name: 'Coffee shop', smooth: false, outline: [[-16, -22], [6.5, -22], [6.5, -5], [-16, -5]] },
      { id: 'casuarina-five-foot-way', kind: 'plaza', name: 'Casuarina Road shops', smooth: false, outline: [[16, -146], [20.5, -146], [20.5, -110], [16, -110]] },
      { id: 'ridge-five-foot-way', kind: 'plaza', name: 'Thomson Ridge shops', smooth: false, outline: [[6, 14], [10.5, 14], [10.5, 58], [6, 58]] },
      { id: 'plaza-forecourt', kind: 'plaza', name: 'Thomson Plaza forecourt', smooth: false, outline: [[36, -92], [62, -92], [62, -8], [36, -8]] },
      { id: 'plaza-floor', kind: 'plaza', name: 'Thomson Plaza', smooth: false, outline: [[62, -86], [140, -86], [140, -8], [62, -8]] },
      { id: 'plaza-loading', kind: 'pavement', name: 'Loading bay', smooth: false, outline: [[140, -84], [156, -84], [156, -30], [140, -30]] },
      { id: 'hawker-floor', kind: 'plaza', name: 'Shunfu Mart', smooth: false, outline: [[44, 20], [136, 20], [136, 72], [44, 72]] },
      { id: 'club-court', kind: 'plaza', name: 'Thomson Community Club', smooth: false, outline: [[188, 114], [248, 114], [248, 150], [188, 150]] },
      { id: 'pavilion-court', kind: 'plaza', name: 'Windsor Nature Park', smooth: false, outline: [[-147, 14], [-124, 14], [-124, 40], [-147, 40]] },
      { id: 'reservoir-park-court', kind: 'plaza', name: 'Lower Peirce Reservoir Park', smooth: false, outline: [[-124, -204], [-102, -204], [-102, -182], [-124, -182]] },
      { id: 'tower-court', kind: 'plaza', smooth: false, outline: [[-225, 97], [-196, 97], [-196, 111], [-225, 111]] },
      ...COURTS.map(([x, z], i) => ({ id: `court-${i + 1}`, kind: 'plaza' as const, smooth: false, outline: box(x - 9, z - 7, x + 9, z + 7) })),
      { id: 'reservoir-water', kind: 'water', name: 'Lower Peirce Reservoir', smooth: false, outline: [[-134, -196], [-134.4, -188.1], [-136.9, -178.7], [-140, -170], [-143.4, -162.7], [-147.5, -156.1], [-152, -150], [-157.2, -144.4], [-162.8, -139.3], [-168, -134], [-172.4, -128.2], [-176.3, -122.2], [-180, -116], [-183.3, -109.3], [-186.4, -102.4], [-190, -96], [-194.2, -90.1], [-198.9, -84.7], [-204, -80], [-209.7, -75.8], [-215.9, -72.2], [-222, -70], [-228.3, -69.3], [-234.6, -69.9], [-240, -72], [-244.2, -76], [-247.6, -81.6], [-250, -88], [-251.6, -95.4], [-252.2, -103.7], [-252, -112], [-250.2, -120], [-247.6, -128], [-246, -136], [-246.8, -143.9], [-248.7, -151.9], [-250, -160], [-250.1, -168.8], [-249.6, -177.9], [-248, -186], [-245.1, -193], [-241.1, -199.2], [-236, -204], [-229.6, -207.3], [-222, -209.2], [-214, -210], [-205.6, -209.1], [-196.7, -207.1], [-188, -206], [-179.6, -207], [-171.5, -208.8], [-164, -210], [-157.3, -210.1], [-151.3, -209.6], [-146, -208], [-140.9, -205.3], [-136.4, -201.4]] },
      { id: 'marsh-pool', kind: 'water', name: 'Marsh pool', smooth: false, outline: [[-159, 86], [-158.8, 88.2], [-161.9, 89.8], [-163.2, 91.8], [-166.4, 93], [-169.4, 92], [-173, 91.2], [-174.6, 90.5], [-176, 88.3], [-178, 86], [-175.6, 83.8], [-175, 81.4], [-172.8, 80.4], [-169.4, 80.2], [-166.3, 79.4], [-163.5, 79.8], [-161.8, 82], [-158.5, 84]] },
    ],
    streets: [
      { id: 'upper-thomson-road', name: 'Upper Thomson Road', kind: 'road', width: 12, path: [[46, -224], [42, -196], [34, -150], [26, -100], [22, -50], [24, 0], [30, 50], [36, 100], [34, 150], [26, 196], [22, 224]] },
      { id: 'old-upper-thomson-road', name: 'Old Upper Thomson Road', kind: 'road', width: 7, path: [[34, -150], [0, -158], [-40, -160], [-72, -172], [-86, -194], [-90, -218], [-92, -224]] },
      { id: 'sin-ming-avenue', name: 'Sin Ming Avenue', kind: 'road', width: 10, path: [[26, -100], [70, -106], [120, -100], [170, -104], [220, -98], [264, -96]] },
      { id: 'bright-hill-drive', name: 'Bright Hill Drive', kind: 'road', width: 8, path: [[24, 0], [70, 6], [120, 2], [170, 8], [220, 4], [264, 6]] },
      { id: 'shunfu-road', name: 'Shunfu Road', kind: 'road', width: 7, path: [[36, 100], [80, 96], [130, 102], [180, 98], [230, 102], [264, 100]] },
      { id: 'sin-ming-road', name: 'Sin Ming Road', kind: 'road', width: 7, path: [[170, -104], [164, -60], [168, -24], [170, 8], [176, 50], [180, 98]] },
      { id: 'lornie-road', name: 'Lornie Road', kind: 'road', width: 10, path: [[34, 150], [-6, 150], [-48, 152], [-88, 168], [-112, 196], [-120, 224]] },
      { id: 'thomson-hills-drive', name: 'Thomson Hills Drive', kind: 'road', width: 6, path: [[26, -100], [-14, -94], [-52, -100], [-84, -116], [-92, -144], [-72, -172]] },
      { id: 'soo-chow-garden-road', name: 'Soo Chow Garden Road', kind: 'road', width: 6, path: [[-52, -100], [-58, -70], [-54, -36], [-58, 2]] },
      { id: 'venus-drive', name: 'Venus Drive', kind: 'road', width: 7, path: [[24, 0], [-20, 8], [-58, 2], [-96, 8], [-116, 30], [-120, 70], [-108, 110], [-80, 140], [-48, 152]] },
      { id: 'windsor-park-road', name: 'Windsor Park Road', kind: 'road', width: 6, path: [[-58, 2], [-62, 40], [-56, 80], [-50, 118], [-48, 152]] },
      { id: 'shop-back-lane', name: 'Back lane', kind: 'walk', width: 4, path: [[-18, -89], [-19, -50], [-18, -5]] },
      { id: 'shop-lane', name: 'Shop lane', kind: 'walk', width: 5, smooth: false, path: [[-18, -47], [13, -47]] },
      { id: 'casuarina-back-lane', kind: 'walk', width: 3, smooth: false, path: [[-7, -103], [-7, -150]] },
      { id: 'ridge-back-lane', kind: 'walk', width: 3, path: [[-16, 13], [-17, 36], [-15, 62]] },
      { id: 'windsor-park-walk-north', name: 'Windsor Park', kind: 'walk', width: 3, smooth: false, path: [[-15, 62], [-14, 82]] },
      { id: 'windsor-park-walk-south', name: 'Windsor Park', kind: 'walk', width: 3, path: [[-14, 102], [-12, 120], [-10, 141]] },
      { id: 'sin-ming-linkway', kind: 'walk', width: 3, path: [[120, -113], [124, -150], [146, -172], [150, -204]] },
      { id: 'sin-ming-east-walk', kind: 'walk', width: 3, path: [[184, -88], [188, -50], [186, -10]] },
      { id: 'shunfu-linkway', kind: 'walk', width: 3, path: [[135, 14], [136, 46], [135, 74], [130, 92]] },
      { id: 'shunfu-east-walk', kind: 'walk', width: 3, path: [[192, 15], [193, 54], [192, 93]] },
      { id: 'green-west-walk', kind: 'walk', width: 3, path: [[53, 112], [55, 160], [50, 204]] },
      { id: 'green-north-walk', kind: 'walk', width: 3, path: [[53, 112], [120, 114], [186, 113]] },
      { id: 'venus-trail', name: 'Venus Loop', kind: 'walk', width: 3, path: [[-146, 27], [-156, 26], [-176, 34], [-200, 28], [-226, 40], [-244, 60]] },
      { id: 'squirrel-trail', name: 'Squirrel Trail', kind: 'walk', width: 3, path: [[-176, 34], [-186, 70], [-178, 108], [-152, 132], [-126, 138], [-105, 122]] },
      { id: 'hanguana-boardwalk', name: 'Hanguana Trail boardwalk', kind: 'walk', width: 3, path: [[-156, 26], [-158, 60], [-151, 98], [-152, 132]] },
      { id: 'tower-trail', kind: 'walk', width: 3, path: [[-186, 70], [-192, 92], [-198, 104]] },
      { id: 'peirce-trail', name: 'Peirce Track', kind: 'walk', width: 3, path: [[-156, 26], [-158, -10], [-172, -40], [-190, -60], [-198, -75]] },
      { id: 'forest-edge-trail', kind: 'walk', width: 3, path: [[-102, 0], [-96, -50], [-100, -100], [-106, -120]] },
      { id: 'casuarina-trail', name: 'Casuarina Track', kind: 'walk', width: 3, path: [[-91, -118], [-106, -120], [-130, -116], [-150, -124], [-162, -129]] },
      { id: 'west-trail', kind: 'walk', width: 3, path: [[-238, -61], [-247, -24], [-243, 16], [-244, 60]] },
      { id: 'reservoir-boardwalk', name: 'Lower Peirce boardwalk', kind: 'walk', width: 3, path: [[-122, -200], [-128, -186], [-135, -166], [-147, -146], [-162, -129], [-174, -112], [-184, -92], [-198, -75], [-218, -63], [-238, -61]] },
      { id: 'park-walk', kind: 'walk', width: 3, path: [[-94, -190], [-110, -188], [-124, -184], [-133, -180]] },
      { id: 'deck-jetty', name: 'Fishing jetty', kind: 'bridge', width: 6, deck: 0.1, smooth: false, path: [[-164, -180], [-134, -180]] },
      { id: 'deck-bay', name: 'Boardwalk bay', kind: 'bridge', width: 6, deck: 0.1, smooth: false, path: [[-222, -94], [-222, -66]] },
    ],
    blocks: [
      { id: 'shops-strip-north-building', name: 'Upper Thomson Road shophouses', smooth: false, height: 11, outline: box(-14, -86, 2, -52) },
      { id: 'shops-strip-south-building', name: 'Upper Thomson Road shophouses', smooth: false, height: 11, outline: box(-14, -42, 2, -22) },
      { id: 'shops-casuarina-building', name: 'Casuarina Road shophouses', smooth: false, height: 11, outline: box(0, -144, 16, -112) },
      { id: 'shops-ridge-building', name: 'Thomson Ridge shophouses', smooth: false, height: 11, outline: box(-10, 16, 6, 56) },
      { id: 'coffee-shop-building', name: 'Coffee shop', smooth: false, height: 7, outline: box(-14, -21, 4, -7) },
      { id: 'station-building', name: 'Upper Thomson station', smooth: false, height: 5, outline: box(40, -90, 54, -79) },
      { id: 'plaza-building', name: 'Thomson Plaza', smooth: false, height: 21, outline: box(62, -84, 138, -28) },
      { id: 'hawker-building', name: 'Shunfu Mart', smooth: false, height: 8, base: 6, outline: box(68, 28, 132, 64) },
      { id: 'club-building', name: 'Thomson Community Club', smooth: false, height: 12, outline: box(192, 120, 244, 146) },
      { id: 'nursery-building', name: 'Thomson nursery', smooth: false, height: 4, outline: box(-60, 169, 6, 210) },
      { id: 'pavilion-building', name: 'Windsor Nature Park pavilion', smooth: false, height: 5, outline: box(-143, 19, -130, 31) },
      { id: 'tower-building', name: 'Lookout tower', smooth: false, height: 9, outline: box(-222.2, 99.8, -213.8, 108.2) },
      { id: 'shop-lane-roof', name: 'Shop lane', smooth: false, height: 1, base: 4, outline: box(-14, -52, 2, -42) },
      ...HOUSES.map((h, i): PlanBlock => ({ id: `house-${i + 1}`, smooth: false, height: 9, outline: house(h) })),
      ...SLABS.map(([id, x, z, length, depth, turn, height]): PlanBlock => ({ id, smooth: false, height: height + 3.4, outline: slab(x, z, length, depth, turn) })),
    ],
  },
};
