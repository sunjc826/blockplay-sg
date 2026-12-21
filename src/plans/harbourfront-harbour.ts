/** HarbourFront redrawn as the harbour under Mount Faber: Telok Blangah Road across the middle with the West Coast
 * Highway on its viaduct beside it; south of it, from the west, Keppel Bay's marina under the Reflections towers,
 * the HarbourFront towers with the cable car's station, HarbourFront Centre and the cruise centre on a straight quay
 * with a liner alongside, VivoCity with its promenade, the Sentosa Boardwalk setting off across the water, St James
 * Power Station and Keppel wharf with its gantries; north of it Mount Faber's shoulder, the flats of Telok Blangah,
 * Seah Im Food Centre, the bus interchange and Keppel Distripark, on streets that bend. A proposal at the sketch and
 * the ground plan, drawn together (LEVEL-DESIGN principle 34). The owner approved the build in advance on 2026-12-16
 * ("they are sufficient for an end to end improvement without my intervention") and asked on 2026-12-21 and 22 to go
 * on with the next maps, so this file stays the proposal and the built ground is a copy in
 * src/game/harbourfront-layout.ts; docs/HARBOURFRONT.md lists where the build departs from this drawing. Drawn from
 * general knowledge of the place, with no reference image captured.
 *
 * The district as it stood was three straight roads crossing three inside a ring road. The harbour was one rectangle
 * of water, the mall and the cruise hall were two boxes side by side on a lawn, the cable car ran down the middle of
 * the map between them, and the north half was three sheds in a row. North was already up, and Mount Faber's
 * shoulder with its stair, the Queenstown checkpoint and the Sentosa Boardwalk's crossing keep their places. */
import type { LevelPlan, PlanBlock, PlanPoint } from '../game/level-plan';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** A slab block by its middle, length, depth, and a turn in degrees, so blocks need not sit square. */
const slab = (x: number, z: number, length: number, depth: number, turn = 0): PlanPoint[] => {
  const c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180);
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => { const dx = a * length / 2, dz = b * depth / 2; return [Math.round((x + dx * c - dz * s) * 10) / 10, Math.round((z + dx * s + dz * c) * 10) / 10] as const; });
};

