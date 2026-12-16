/** Tampines redrawn as the town it is: the Round Market in a ring of shop rows, Our Tampines Hub with its field and
 * track, Tampines Central Park and its fruit playgrounds to the north, and south of Tampines Avenue 5 a town centre
 * of three malls round the bus interchange and the station, with the railway viaduct across the whole map. Blocks of
 * flats stand round courts in nine precincts, the old quarry is a rounded lake in the north-east and the Eco Green a
 * grassland in the south-west. A proposal at the sketch and the ground plan, drawn together (LEVEL-DESIGN principle
 * 34). The owner approved the build in advance on 2026-12-16, so this file stays the proposal and the built ground is
 * a copy in src/game/tampines-layout.ts; docs/TAMPINES.md lists where the build departs from this drawing. Drawn from
 * general knowledge of the town, with no reference image captured.
 *
 * The district as it stood was three straight roads crossing three inside a square ring road. The market, the Hub,
 * three identical grey malls and three pairs of slabs each sat alone in the middle of a square of lawn, the pond was
 * a rectangle, and the north and south thirds of the map were empty. The market and the Hub keep their places; the
 * Hub is not touched at all, because its two reviewed features are on it. */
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
  ['p1-north', -204, -72, 62, 13, 4, 40, 'Street 81 blocks'], ['p1-west', -238, -36, 46, 13, 88, 44], ['p1-south', -202, -2, 58, 13, -5, 37], ['p1-east', -170, -38, 40, 13, 96, 47],
  ['p2-north', -214, 60, 54, 13, -6, 40, 'Street 12 blocks'], ['p2-south', -186, 84, 56, 13, 5, 44],
  ['p3-north', -88, 52, 60, 13, 3, 44, 'Street 21 blocks'], ['p3-east', -50, 74, 34, 13, 92, 37], ['p3-west', -122, 76, 32, 13, 84, 40],
  ['p4-north', -82, 120, 52, 13, -3, 37, 'Street 22 blocks'], ['p4-west', -108, 158, 44, 13, 88, 47], ['p4-south', -80, 196, 56, 13, 4, 40], ['p4-east', -54, 158, 40, 13, 94, 44],
  ['p5-north', 156, -70, 50, 13, 12, 44, 'Tampines East blocks'], ['p5-east', 222, -28, 40, 13, 96, 40], ['p5-south', 176, -14, 56, 13, -4, 37], ['p5-west', 136, -34, 36, 13, 88, 47],
  ['p6-north', 232, 36, 40, 13, -4, 40, 'Street 42 blocks'], ['p6-south', 232, 72, 36, 13, 92, 44],
  ['p7-north', 230, 124, 44, 13, 5, 37, 'Street 45 blocks'], ['p7-east', 238, 168, 44, 13, 90, 47], ['p7-south', 150, 197, 60, 13, -3, 40], ['p7-west', 60, 198, 64, 13, 2, 44],
  ['p8-north', -204, -196, 62, 13, -3, 44, 'Tampines North blocks'], ['p8-west', -240, -158, 44, 13, 88, 40], ['p8-south', -200, -124, 56, 13, 5, 47], ['p8-east', -166, -160, 40, 13, 95, 37],
  ['p9-north', -72, -194, 56, 13, 3, 40, 'Street 83 blocks'], ['p9-east', -50, -148, 44, 13, 86, 44], ['p9-south', -104, -124, 52, 13, -4, 37],
];
const LAKE: PlanPoint[] = [[152, -168], [162, -190], [186, -202], [214, -200], [238, -184], [246, -158], [238, -132], [214, -118], [184, -120], [160, -134], [150, -150]];

