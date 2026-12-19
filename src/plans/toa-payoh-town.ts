/** Toa Payoh redrawn as the first new town it is: Toa Payoh Central in the north-west, with the HDB Hub over its bus
 * interchange, the station at the foot of a pedestrian mall and the library on a square at its head; Lorong 6 bending
 * between Central and the Town Park and on round the dragon playground; the Lorong 8 market and food centre in the
 * north-east; Shuang Lin Monastery and its pagoda in the south-east; the stadium and the swimming complex in the
 * south-west; and older slab blocks round courts in between, joined by covered walks. A proposal at the sketch and the
 * ground plan, drawn together (LEVEL-DESIGN principle 34). The owner approved the build in advance on 2026-12-16 and
 * said "Go on with Toa Payoh" on 2026-12-19, so this file stays the proposal and the built ground is a copy in
 * src/game/toa-payoh-layout.ts; docs/TOA-PAYOH.md lists where the build departs from this drawing. Drawn from general
 * knowledge of the town, with no reference image captured.
 *
 * The district as it stood was three straight roads crossing three inside a ring road. The dragon court, the park, a
 * hub, a hawker centre, a Y-shaped block and a school field each sat alone in a square of lawn, and four of the nine
 * squares were empty or held one slab. The dragon playground with its two blocks and galleries, the Town Park's
 * pond, lookout and paver path, the Y-shaped block and the school field keep their places. The dragon court is not
 * touched at all: its galleries and its arena are on it. */
import type { LevelPlan, PlanBlock, PlanPoint } from '../game/level-plan';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** A slab block by its middle, length, depth, and a turn in degrees, so blocks need not sit square. */
const slab = (x: number, z: number, length: number, depth: number, turn = 0): PlanPoint[] => {
  const c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180);
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => { const dx = a * length / 2, dz = b * depth / 2; return [Math.round((x + dx * c - dz * s) * 10) / 10, Math.round((z + dx * s + dz * c) * 10) / 10] as const; });
};
const ring = (x: number, z: number, radius: number, sides = 24): PlanPoint[] => Array.from({ length: sides }, (_, i) => [Math.round((x + Math.cos(i / sides * Math.PI * 2) * radius) * 10) / 10, Math.round((z + Math.sin(i / sides * Math.PI * 2) * radius) * 10) / 10] as const);
/** The Y-shaped block: three wings off a core. */
const yBlock = (x: number, z: number): PlanPoint[] => [30, 150, 270].flatMap(deg => {
  const a = deg * Math.PI / 180, n = a + Math.PI / 3, at = (along: number, across: number): PlanPoint => [Math.round((x + Math.cos(a) * along - Math.sin(a) * across) * 10) / 10, Math.round((z + Math.sin(a) * along + Math.cos(a) * across) * 10) / 10];
  return [at(25, -6), at(25, 6), [Math.round((x + Math.cos(n) * 7) * 10) / 10, Math.round((z + Math.sin(n) * 7) * 10) / 10] as const];
});

/** The flats: id, middle, length, depth, turn, height over the void deck. The first of each group carries its name. */
const SLABS: readonly (readonly [string, number, number, number, number, number, number, string?])[] = [
  ['l5-north', -82, -90, 62, 13, -8, 33, 'Lorong 5 blocks'], ['l5-west', -122, -50, 48, 13, 86, 27], ['l5-south', -80, -12, 58, 13, 4, 30], ['l5-east', -42, -60, 40, 13, 93, 36],
  ['l4-north', 44, -192, 56, 13, 3, 36, 'Lorong 4 blocks'], ['l4-east', 92, -170, 44, 13, 88, 30], ['l4-south', 40, -154, 50, 13, -4, 27],
  ['l8-shops', 230, -158, 64, 13, 90, 30, 'Block 211 shops'],
  ['l7-north', 204, -98, 58, 13, -4, 33, 'Lorong 7 blocks'], ['l7-east', 238, -56, 48, 13, 88, 27], ['l7-south', 200, -20, 54, 13, -8, 36], ['l7-west', 168, -58, 42, 13, 94, 30],
  ['kk-north', 40, 114, 60, 13, 3, 30, 'Kim Keat blocks'], ['kk-east', 84, 152, 46, 13, 88, 36], ['kk-south', 34, 194, 60, 13, -3, 27], ['kk-west', -10, 152, 44, 13, 94, 33],
  ['l1-north', -80, 114, 50, 13, -4, 27, 'Lorong 1 blocks'], ['l1-west', -108, 154, 44, 13, 88, 33], ['l1-south', -92, 196, 40, 13, 3, 30],
];
const POND: PlanPoint[] = [[-205, -66], [-200, -79], [-184, -84.5], [-166, -83], [-156, -74], [-155, -60], [-162, -49.5], [-180, -47.5], [-198, -51]];
const COURTS: readonly PlanPoint[] = [[-78, -52], [58, -173], [206, -58], [40, 153], [-76, 154]];