/** The flats: id, middle, length, depth, turn, height over the void deck. */
const SLABS: readonly (readonly [string, number, number, number, number, number, number])[] = [
  ['th-a', -222, -198, 44, 13, 3, 36],
  ['th-b', -108, -197, 44, 13, 2, 39],
  ['th-c', -54, -200, 36, 13, 6, 45],
  ['tw-a', -130, -68, 38, 13, 88, 30],
  ['tw-b', -132, -120, 36, 13, 94, 33],
  ['td-a', -42, -68, 44, 13, -4, 39],
  ['td-b', -52, -116, 40, 13, 8, 42],
  ['td-c', -34, -146, 40, 13, -6, 36],
  ['td-d', 2, -116, 32, 13, 84, 42],
  ['bp-a', 42, -192, 40, 13, -6, 42],
  ['bp-b', 104, -158, 44, 13, 5, 39],
  ['bp-c', 158, -170, 40, 13, -8, 45],
  ['bp-d', 212, -152, 40, 13, 3, 36],
  ['bp-e', 234, -192, 34, 13, 90, 39],
];
/** The harbour from the top of its banks, as far as the district's south edge. */
const HARBOUR: PlanPoint[] = [[-216.1, 210.9], [-216, 200], [-215.8, 189.9], [-215.4, 179.8], [-215.1, 169.7], [-215, 160], [-215.2, 150.3], [-215.6, 140.5], [-215.9, 131.5], [-216, 124], [-215.9, 118.4], [-215.6, 114.3], [-215, 111], [-214, 108], [-212.6, 105.3], [-210.7, 103.1], [-208.6, 101.4], [-206, 100], [-202.9, 99], [-199.4, 98.4], [-195.6, 98.1], [-192, 98], [-188.4, 98.1], [-184.6, 98.4], [-181.1, 99], [-178, 100], [-175.4, 101.4], [-173.2, 103.3], [-171.4, 105.4], [-170, 108], [-169.1, 111.2], [-168.7, 114.9], [-168.4, 118.7], [-168, 122], [-167.5, 124.7], [-167.1, 127.1], [-166.3, 129.2], [-165, 131], [-162.9, 132.5], [-160.2, 133.6], [-157.1, 134.5], [-154, 135], [-151.3, 135.1], [-148.8, 134.8], [-145.4, 134.3], [-140, 134], [-132.1, 133.9], [-122.2, 133.9], [-111.3, 134], [-100, 134], [-88.1, 134], [-75.4, 134], [-62.5, 134], [-50, 134], [-37.5, 134], [-24.7, 133.9], [-13.2, 133.9], [-4, 134], [1.7, 134.1], [4.9, 134.3], [7.1, 134.5], [10, 135], [13.5, 135.8], [17, 136.9], [21, 138], [26, 139], [32.5, 140], [40.1, 140.9], [48.2, 141.7], [56, 142], [63.9, 141.7], [72.1, 141], [79.7, 140], [86, 139], [90.5, 137.9], [93.8, 136.6], [96.4, 135.4], [99, 134.5], [101.7, 134.1], [104.2, 134], [106.6, 134.1], [109, 134], [111.5, 133.9], [114.1, 133.8], [116.6, 133.5], [119, 133], [121.3, 132.1], [123.4, 130.8], [125.6, 129.5], [128, 128.5], [130.8, 127.8], [133.9, 127.3], [137, 127], [140, 127], [143, 127.3], [145.9, 127.9], [148.7, 128.8], [151, 130], [152.8, 131.5], [154.1, 133.3], [155.2, 135.5], [156, 138], [156.6, 140.3], [156.8, 142.5], [156.9, 146], [157, 152], [157.1, 161.8], [157.1, 174.4], [157, 187.8], [157, 200], [157, 211.5], [157, 219], [-216, 219]];
const COURTS: readonly PlanPoint[] = [[-18, -90], [62, -156], [-164, -190]];