export const TAMPINES_TOWN_PLAN: LevelPlan = {
  id: 'town', district: 'tampines', drawn: '2026-12-16',
  title: 'A town round its market, its Hub and its three malls',
  summary: 'Today Tampines is a square grid of straight roads with one thing in the middle of each square: the market, the Hub, three grey malls, a few slabs, a rectangle of water. The north and the south of the map are empty. This keeps the Round Market and Our Tampines Hub where they stand, puts shop rows round the market and a field and track in the Hub, lays Tampines Central Park with its fruit playgrounds north of the Hub, and builds a town centre south of Avenue 5: Century Square, the bus interchange and Tampines Mall round a square, the station under the railway viaduct, Tampines 1 and two office towers beyond it. The roads bend. Flats stand round courts in nine precincts with covered walks between them, the quarry becomes a rounded lake in the north-east and the Eco Green takes the south-west with the practice range. The grass stays. What the ground plan cannot show is the void decks, the stalls and the playgrounds.',
  threads: { sketch: 'tampines-town-1-sketch', ground: 'tampines-town-2-ground' },
  sketch: {
    places: [
      { id: 'north-blocks', name: 'Tampines North blocks', at: [-204, -160], radius: 20, role: 'spawn', note: 'One team starts here, in a court of flats north of Street 82.' },
      { id: 'street-45', name: 'Street 45 blocks', at: [226, 150], radius: 18, role: 'spawn', note: 'The other team starts here, among the flats south-east of the town centre.' },
      { id: 'round-market', name: 'Round Market', at: [-80, -40], radius: 20, role: 'objective', note: 'Stays where it is. Four ways are opened into it, tables go inside, and rows of shops stand on three sides with a car park on the fourth.' },
      { id: 'hub', name: 'Our Tampines Hub', at: [55, -40], radius: 22, role: 'objective', note: 'Stays exactly as it stands. Its court is marked out as the field and running track.' },
      { id: 'town-square', name: 'Town square', at: [90, 79], radius: 15, role: 'objective', note: 'New. The paved square between Century Square, the interchange, Tampines Mall and the station, with kiosks and planters.' },
      { id: 'interchange', name: 'Bus interchange', at: [94, 50], radius: 13, role: 'landmark', note: 'A roofed hall of bus bays on Avenue 5, across the road from the Hub.' },
      { id: 'station', name: 'Tampines station', at: [80, 100], radius: 12, role: 'landmark', note: 'New. The station under the viaduct, which runs straight across the map from west to east.' },
      { id: 'century-square', name: 'Century Square', at: [21, 62], radius: 14, role: 'landmark' },
      { id: 'tampines-mall', name: 'Tampines Mall', at: [158, 64], radius: 15, role: 'landmark' },
      { id: 'tampines-1', name: 'Tampines 1', at: [41, 138], radius: 14, role: 'landmark', note: 'South of the station, with the office towers beside it.' },
      { id: 'fruit-playground', name: 'Fruit playgrounds', at: [50, -165], radius: 13, role: 'landmark', note: 'The watermelon and mangosteen playgrounds in the middle of Central Park.' },
      { id: 'car-park', name: 'Multi-storey car park', at: [-122, -176], radius: 13, role: 'landmark', note: 'A car park with a garden on its roof, among the northern flats.' },
      { id: 'central-park', name: 'Tampines Central Park', at: [50, -160], radius: 34, role: 'quarter', note: 'Lawns, rain trees and a path that loops round the playgrounds, with a way across Street 82 to the Hub.' },
      { id: 'quarry', name: 'Tampines Quarry', at: [198, -160], radius: 34, role: 'quarter', note: 'The old sand quarry as a lake with a rounded bank and a track round it. Today it is a rectangle in the east.' },
      { id: 'eco-green', name: 'Tampines Eco Green', at: [-196, 160], radius: 34, role: 'quarter', note: 'Rough grassland with a trail. The practice range stays on it.' },
      { id: 'street-81', name: 'Street 81 blocks', at: [-204, -38], radius: 24, role: 'quarter', note: 'Four blocks round a court with a playground, a fitness corner and a covered walk.' },
      { id: 'street-21', name: 'Street 21 blocks', at: [-140, 70], radius: 26, role: 'quarter', note: 'Flats between Avenue 5 and the viaduct, west of the town centre.' },
      { id: 'street-22', name: 'Street 22 blocks', at: [-80, 158], radius: 24, role: 'quarter' },
      { id: 'tampines-east', name: 'Tampines East blocks', at: [180, -40], radius: 26, role: 'quarter', note: 'Four blocks round a court by the Changi checkpoint.' },
      { id: 'north-centre', name: 'Street 83 blocks', at: [-80, -160], radius: 20, role: 'quarter' },
    ],
    links: [
      { from: 'north-blocks', to: 'north-centre', kind: 'main', via: [[-146, -150]] },
      { from: 'north-blocks', to: 'street-81', kind: 'main', via: [[-212, -100]] },
      { from: 'street-81', to: 'round-market', kind: 'main', via: [[-150, -30]] },
      { from: 'round-market', to: 'hub', kind: 'main', via: [[-18, -20]] },
      { from: 'hub', to: 'interchange', kind: 'main', via: [[56, 24]] },
      { from: 'interchange', to: 'town-square', kind: 'main' },
      { from: 'town-square', to: 'station', kind: 'main' },
      { from: 'station', to: 'tampines-1', kind: 'main', via: [[76, 118]] },
      { from: 'town-square', to: 'tampines-mall', kind: 'main' },
      { from: 'town-square', to: 'century-square', kind: 'main' },
      { from: 'tampines-mall', to: 'street-45', kind: 'main', via: [[200, 104]] },
      { from: 'tampines-1', to: 'street-45', kind: 'main', via: [[130, 170]] },
      { from: 'hub', to: 'central-park', kind: 'main', via: [[55, -104]] },
      { from: 'central-park', to: 'quarry', kind: 'side', via: [[124, -150]] },
      { from: 'central-park', to: 'north-centre', kind: 'side', via: [[-22, -150]] },
      { from: 'car-park', to: 'north-centre', kind: 'side' },
      { from: 'hub', to: 'tampines-east', kind: 'side', via: [[114, -44]] },
      { from: 'tampines-east', to: 'quarry', kind: 'side', via: [[184, -92]] },
      { from: 'tampines-east', to: 'tampines-mall', kind: 'side', via: [[190, 8]] },
      { from: 'round-market', to: 'street-21', kind: 'side', via: [[-112, 28]] },
      { from: 'street-21', to: 'eco-green', kind: 'side', via: [[-170, 104]] },
      { from: 'street-21', to: 'century-square', kind: 'side', via: [[-30, 62]] },
      { from: 'street-21', to: 'street-22', kind: 'side', via: [[-100, 104]] },
      { from: 'street-22', to: 'tampines-1', kind: 'side', via: [[-34, 146]] },
      { from: 'eco-green', to: 'street-22', kind: 'side', via: [[-130, 172]] },
    ],
  },
  ground: {
    areas: [
      // The town is grass from edge to edge and stays so (principle 28): roads, squares and blocks sit on it.
      { id: 'lawns', kind: 'planting', smooth: false, outline: box(-260, -215, 260, 215) },
      { id: 'central-park-lawn', kind: 'planting', name: 'Tampines Central Park', outline: [[-6, -206], [40, -211], [90, -207], [108, -180], [104, -140], [98, -121], [50, -117], [0, -119], [-8, -150]] },
      { id: 'eco-green-grass', kind: 'planting', name: 'Tampines Eco Green', outline: [[-252, 114], [-200, 111], [-150, 114], [-143, 140], [-142, 180], [-146, 207], [-200, 211], [-252, 207]] },
      { id: 'quarry-bank', kind: 'planting', name: 'Tampines Quarry', outline: [[140, -170], [154, -200], [186, -212], [218, -210], [248, -192], [256, -158], [248, -124], [216, -108], [180, -110], [150, -126], [138, -150]] },
      { id: 'field', kind: 'planting', name: 'Field and track', smooth: false, outline: box(26, -61.5, 84, -18.5) },
      { id: 'hub-ground', kind: 'plaza', name: 'Our Tampines Hub', smooth: false, outline: box(4, -87, 102, 10) },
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
      { id: 'playground-sand', kind: 'plaza', name: 'Fruit playgrounds', outline: ring(50, -165, 17, 12) },
      { id: 'car-park-apron', kind: 'plaza', smooth: false, outline: box(-144, -204, -100, -148) },
      ...([[-190, -38], [-234, 82], [-101, 78], [-91, 158], [196, -38], [-188, -160], [-69, -160], [216, 60], [214, 158]] as const).map(([x, z], i) => ({ id: `court-${i + 1}`, kind: 'plaza' as const, smooth: false, outline: box(x - 9, z - 7, x + 9, z + 7) })),
      { id: 'quarry-lake', kind: 'water', name: 'Quarry lake', outline: LAKE },
    ],
    streets: [
      { id: 'avenue-5', name: 'Tampines Avenue 5', kind: 'road', width: 10, path: [[-260, 44], [-215, 38], [-170, 30], [-125, 28], [-80, 30], [-35, 26], [10, 22], [55, 23], [105, 22], [150, 14], [195, 8], [235, 10], [260, 14]] },
      { id: 'street-82', name: 'Tampines Street 82', kind: 'road', width: 8, path: [[-260, -100], [-235, -100], [-215, -104], [-170, -98], [-125, -94], [-80, -96], [-35, -102], [10, -106], [55, -108], [105, -104], [150, -96], [190, -80], [223, -62], [235, -60], [260, -58]] },
      { id: 'avenue-4', name: 'Tampines Avenue 4', kind: 'road', width: 10, path: [[-30, -220], [-28, -170], [-20, -130], [-18, -100], [-17, -60], [-17, -20], [-16, 10], [-18, 26], [-24, 60], [-34, 100], [-36, 140], [-30, 180], [-28, 220]] },
      { id: 'street-83', name: 'Tampines Street 83', kind: 'road', width: 8, path: [[124, -220], [122, -170], [116, -130], [114, -104], [113, -60], [114, -20], [112, 21]] },
      { id: 'central-1', name: 'Tampines Central 1', kind: 'road', width: 8, path: [[-35, 148], [0, 166], [50, 172], [100, 170], [150, 166], [184, 150], [196, 110], [198, 70], [196, 30], [195, 8]] },
      { id: 'street-11', name: 'Tampines Street 11', kind: 'road', width: 8, path: [[-150, -96], [-148, -60], [-150, -20], [-154, 10], [-152, 29], [-146, 60], [-136, 100], [-128, 140], [-126, 180], [-128, 220]] },
      { id: 'viaduct', name: 'MRT viaduct', kind: 'bridge', width: 12, deck: 10, smooth: false, path: [[-260, 100], [260, 100]] },
      { id: 'park-connector', name: 'Park connector', kind: 'walk', width: 3, path: [[-252, 109], [-180, 108], [-100, 109.5], [-20, 108.5], [0, 109]] },
      { id: 'town-spine', name: 'Tampines Central walk', kind: 'walk', width: 5, path: [[55, 10], [54, 36], [56, 66], [62, 90], [78, 112], [80, 140], [84, 166]] },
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
    ],
    blocks: [
      { id: 'hub-block', name: 'Our Tampines Hub', keep: true, smooth: false, height: 34, outline: box(10, -81, 100, 1) },
      { id: 'market-drum', name: 'Round Market', keep: true, smooth: false, height: 10, outline: ring(-80, -40, 29) },
      { id: 'market-row-west', name: 'Shop row', smooth: false, height: 10, outline: box(-137, -66, -125, -14) },
      { id: 'market-row-south', smooth: false, height: 10, outline: box(-112, 4, -48, 16) },
      { id: 'market-row-east', name: 'Coffee shop', smooth: false, height: 10, outline: box(-43, -62, -31, -18) },
      { id: 'century-square-block', name: 'Century Square', smooth: false, height: 26, outline: box(-4, 40, 46, 84) },
      { id: 'interchange-hall', name: 'Bus interchange', smooth: false, height: 9, outline: box(64, 34, 124, 66) },
      { id: 'tampines-mall-block', name: 'Tampines Mall', smooth: false, height: 28, outline: box(134, 38, 182, 90) },
      { id: 'station-roof', name: 'Tampines station', smooth: false, height: 17, outline: box(48, 90, 112, 110) },
      { id: 'tampines-1-block', name: 'Tampines 1', smooth: false, height: 24, outline: box(14, 116, 68, 160) },
      { id: 'office-tower-west', name: 'Office towers', smooth: false, height: 60, outline: box(92, 118, 120, 150) },
      { id: 'office-tower-east', smooth: false, height: 46, outline: box(136, 114, 170, 144) },
      { id: 'car-park-block', name: 'Multi-storey car park', smooth: false, height: 13, outline: box(-140, -200, -104, -152) },
      { id: 'park-pavilion', name: 'Pavilion', smooth: false, height: 5, outline: box(14, -152, 30, -142) },
      ...SLABS.map(([id, x, z, length, depth, turn, height, name]): PlanBlock => ({ id, ...(name ? { name } : {}), smooth: false, height: height + 6.4, outline: slab(x, z, length, depth, turn) })),
    ],
  },
};