export const TOA_PAYOH_TOWN_PLAN: LevelPlan = {
  id: 'town', district: 'toa-payoh', drawn: '2026-12-19',
  title: 'The first new town: Central, the park, the dragon and the Lorong 8 market',
  summary: 'Today Toa Payoh is three straight roads crossing three inside a ring road, with one thing in each square and four squares almost empty. This keeps the dragon playground with its two blocks, the Town Park with its pond, lookout and paver path, the Y-shaped block and the school field where they stand. Toa Payoh Central is new in the north-west: the HDB Hub over its bus interchange, the station at the foot of a pedestrian mall, shop rows down the mall and the library on a square at its head. Lorong 6 bends between Central and the park and on round the dragon. The market moves to the north-east as the Lorong 8 market and food centre, with a block of shops beside it. Shuang Lin Monastery and its pagoda take the south-east, the stadium and the swimming complex the south-west, and a temple, a community club and its hard court stand where the old hub was. Slab blocks stand round courts in five groups with covered walks. The pond loses its corners. The grass stays. What the ground plan cannot show is the void decks, the stalls and the furniture.',
  threads: { sketch: 'toa-payoh-town-1-sketch', ground: 'toa-payoh-town-2-ground' },
  sketch: {
    places: [
      { id: 'library-square', name: 'Library square', at: [-92, -176], radius: 13, role: 'spawn', note: 'One team starts here, on the square at the head of the mall, by the library and the amphitheatre steps.' },
      { id: 'kim-keat', name: 'Kim Keat blocks', at: [36, 152], radius: 20, role: 'spawn', note: 'The other team starts here, in a court of flats in the south.' },
      { id: 'dragon', name: 'Dragon playground', at: [50, -50], radius: 22, role: 'objective', note: 'Stays exactly as it stands: the dragon in its sand pit between two blocks with galleries.' },
      { id: 'central', name: 'Toa Payoh Central', at: [-112, -146], radius: 14, role: 'objective', note: 'New. A pedestrian mall from the station up to the library, with the Hub on one side and shop rows on the other.' },
      { id: 'market', name: 'Lorong 8 market', at: [178, -168], radius: 20, role: 'objective', note: 'The market moves here from the east side: a market hall and a food centre under vented roofs, with a lane between.' },
      { id: 'hub', name: 'HDB Hub', at: [-172, -178], radius: 18, role: 'landmark', note: 'New. A podium under two towers, with a way through it at the ground.' },
      { id: 'interchange', name: 'Bus interchange', at: [-180, -132], radius: 12, role: 'landmark', note: 'Under the Hub, with its bays on Lorong 6.' },
      { id: 'station', name: 'Toa Payoh station', at: [-116, -128], radius: 8, role: 'landmark', note: 'The way down to the trains, at the foot of the mall.' },
      { id: 'lookout', name: 'Lookout tower', at: [-180, -20], radius: 9, role: 'landmark', note: 'Stays where it is.' },
      { id: 'y-block', name: 'Y-shaped block', at: [-70, 62], radius: 16, role: 'landmark', note: 'Stays where it is.' },
      { id: 'temple', name: 'United Temple', at: [68, 62], radius: 14, role: 'landmark', note: 'New, where the old hub was: a temple with a forecourt and an opera stage facing it.' },
      { id: 'shuang-lin-pagoda', name: 'Shuang Lin pagoda', at: [150, 176], radius: 8, role: 'landmark' },
      { id: 'community-club', name: 'Community club', at: [8, 62], radius: 11, role: 'landmark', note: 'With a hard court beside it.' },
      { id: 'town-park', name: 'Toa Payoh Town Park', at: [-184, -56], radius: 30, role: 'quarter', note: 'Stays. The pond loses its corners and a path loops round it, with a pavilion on the east bank.' },
      { id: 'monastery', name: 'Shuang Lin Monastery', at: [196, 156], radius: 30, role: 'quarter', note: 'New. A walled compound of halls round a court, with gates on three sides and the pagoda in its garden.' },
      { id: 'stadium', name: 'Toa Payoh Stadium', at: [-196, 64], radius: 26, role: 'quarter', note: 'New. A field and track with a grandstand.' },
      { id: 'pools', name: 'Swimming complex', at: [-196, 150], radius: 22, role: 'quarter', note: 'New. Two pools on a paved deck with a stand.' },
      { id: 'school', name: 'School field', at: [176, 64], radius: 22, role: 'quarter', note: 'Stays, with the practice range on it. A school block goes up on its east side.' },
      { id: 'lorong-5-blocks', name: 'Lorong 5 blocks', at: [-82, -50], radius: 24, role: 'quarter', note: 'Four blocks round a court, between the park, Central and the dragon. The covered walk from the station to the dragon runs through it.' },
      { id: 'lorong-4-blocks', name: 'Lorong 4 blocks', at: [52, -172], radius: 20, role: 'quarter' },
      { id: 'lorong-7-blocks', name: 'Lorong 7 blocks', at: [204, -58], radius: 24, role: 'quarter' },
      { id: 'lorong-1-blocks', name: 'Lorong 1 blocks', at: [-86, 154], radius: 20, role: 'quarter' },
    ],
    links: [
      { from: 'library-square', to: 'central', kind: 'main' },
      { from: 'central', to: 'lorong-5-blocks', kind: 'main', via: [[-112, -104]] },
      { from: 'lorong-5-blocks', to: 'dragon', kind: 'main', via: [[-40, -38]] },
      { from: 'dragon', to: 'market', kind: 'main', via: [[124, -122]] },
      { from: 'dragon', to: 'kim-keat', kind: 'main', via: [[72, 36], [40, 100]] },
      { from: 'kim-keat', to: 'monastery', kind: 'main', via: [[110, 150]] },
      { from: 'central', to: 'town-park', kind: 'main', via: [[-160, -100]] },
      { from: 'town-park', to: 'stadium', kind: 'side', via: [[-196, 14]] },
      { from: 'stadium', to: 'pools', kind: 'side' },
      { from: 'town-park', to: 'lorong-5-blocks', kind: 'side', via: [[-134, -40]] },
      { from: 'lorong-5-blocks', to: 'lorong-1-blocks', kind: 'side', via: [[-100, 20], [-104, 100]] },
      { from: 'lorong-1-blocks', to: 'kim-keat', kind: 'side', via: [[-36, 150]] },
      { from: 'pools', to: 'lorong-1-blocks', kind: 'side', via: [[-130, 160]] },
      { from: 'library-square', to: 'lorong-4-blocks', kind: 'side', via: [[-20, -170]] },
      { from: 'lorong-4-blocks', to: 'market', kind: 'side', via: [[120, -160]] },
      { from: 'lorong-4-blocks', to: 'dragon', kind: 'side', via: [[32, -128]] },
      { from: 'market', to: 'lorong-7-blocks', kind: 'side', via: [[190, -110]] },
      { from: 'lorong-7-blocks', to: 'school', kind: 'side', via: [[190, 8]] },
      { from: 'school', to: 'monastery', kind: 'side', via: [[184, 106]] },
      { from: 'dragon', to: 'lorong-7-blocks', kind: 'side', via: [[148, -56]] },
    ],
  },
  ground: {
    areas: [
      // The town is grass from edge to edge and stays so (principle 28): roads, squares and blocks sit on it.
      { id: 'lawns', kind: 'planting', smooth: false, outline: box(-255, -210, 255, 210) },
      { id: 'town-park-lawn', kind: 'planting', name: 'Toa Payoh Town Park', outline: [[-247, -94], [-200, -97], [-152, -95], [-138, -82], [-135, -46], [-139, -14], [-160, -5], [-205, -6], [-247, -8], [-250, -50]] },
      { id: 'stadium-field', kind: 'planting', name: 'Toa Payoh Stadium', smooth: false, outline: box(-240, 34, -152, 88) },
      { id: 'school-field', kind: 'planting', name: 'School field', smooth: false, outline: box(130, 30, 210, 100) },
      { id: 'monastery-garden', kind: 'planting', smooth: false, outline: box(136, 160, 166, 200) },
      { id: 'hub-floor', kind: 'plaza', name: 'HDB Hub', smooth: false, outline: box(-212, -196, -128, -113) },
      { id: 'central-mall-paving', kind: 'plaza', name: 'Toa Payoh Central', smooth: false, outline: box(-128, -164, -60, -113) },
      { id: 'library-square-paving', kind: 'plaza', name: 'Library square', smooth: false, outline: box(-128, -206, -58, -164) },
      { id: 'market-floor', kind: 'plaza', name: 'Lorong 8 market', smooth: false, outline: box(138, -206, 222, -130) },
      { id: 'market-car-park', kind: 'plaza', smooth: false, outline: box(156, -129, 214, -113) },
      { id: 'dragon-sand', kind: 'plaza', name: 'Dragon playground', smooth: false, outline: box(22, -70, 78, -30) },
      { id: 'temple-forecourt', kind: 'plaza', name: 'United Temple', smooth: false, outline: box(40, 42, 96, 104) },
      { id: 'club-court', kind: 'plaza', name: 'Community club', smooth: false, outline: box(-10, 42, 28, 100) },
      { id: 'monastery-court', kind: 'plaza', name: 'Shuang Lin Monastery', smooth: false, outline: box(166, 116, 246, 202) },
      { id: 'monastery-walk', kind: 'plaza', smooth: false, outline: box(136, 116, 166, 160) },
      { id: 'pool-deck', kind: 'plaza', name: 'Swimming complex', smooth: false, outline: box(-238, 120, -150, 182) },
      { id: 'stadium-apron', kind: 'plaza', smooth: false, outline: box(-236, 88, -156, 108) },
      ...COURTS.map(([x, z], i) => ({ id: `court-${i + 1}`, kind: 'plaza' as const, smooth: false, outline: box(x - 9, z - 7, x + 9, z + 7) })),
      { id: 'park-pond', kind: 'water', name: 'Park pond', outline: POND },
      { id: 'main-pool', kind: 'water', smooth: false, outline: box(-228, 130, -186, 150) },
      { id: 'teaching-pool', kind: 'water', smooth: false, outline: box(-178, 132, -158, 148) },
    ],
    streets: [
      { id: 'lorong-6', name: 'Toa Payoh Lorong 6', kind: 'road', width: 10, path: [[-262, -106], [-225, -108], [-185, -105], [-140, -107], [-95, -114], [-50, -124], [-12, -130], [30, -134], [65, -134], [100, -129], [128, -114], [144, -88], [148, -50], [146, -14], [148, 19]] },
      { id: 'jalan-toa-payoh', name: 'Jalan Toa Payoh', kind: 'road', width: 10, path: [[-262, 4], [-230, 2], [-200, 3], [-170, 6], [-135, 12], [-100, 10], [-60, 14], [-30, 20], [10, 27], [55, 31], [100, 27], [140, 20], [180, 12], [210, 5], [230, 1], [262, -1]] },
      { id: 'lorong-4', name: 'Toa Payoh Lorong 4', kind: 'road', width: 10, path: [[0, -222], [0, -180], [-3, -155], [-10, -131], [-18, -100], [-22, -60], [-21, -20], [-26, 18], [-25, 60], [-30, 100], [-46, 140], [-58, 172], [-60, 222]] },
      { id: 'lorong-2', name: 'Toa Payoh Lorong 2', kind: 'road', width: 8, path: [[-228, -222], [-226, -180], [-230, -145], [-227, -107]] },
      { id: 'lorong-8', name: 'Toa Payoh Lorong 8', kind: 'road', width: 8, path: [[118, -222], [120, -185], [126, -150], [128, -114]] },
      { id: 'kim-keat-avenue', name: 'Kim Keat Avenue', kind: 'road', width: 8, path: [[104, 27], [108, 62], [114, 100], [110, 140], [102, 180], [100, 222]] },
      { id: 'lorong-1', name: 'Toa Payoh Lorong 1', kind: 'road', width: 8, path: [[-135, 12], [-132, 50], [-126, 90], [-128, 130], [-134, 172], [-132, 222]] },
      { id: 'central-mall', name: 'Toa Payoh Central mall', kind: 'walk', width: 6, path: [[-116, -113], [-117, -140], [-114, -162], [-106, -176]] },
      { id: 'central-lane', kind: 'walk', width: 4, path: [[-86, -113], [-86, -140], [-85, -164]] },
      { id: 'hub-atrium', kind: 'walk', width: 6, path: [[-222, -155], [-170, -156], [-128, -155]] },
      { id: 'linkway-5', name: 'Covered walk', kind: 'walk', width: 3, path: [[-112, -100], [-104, -76], [-98, -56], [-93, -38], [-66, -34], [-40, -36], [-31, -42]] },
      { id: 'linkway-dragon', kind: 'walk', width: 3, path: [[-13, -46], [-9, -52]] },
      { id: 'park-loop', kind: 'walk', width: 3, path: [[-151, -89], [-142, -72], [-140, -46], [-146, -24], [-164, -11], [-196, -9], [-214, -10]] },
      { id: 'park-gate', kind: 'walk', width: 3, path: [[-160, -97], [-160, -90]] },
      { id: 'park-paver-path', name: 'Paver path', kind: 'walk', width: 5, smooth: false, path: [[-218, -88], [-218, -3]] },
      { id: 'pond-north-walk', kind: 'walk', width: 3, smooth: false, path: [[-215.5, -88], [-151, -88]] },
      { id: 'pond-south-walk', kind: 'walk', width: 3, smooth: false, path: [[-215.5, -44], [-151, -44]] },
      { id: 'linkway-4', kind: 'walk', width: 3, path: [[30, -146], [36, -164], [40, -184]] },
      { id: 'linkway-7', kind: 'walk', width: 3, path: [[180, -90], [184, -60], [188, -28]] },
      { id: 'linkway-kk', kind: 'walk', width: 3, path: [[40, 122], [18, 150], [30, 186]] },
      { id: 'linkway-1', kind: 'walk', width: 3, path: [[-80, 122], [-96, 152], [-92, 188]] },
      { id: 'market-walk', kind: 'walk', width: 3, path: [[137, -104], [145, -118], [147, -132]] },
      { id: 'stadium-walk', kind: 'walk', width: 4, path: [[-196, 11], [-197, 22], [-196, 34]] },
      { id: 'monastery-approach', kind: 'walk', width: 4, path: [[190, 100], [191, 108], [190, 116]] },
      { id: 'temple-approach', kind: 'walk', width: 4, path: [[68, 39], [68, 42]] },
    ],
    blocks: [
      { id: 'dragon-north-block', name: 'Dragon playground blocks', keep: true, smooth: false, height: 33, outline: box(4, -92.5, 96, -79.5) },
      { id: 'dragon-south-block', keep: true, smooth: false, height: 30, outline: box(10, -24.5, 90, -11.5) },
      { id: 'lookout-tower', name: 'Lookout tower', keep: true, smooth: false, height: 24, outline: ring(-180, -20, 7, 6) },
      { id: 'y-shaped-block', name: 'Y-shaped block', keep: true, smooth: false, height: 43, outline: yBlock(-70, 62) },
      { id: 'hub-podium', name: 'HDB Hub', smooth: false, height: 20, outline: box(-212, -196, -128, -166) },
      { id: 'hub-atrium-roof', smooth: false, height: 20, base: 9, outline: box(-212, -166, -128, -144) },
      { id: 'hub-tower-west', smooth: false, height: 88, base: 20, outline: box(-208, -194, -180, -168) },
      { id: 'hub-tower-east', smooth: false, height: 70, base: 20, outline: box(-172, -194, -146, -168) },
      { id: 'interchange-hall', name: 'Bus interchange', smooth: false, height: 9, base: 7, outline: box(-212, -144, -150, -120) },
      { id: 'hub-corner', smooth: false, height: 20, outline: box(-150, -144, -128, -120) },
      { id: 'station-entrance', name: 'Toa Payoh station', smooth: false, height: 6, outline: box(-121, -136, -111, -124) },
      { id: 'mall-row-a', name: 'Central shop rows', smooth: false, height: 13, outline: slab(-98, -143, 38, 12, 92) },
      { id: 'mall-row-b', smooth: false, height: 13, outline: slab(-74, -143, 38, 12, 88) },
      { id: 'library', name: 'Library', smooth: false, height: 16, outline: box(-118, -204, -72, -186) },
      { id: 'point-block-1', name: 'Point blocks', smooth: false, height: 78, outline: slab(-44, -146, 22, 22, 6) },
      { id: 'point-block-2', smooth: false, height: 78, outline: slab(-40, -192, 22, 22, -4) },
      { id: 'food-centre', name: 'Food centre', smooth: false, height: 9, outline: box(150, -168, 206, -134) },
      { id: 'market-hall', name: 'Market', smooth: false, height: 9, outline: box(150, -202, 206, -176) },
      { id: 'united-temple', name: 'United Temple', smooth: false, height: 11, outline: box(48, 46, 88, 72) },
      { id: 'opera-stage', name: 'Opera stage', smooth: false, height: 6, outline: box(60, 94, 76, 102) },
      { id: 'community-club-block', name: 'Community club', smooth: false, height: 12, outline: box(-8, 44, 26, 70) },
      { id: 'gate-hall', name: 'Shuang Lin Monastery', smooth: false, height: 9, outline: box(178, 122, 202, 132) },
      { id: 'main-hall', smooth: false, height: 15, outline: box(172, 146, 208, 170) },
      { id: 'dharma-hall', smooth: false, height: 11, outline: box(170, 184, 210, 198) },
      { id: 'bell-tower', smooth: false, height: 12, outline: box(214, 132, 222, 140) },
      { id: 'drum-tower', smooth: false, height: 12, outline: box(214, 174, 222, 182) },
      { id: 'monks-quarters', smooth: false, height: 8, outline: box(230, 142, 242, 190) },
      { id: 'pagoda', name: 'Pagoda', smooth: false, height: 32, outline: ring(150, 176, 6.5, 8) },
      { id: 'school-block', name: 'School', smooth: false, height: 15, outline: box(224, 36, 244, 96) },
      { id: 'grandstand', name: 'Grandstand', smooth: false, height: 10, outline: box(-232, 92, -160, 104) },
      { id: 'pool-stand', name: 'Pool stand', smooth: false, height: 7, outline: box(-232, 158, -158, 172) },
      { id: 'sports-hall', name: 'Sports hall', smooth: false, height: 12, outline: box(-226, 187, -176, 204) },
      { id: 'park-pavilion', name: 'Pavilion', smooth: false, height: 5, outline: ring(-144, -60, 5, 8) },
      ...SLABS.map(([id, x, z, length, depth, turn, height, name]): PlanBlock => ({ id, ...(name ? { name } : {}), smooth: false, height: height + 3.4, outline: slab(x, z, length, depth, turn) })),
    ],
  },
};