export const HARBOURFRONT_HARBOUR_PLAN: LevelPlan = {
  id: 'harbour', district: 'harbourfront', drawn: '2026-12-22',
  title: 'One curved harbour shore from Keppel Bay to the wharf, with the town behind it under Mount Faber',
  summary: 'Today HarbourFront is three straight roads crossing three inside a ring road. The harbour is one rectangle of water, VivoCity and the cruise hall are two boxes side by side on a lawn, the cable car runs down the middle of the map and the north half is three sheds in a row. This gives the harbour one shore from edge to edge: Keppel Bay\'s marina cuts in under the Reflections towers in the west, the ferry terminal and the cruise centre stand on a straight quay with the liner alongside, the promenade swells out in front of VivoCity, the Sentosa Boardwalk sets off from its east end, and beyond St James Power Station is Keppel wharf with its two gantries over a container ship. Telok Blangah Road bends across the middle with the West Coast Highway on a viaduct along its north side. HarbourFront Place runs down between VivoCity and HarbourFront Centre to the cruise centre, HarbourFront Avenue goes off to Keppel Bay and Sentosa Gateway down to St James. The HarbourFront towers stand west of HarbourFront Centre, and the cable car runs from Mount Faber through its station in Tower Two to a pylon in the harbour. North of the highway are Mount Faber\'s shoulder with its stair, the Telok Blangah flats, Seah Im Food Centre, the bus interchange, Keppel Distripark and the Bukit Purmei flats, with Mount Faber Road going up the hill. VivoCity becomes two galleries of shops round an open court under its Sky Park, with the Sentosa Express station on the roof. The grass stays (principle 28). The Queenstown checkpoint, the boardwalk\'s crossing and Mount Faber\'s stair keep their places; the practice range stays on the gateway lawn. Drawn at the sketch and the ground plan, from general knowledge with no reference image captured. What the ground plan cannot show: the shops at the foot of each block, the trees, the ships, the gantries, the cable and its cabins, and that the harbour lies half a metre below the quay behind a wall, a rail or a line of rocks.',
  threads: { sketch: 'harbourfront-harbour-1-sketch', ground: 'harbourfront-harbour-2-ground' },
  sketch: {
    places: [
      { id: 'road-end', name: 'Road end', at: [40, 3], radius: 7, role: 'spawn', note: 'One team starts here, on the mall\'s forecourt.' },
      { id: 'promenade-end', name: 'Promenade end', at: [56, 124], radius: 7, role: 'spawn', note: 'The other team starts here, by the water.' },
      { id: 'mall', name: 'VivoCity', at: [56, 56], radius: 16, role: 'objective', note: 'Rebuilt where it stands: two galleries of shops round an open court, the Sky Park on its roof.' },
      { id: 'drop-off', name: 'Mall drop-off', at: [0, 56], radius: 7, role: 'objective', note: 'New. Under a canopy on HarbourFront Place.' },
      { id: 'taxi', name: 'Taxi stand', at: [113, 56], radius: 7, role: 'objective', note: 'New. On Sentosa Gateway\'s side.' },
      { id: 'cruise', name: 'Cruise Centre', at: [-64, 98], radius: 13, role: 'objective', note: 'Moves to the quay. A departure hall open at the ground.' },
      { id: 'centre', name: 'HarbourFront Centre', at: [-56, 24], radius: 13, role: 'objective', note: 'New. The ferry terminal\'s mall, with an arcade through it each way.' },
      { id: 'food', name: 'Seah Im Food Centre', at: [18, -72], radius: 10, role: 'objective', note: 'New. A hawker centre under one roof.' },
      { id: 'interchange', name: 'Bus interchange', at: [92, -70], radius: 11, role: 'objective', note: 'New.' },
      { id: 'wharf', name: 'Keppel wharf', at: [206, 176], radius: 16, role: 'objective', note: 'Two gantries on rails, and container rows behind them.' },
      { id: 'marina', name: 'Keppel Bay marina', at: [-192, 122], radius: 12, role: 'objective', note: 'New. A pontoon down the middle, yachts either side.' },
      { id: 'lookout', name: 'Mount Faber lookout', at: [-185, -92], radius: 9, role: 'objective', note: 'Stays. Up the stair from under the highway.' },
      { id: 'boardwalk', name: 'Sentosa Boardwalk', at: [109, 172], radius: 9, role: 'landmark', note: 'Stays, and now runs out over the water.' },
      { id: 'towers', name: 'Cable car station', at: [-130, 40], radius: 11, role: 'landmark', note: 'New. The cable car\'s station is in Tower Two.' },
      { id: 'liner', name: 'Liner berth', at: [-46, 151], radius: 9, role: 'landmark' },
      { id: 'ferry', name: 'Ferry jetty', at: [-116, 154], radius: 7, role: 'landmark', note: 'New.' },
      { id: 'caribbean', name: 'Caribbean', at: [-141, 92], radius: 9, role: 'landmark', note: 'New.' },
      { id: 'reflections', name: 'Reflections', at: [-230, 152], radius: 11, role: 'landmark', note: 'New. Three towers that lean.' },
      { id: 'mosque', name: 'Temenggong mosque', at: [-204, 22], radius: 9, role: 'landmark', note: 'New, on Telok Blangah green.' },
      { id: 'mrt', name: 'MRT', at: [86, 3], radius: 5, role: 'landmark' },
      { id: 'st-james', name: 'St James Power Station', at: [184, 89], radius: 12, role: 'landmark', note: 'New. Brick, with two chimneys.' },
      { id: 'lawn', name: 'Gateway lawn', at: [198, 30], radius: 14, role: 'landmark', note: 'Stays. The practice range.' },
      { id: 'distripark', name: 'Keppel Distripark', at: [195, -84], radius: 14, role: 'landmark', note: 'Two warehouses, where the depot row was.' },
      { id: 'faber-road', name: 'Mount Faber Road', at: [-4, -196], radius: 7, role: 'landmark', note: 'New. Up the hill, off the north edge.' },
      { id: 'heights', name: 'Telok Blangah Heights flats', at: [-126, -196], radius: 20, role: 'quarter' },
      { id: 'drive', name: 'Telok Blangah Drive flats', at: [-50, -108], radius: 22, role: 'quarter' },
      { id: 'purmei', name: 'Bukit Purmei flats', at: [160, -166], radius: 22, role: 'quarter' },
    ],
    links: [
      { from: 'road-end', to: 'mall', kind: 'main', via: [[56, 14]] },
      { from: 'promenade-end', to: 'mall', kind: 'main', via: [[56, 98]] },
      { from: 'road-end', to: 'drop-off', kind: 'main', via: [[2, 6]] },
      { from: 'promenade-end', to: 'drop-off', kind: 'main', via: [[2, 108]] },
      { from: 'road-end', to: 'taxi', kind: 'main', via: [[112, 6]] },
      { from: 'promenade-end', to: 'taxi', kind: 'main', via: [[112, 110]] },
      { from: 'mall', to: 'drop-off', kind: 'main' },
      { from: 'mall', to: 'taxi', kind: 'main' },
      { from: 'road-end', to: 'mrt', kind: 'side' },
      { from: 'promenade-end', to: 'boardwalk', kind: 'main', via: [[104, 126]] },
      { from: 'promenade-end', to: 'cruise', kind: 'main', via: [[-10, 126]] },
      { from: 'cruise', to: 'liner', kind: 'side' },
      { from: 'cruise', to: 'ferry', kind: 'side', via: [[-110, 126]] },
      { from: 'cruise', to: 'centre', kind: 'main' },
      { from: 'drop-off', to: 'centre', kind: 'side', via: [[-17, 50]] },
      { from: 'centre', to: 'towers', kind: 'side', via: [[-101, 47]] },
      { from: 'towers', to: 'caribbean', kind: 'side', via: [[-124, 70]] },
      { from: 'ferry', to: 'caribbean', kind: 'side', via: [[-128, 124]] },
      { from: 'caribbean', to: 'marina', kind: 'main', via: [[-160, 126], [-164, 101]] },
      { from: 'marina', to: 'reflections', kind: 'main', via: [[-221, 104], [-223, 130]] },
      { from: 'marina', to: 'mosque', kind: 'side', via: [[-198, 54], [-190, 30]] },
      { from: 'mosque', to: 'lookout', kind: 'side', via: [[-185, -12], [-185, -32]] },
      { from: 'towers', to: 'lookout', kind: 'side', via: [[-146, -24], [-185, -26]] },
      { from: 'lookout', to: 'heights', kind: 'side', via: [[-149, -110], [-150, -157]] },
      { from: 'heights', to: 'drive', kind: 'side', via: [[-102, -124]] },
      { from: 'drive', to: 'food', kind: 'main', via: [[-16, -90]] },
      { from: 'drive', to: 'centre', kind: 'side', via: [[-33, -25]] },
      { from: 'food', to: 'interchange', kind: 'main', via: [[49, -70]] },
      { from: 'food', to: 'road-end', kind: 'side', via: [[26, -30]] },
      { from: 'food', to: 'faber-road', kind: 'side', via: [[40, -112], [0, -164]] },
      { from: 'faber-road', to: 'heights', kind: 'side', via: [[-26, -170]] },
      { from: 'interchange', to: 'purmei', kind: 'side', via: [[97, -123]] },
      { from: 'interchange', to: 'distripark', kind: 'side' },
      { from: 'distripark', to: 'purmei', kind: 'side', via: [[172, -123]] },
      { from: 'distripark', to: 'lawn', kind: 'side', via: [[164, -16]] },
      { from: 'lawn', to: 'taxi', kind: 'side', via: [[133, 8]] },
      { from: 'lawn', to: 'st-james', kind: 'side' },
      { from: 'taxi', to: 'st-james', kind: 'side', via: [[131, 62]] },
      { from: 'st-james', to: 'wharf', kind: 'main', via: [[190, 126]] },
      { from: 'boardwalk', to: 'wharf', kind: 'side', via: [[128, 122], [164, 128]] },
    ],
  },

  ground: {
    areas: [
      // The district is grass from edge to edge and stays so (principle 28): roads, squares and blocks sit on it.
      { id: 'lawns', kind: 'planting', smooth: false, outline: box(-259, -219, 259, 219) },
      { id: 'mount-faber', kind: 'planting', name: 'Mount Faber', smooth: false, outline: box(-222, -142, -152, -32) },
      { id: 'gateway-lawn', kind: 'planting', name: 'Gateway lawn', smooth: false, outline: box(150, 2, 246, 58) },
      { id: 'telok-blangah-green', kind: 'planting', name: 'Telok Blangah green', smooth: false, outline: box(-248, -2, -164, 54) },
      { id: 'vivocity-floor', kind: 'plaza', name: 'VivoCity', smooth: false, outline: [[-4, -2], [122, -2], [122, 108], [-4, 108]] },
      { id: 'vivocity-promenade', kind: 'plaza', name: 'VivoCity promenade', smooth: false, outline: [[-4, 108], [122, 108], [122, 130.5], [118, 132], [100, 133.2], [86, 138], [56, 141], [26, 138], [10, 134], [-4, 133]] },
      { id: 'cruise-quay', kind: 'plaza', name: 'Cruise Bay promenade', smooth: false, outline: [[-158, 120], [-4, 120], [-4, 133], [-140, 133], [-153, 134], [-158, 132]] },
      { id: 'harbourfront-precinct', kind: 'plaza', name: 'HarbourFront Centre', smooth: false, outline: [[-146, -2], [-26, -2], [-26, 68], [-146, 68]] },
      { id: 'cruise-forecourt', kind: 'plaza', name: 'Cruise Centre', smooth: false, outline: [[-126, 68], [-26, 68], [-26, 120], [-126, 120]] },
      { id: 'marina-terrace', kind: 'plaza', name: 'Marina at Keppel Bay', smooth: false, outline: [[-208, 72], [-174, 72], [-174, 94], [-208, 94]] },
      { id: 'reflections-court-1', kind: 'plaza', smooth: false, outline: [[-254, 82], [-228, 82], [-228, 106], [-254, 106]] },
      { id: 'reflections-court-2', kind: 'plaza', smooth: false, outline: [[-254, 120], [-228, 120], [-228, 144], [-254, 144]] },
      { id: 'reflections-court-3', kind: 'plaza', smooth: false, outline: [[-254, 160], [-228, 160], [-228, 184], [-254, 184]] },
      { id: 'mosque-court', kind: 'plaza', name: 'Masjid Temenggong Daeng Ibrahim', smooth: false, outline: [[-240, 4], [-200, 4], [-200, 38], [-240, 38]] },
      { id: 'ridge-foot', kind: 'plaza', name: 'Marang Trail', smooth: false, outline: [[-196, -30], [-174, -30], [-174, -20], [-196, -20]] },
      { id: 'seah-im-floor', kind: 'plaza', name: 'Seah Im Food Centre', smooth: false, outline: [[-4, -94], [40, -94], [40, -38], [-4, -38]] },
      { id: 'interchange-floor', kind: 'plaza', name: 'HarbourFront bus interchange', smooth: false, outline: [[60, -92], [124, -92], [124, -46], [60, -46]] },
      { id: 'distripark-apron', kind: 'plaza', name: 'Keppel Distripark', smooth: false, outline: [[136, -106], [254, -106], [254, -44], [136, -44]] },
      { id: 'st-james-forecourt', kind: 'plaza', name: 'St James Power Station', smooth: false, outline: [[142, 66], [254, 66], [254, 124], [142, 124]] },
      { id: 'wharf-apron', kind: 'plaza', name: 'Keppel wharf', smooth: false, outline: [[160, 124], [258, 124], [258, 219], [158.2, 219], [158.2, 152], [157.4, 138]] },
      { id: 'faber-gate', kind: 'plaza', name: 'Mount Faber Road', smooth: false, outline: [[4, -206], [22, -206], [22, -190], [4, -190]] },
      ...COURTS.map(([x, z], i) => ({ id: `court-${i + 1}`, kind: 'plaza' as const, smooth: false, outline: box(x - 9, z - 7, x + 9, z + 7) })),
      { id: 'harbour', kind: 'water', name: 'Keppel Harbour', smooth: false, outline: HARBOUR },
    ],
    streets: [
      { id: 'telok-blangah-road', name: 'Telok Blangah Road', kind: 'road', width: 10, path: [[-285, -10], [-222, -11], [-150, -14], [-80, -17], [-10, -15], [50, -11], [130, -14], [190, -17], [240, -13], [285, -12]] },
      { id: 'telok-blangah-heights', name: 'Telok Blangah Heights', kind: 'road', width: 8, path: [[-285, -176], [-222, -172], [-164, -164], [-110, -166], [-56, -174], [0, -164]] },
      { id: 'telok-blangah-drive', name: 'Telok Blangah Drive', kind: 'road', width: 8, path: [[-80, -17], [-84, -52], [-98, -96], [-104, -136], [-110, -166]] },
      { id: 'seah-im-road', name: 'Seah Im Road', kind: 'road', width: 8, path: [[50, -11], [46, -50], [54, -92], [86, -120], [140, -128], [196, -118], [244, -124], [285, -126]] },
      { id: 'mount-faber-road', name: 'Mount Faber Road', kind: 'road', width: 8, path: [[54, -92], [30, -126], [0, -164], [-8, -200], [-10, -240]] },
      { id: 'harbourfront-place', name: 'HarbourFront Place', kind: 'road', width: 8, path: [[-10, -15], [-12, 22], [-18, 58], [-14, 96]] },
      { id: 'harbourfront-avenue', name: 'HarbourFront Avenue', kind: 'road', width: 8, path: [[-150, -14], [-156, 20], [-172, 48], [-204, 64], [-244, 70], [-285, 72]] },
      { id: 'sentosa-gateway', name: 'Sentosa Gateway', kind: 'road', width: 8, path: [[130, -14], [134, 26], [130, 68], [132, 110]] },
      { id: 'marina-promenade', name: 'Keppel Bay promenade', kind: 'walk', width: 4, path: [[-223, 206], [-222, 160], [-223, 124], [-221, 104], [-211, 94], [-192, 91.5], [-176, 93], [-164, 101], [-161, 116], [-160, 127]] },
      { id: 'reflections-walk', kind: 'walk', width: 3, path: [[-230, 77], [-229, 100], [-223, 112]] },
      { id: 'marang-trail', name: 'Marang Trail', kind: 'walk', width: 5, smooth: false, path: [[-185, -20], [-185, -30]] },
      { id: 'faber-connector', name: 'Park connector', kind: 'walk', width: 3, path: [[-146, -24], [-147, -60], [-149, -110], [-146, -144], [-150, -157]] },
      { id: 'green-walk', kind: 'walk', width: 3, path: [[-176, -4], [-186, 20], [-194, 42], [-198, 54]] },
      { id: 'seah-im-walk', kind: 'walk', width: 4, smooth: false, path: [[26, -20], [26, -38]] },
      { id: 'gateway-walk', kind: 'walk', width: 4, path: [[139, 62], [170, 64], [210, 62], [252, 64]] },
      { id: 'faber-gate-walk', kind: 'walk', width: 3, path: [[-1, -196], [4, -197]] },
      { id: 'linkway-drive', kind: 'walk', width: 3, path: [[-33, -25], [-31, -44], [-30, -54]] },
      { id: 'linkway-heights', kind: 'walk', width: 3, path: [[-107, -173], [-108, -186]] },
      { id: 'linkway-purmei', kind: 'walk', width: 3, path: [[96, -129], [97, -146]] },
      { id: 'west-coast-highway', name: 'West Coast Highway viaduct', kind: 'bridge', width: 12, deck: 12.6, smooth: false, path: [[-259, -31], [259, -31]] },
      { id: 'sentosa-express', name: 'Sentosa Express', kind: 'bridge', width: 3, deck: 19, smooth: false, path: [[97, 80], [97, 100], [106, 118], [121, 134], [123, 160], [123, 219]] },
      { id: 'deck-boardwalk', name: 'Sentosa Boardwalk', kind: 'bridge', width: 14, deck: 0.1, smooth: false, path: [[109, 130], [109, 218]] },
      { id: 'deck-ferry-jetty', name: 'Ferry jetty', kind: 'bridge', width: 8, deck: 0.1, smooth: false, path: [[-116, 130], [-116, 170]] },
      { id: 'deck-marina-pontoon', name: 'Marina pontoon', kind: 'bridge', width: 4, deck: 0.1, smooth: false, path: [[-192, 96], [-192, 150]] },
    ],
    blocks: [
      { id: 'vivocity', name: 'VivoCity', smooth: false, height: 18, outline: box(8, 10, 104, 102) },
      { id: 'harbourfront-centre', name: 'HarbourFront Centre', smooth: false, height: 16, outline: box(-82, 4, -30, 60) },
      { id: 'cruise-centre', name: 'Cruise Centre', smooth: false, height: 14, base: 7, outline: box(-98, 82, -30, 114) },
      { id: 'keppel-bay-tower', name: 'Keppel Bay Tower', smooth: false, height: 60, outline: box(-142, 2, -120, 26) },
      { id: 'tower-one', name: 'HarbourFront Tower One', smooth: false, height: 70, outline: box(-112, 2, -90, 26) },
      { id: 'tower-two', name: 'HarbourFront Tower Two', smooth: false, height: 56, outline: box(-142, 40, -118, 64) },
      { id: 'caribbean-1', name: 'Caribbean at Keppel Bay', smooth: false, height: 18, outline: box(-152, 72, -130, 94) },
      { id: 'caribbean-2', name: 'Caribbean at Keppel Bay', smooth: false, height: 18, outline: box(-152, 104, -130, 126) },
      { id: 'reflections-1', name: 'Reflections at Keppel Bay', smooth: false, height: 64, outline: box(-250, 86, -234, 102) },
      { id: 'reflections-2', name: 'Reflections at Keppel Bay', smooth: false, height: 76, outline: box(-252, 124, -236, 140) },
      { id: 'reflections-3', name: 'Reflections at Keppel Bay', smooth: false, height: 56, outline: box(-250, 164, -234, 180) },
      { id: 'marina-clubhouse', name: 'Marina at Keppel Bay', smooth: false, height: 7, outline: box(-204, 74, -178, 88) },
      { id: 'temenggong-mosque', name: 'Masjid Temenggong Daeng Ibrahim', smooth: false, height: 8, outline: box(-236, 8, -208, 32) },
      { id: 'food-centre', name: 'Seah Im Food Centre', smooth: false, height: 7, base: 6, outline: box(0, -90, 36, -54) },
      { id: 'bus-interchange', name: 'Bus interchange', smooth: false, height: 7, base: 6, outline: box(64, -88, 120, -52) },
      { id: 'exit-vivocity', name: 'HarbourFront station', smooth: false, height: 4, outline: box(62, -1, 76, 7) },
      { id: 'exit-seah-im', name: 'HarbourFront station', smooth: false, height: 4, outline: box(14, -50, 28, -41) },
      { id: 'distripark-1', name: 'Keppel Distripark', smooth: false, height: 12, outline: box(140, -102, 196, -64) },
      { id: 'distripark-2', name: 'Keppel Distripark', smooth: false, height: 12, outline: box(206, -104, 250, -66) },
      { id: 'st-james-power-station', name: 'St James Power Station', smooth: false, height: 16, outline: box(156, 72, 212, 106) },
      { id: 'terminal-office', name: 'Keppel Terminal office', smooth: false, height: 14, outline: box(226, 70, 250, 104) },
      ...SLABS.map(([id, x, z, length, depth, turn, height]): PlanBlock => ({ id, smooth: false, height: height + 3.4, outline: slab(x, z, length, depth, turn) })),
    ],
  },
};
