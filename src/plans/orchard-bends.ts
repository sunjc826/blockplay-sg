/** Orchard redrawn so the boulevard turns twice and each side has a bent street behind it, in place of the grid
 * inside a ring road. Drawn from general knowledge of the area, with no reference image captured. Built on
 * 2026-12-15 from the sketch and ground plan: the built streets are a copy in src/game/orchard-layout.ts, which the
 * game reads, and docs/ORCHARD.md lists where the build departs from this drawing. This file stays the proposal.
 *
 * The district as it stood was mirrored across the boulevard: the malls stood on the north side and TANGS on the south.
 * The owner asked on 2026-12-14 for that to be put right, so this plan draws ION, Wisma Atria and Ngee Ann City on
 * the south side and TANGS, Somerset plaza and Emerald Hill on the north, each at the same place along the road as
 * today. Nothing is marked `keep` for that reason: every building is drawn where it would stand, not where it does. */
import { smoothPlanLine, type LevelPlan, type PlanBlock, type PlanPoint } from '../game/level-plan';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const oval = (x: number, z: number, rx: number, rz: number, n = 14): PlanPoint[] => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * rx, z + Math.sin(i / n * Math.PI * 2) * rz] as const);

const STEPS = 8;
/** A strip beside a street, following its curve. `near` and `far` are metres from the centre line, positive on the
 * right of travel; `from` and `to` count along the street's own points, so 2.5 is halfway between the third and fourth. */
function strip(path: readonly PlanPoint[], near: number, far: number, from: number, to: number): PlanPoint[] {
  const line = smoothPlanLine(path, false, STEPS), a = Math.round(from * STEPS), b = Math.round(to * STEPS);
  const side = (offset: number) => line.slice(a, b + 1).map((p, k) => {
    const i = a + k, before = line[Math.max(0, i - 1)], after = line[Math.min(line.length - 1, i + 1)];
    const dx = after[0] - before[0], dz = after[1] - before[1], length = Math.hypot(dx, dz) || 1;
    return [Math.round((p[0] - dz / length * offset) * 10) / 10, Math.round((p[1] + dx / length * offset) * 10) / 10] as const;
  });
  return [...side(near), ...side(far).reverse()];
}
/** Several strips along one street with gaps between them: a row of buildings with lanes through it. */
const row = (id: string, name: string | undefined, path: readonly PlanPoint[], near: number, far: number, height: number, cuts: readonly (readonly [number, number])[]): PlanBlock[] =>
  cuts.map(([from, to], i) => ({ id: `${id}-${i + 1}`, ...(name && i === 0 ? { name } : {}), smooth: false, height, outline: strip(path, near, far, from, to) }));

const BOULEVARD: PlanPoint[] = [[-258, -72], [-232, -44], [-200, -18], [-168, -4], [-120, 0], [-40, 0], [40, 0], [120, 0], [150, 2], [174, 16], [190, 46], [198, 90], [204, 130], [216, 170], [232, 205]];
/** Paterson Road south from the junction, turning east behind the malls as Orchard Turn. */
const TURN: PlanPoint[] = [[-168, -4], [-174, 48], [-178, 96], [-170, 132], [-146, 152], [-100, 160], [-40, 164], [20, 164], [80, 158], [140, 148], [180, 140], [204, 128]];
const SCOTTS: PlanPoint[] = [[-168, -4], [-170, -48], [-178, -96], [-176, -140], [-162, -176], [-150, -205]];
const CAIRNHILL: PlanPoint[] = [[-177, -112], [-150, -126], [-100, -134], [-40, -140], [20, -144], [70, -150], [112, -158], [152, -160], [190, -156], [226, -140], [258, -132]];
const EMERALD: PlanPoint[] = [[126, -40], [116, -64], [114, -92], [128, -116], [148, -134], [154, -158]];
/** The rain trees stand in a grass verge on both footways, broken at the junctions, lanes and station entrances.
 * The boulevard is given a kerb's width of pavement so the verges show: its footways run from there to the mall fronts. */
const VERGES: readonly (readonly [number, number])[] = [[1.2, 2.6], [3.4, 4.6], [4.9, 5.4], [5.6, 6.15], [6.35, 7.55], [9.3, 11.8]];

export const ORCHARD_BENDS_PLAN: LevelPlan = {
  id: 'bends', district: 'orchard', drawn: '2026-12-14',
  title: 'A boulevard that turns, and a street behind each side',
  summary: 'Today the boulevard is one straight line from edge to edge, seven more straight roads make a grid round it, the four corners hold almost nothing, and the whole district is mirrored: the malls are on the wrong side of the road. This puts ION, Wisma Atria and Ngee Ann City on the south side and TANGS, Somerset plaza and Emerald Hill on the north, as in the real street. The boulevard turns at Scotts junction and again past Ngee Ann City, so neither end sees the other. Orchard Turn bows behind the malls, Cairnhill Road runs behind TANGS to the top of Emerald Hill, and the terraces follow a lane that bends up from Peranakan Place.',
  threads: { sketch: 'orchard-bends-1-sketch', ground: 'orchard-bends-2-ground', massing: 'orchard-bends-3-massing' },
  sketch: {
    places: [
      { id: 'tanglin', name: 'Tanglin end', at: [-236, -88], radius: 15, role: 'spawn', note: 'One team starts here, in a hotel forecourt where the boulevard comes in under the trees.' },
      { id: 'dhoby', name: 'Dhoby Ghaut', at: [240, 124], radius: 16, role: 'spawn', note: 'The other team starts here, on a station plaza at the far end. Today this corner is empty.' },
      { id: 'scotts', name: 'Scotts junction', at: [-168, -6], radius: 14, role: 'objective', note: 'The boulevard turns here, between the glass corner of ION and the green eaves of TANGS. From either leg you see the junction and no further.' },
      { id: 'crossing', name: 'Orchard crossing', at: [-4, 0], radius: 14, role: 'objective', note: 'Stays: the middle of the boulevard, the station entrance, the small team arena and the stretch that floods.' },
      { id: 'peranakan', name: 'Peranakan Place', at: [130, -22], radius: 14, role: 'objective', note: 'New. A small court of shophouse bars at the foot of Emerald Hill, where the boulevard starts its second turn.' },
      { id: 'ion', name: 'ION Orchard', at: [-115, 62], radius: 24, role: 'landmark', note: 'Crosses to the south side, its real one. The atrium and its two gallery floors stay as they are built.' },
      { id: 'wisma', name: 'Wisma Atria', at: [0, 62], radius: 22, role: 'landmark', note: 'Crosses to the south side with the bookshop at the back and the gallery links to the malls either side.' },
      { id: 'ngee-ann', name: 'Ngee Ann City', at: [117, 62], radius: 24, role: 'landmark', note: 'Crosses to the south side: the twin towers, the galleries and the tiled square in front.' },
      { id: 'tangs', name: 'TANGS', at: [-115, -68], radius: 22, role: 'landmark', note: 'Crosses to the north side, on the Scotts Road corner. It is the one big store you cannot walk into; opening it is left for later.' },
      { id: 'somerset', name: 'Somerset plaza', at: [0, -66], radius: 22, role: 'quarter', note: 'Crosses to the north side: the screen wall, the steps and the skate bowl.' },
      { id: 'paterson', name: 'Paterson Road', at: [-204, 120], radius: 26, role: 'quarter', note: 'The hotel slab, and past it a second hotel on the corner where the road curves round behind ION. Today that corner is bare.' },
      { id: 'orchard-turn', name: 'Orchard Turn', at: [-20, 152], radius: 26, role: 'quarter', note: 'The street behind the malls bows instead of running straight: rear doors, loading docks and a row of shophouses across the way. The sheltered way round the boulevard.' },
      { id: 'scotts-road', name: 'Scotts Road', at: [-184, -138], radius: 26, role: 'quarter', note: 'Hotels that front the road, each with a porch and a driveway, as the road curves away from the junction. Today this corner is a lawn.' },
      { id: 'cairnhill', name: 'Cairnhill', at: [-10, -152], radius: 26, role: 'quarter', note: 'A road that rises behind TANGS and Somerset plaza to the top of Emerald Hill, with flats on street blocks along it.' },
      { id: 'emerald', name: 'Emerald Hill', at: [138, -112], radius: 30, role: 'quarter', note: 'The two terrace rows stop being a straight pair. They follow a lane that bends and climbs from Peranakan Place, with porches and garden walls to fight along, and the top of the hill fills the empty corner.' },
      { id: 'green', name: 'Dhoby Ghaut green', at: [205, -62], radius: 24, role: 'quarter', note: 'Stops being a bare strip between two roads: paths, more trees, and the bandstand at its foot, where it ends the view down the boulevard.' },
    ],
    links: [
      { from: 'tanglin', to: 'scotts', kind: 'main', via: [[-212, -36]] },
      { from: 'scotts', to: 'crossing', kind: 'main', via: [[-90, 2]] },
      { from: 'crossing', to: 'peranakan', kind: 'main', via: [[66, 2]] },
      { from: 'peranakan', to: 'dhoby', kind: 'main', via: [[176, 12], [200, 78]] },
      { from: 'scotts', to: 'paterson', kind: 'side', via: [[-184, 56]] },
      { from: 'paterson', to: 'orchard-turn', kind: 'side', via: [[-128, 168]] },
      { from: 'orchard-turn', to: 'dhoby', kind: 'side', via: [[92, 172], [180, 150]] },
      { from: 'tanglin', to: 'scotts-road', kind: 'side', via: [[-214, -104]] },
      { from: 'scotts-road', to: 'cairnhill', kind: 'side', via: [[-110, -142]] },
      { from: 'cairnhill', to: 'emerald', kind: 'side', via: [[62, -156], [112, -150]] },
      { from: 'emerald', to: 'green', kind: 'side', via: [[178, -100]] },
      { from: 'green', to: 'dhoby', kind: 'side', via: [[235, -6], [235, 90]] },
      { from: 'peranakan', to: 'emerald', kind: 'side', via: [[114, -62]] },
      { from: 'peranakan', to: 'ngee-ann', kind: 'side' },
      { from: 'scotts', to: 'ion', kind: 'side', via: [[-146, 26]] },
      { from: 'ion', to: 'wisma', kind: 'side', via: [[-58, 92]] },
      { from: 'wisma', to: 'ngee-ann', kind: 'side', via: [[58, 92]] },
      { from: 'crossing', to: 'wisma', kind: 'side' },
      { from: 'wisma', to: 'orchard-turn', kind: 'side', via: [[-22, 112]] },
      { from: 'crossing', to: 'somerset', kind: 'side' },
      { from: 'somerset', to: 'cairnhill', kind: 'side', via: [[14, -112]] },
      { from: 'scotts-road', to: 'somerset', kind: 'side', via: [[-110, -120], [-56, -106]] },
    ],
  },
  ground: {
    areas: [
      { id: 'green-lawn', kind: 'planting', name: 'Dhoby Ghaut green', outline: [[198, -4], [230, 4], [256, -10], [256, -116], [236, -126], [200, -138], [184, -118], [178, -60], [184, -24]] },
      { id: 'emerald-gardens', kind: 'planting', name: 'Emerald gardens', outline: [[144, -82], [174, -84], [178, -116], [160, -128], [146, -112]] },
      { id: 'cairnhill-rise', kind: 'planting', outline: [[42, -106], [92, -104], [104, -130], [96, -140], [44, -134]] },
      { id: 'cairnhill-verge', kind: 'planting', smooth: false, outline: strip(CAIRNHILL, 6, 14, 0.5, 5.5) },
      { id: 'slab-garden', kind: 'planting', name: 'Hotel garden', smooth: false, outline: box(-256, 30, -220, 104) },
      { id: 'paterson-corner', kind: 'planting', outline: [[-256, 112], [-230, 112], [-228, 160], [-206, 198], [-256, 200]] },
      { id: 'scotts-gardens', kind: 'planting', outline: [[-256, -200], [-200, -200], [-214, -160], [-256, -156]] },
      { id: 'somerset-trees', kind: 'planting', smooth: false, outline: [[160, 100], [176, 100], [168, 52], [160, 42]] },
      ...VERGES.flatMap(([from, to], i) => [-1, 1].map(side => ({ id: `verge-${i + 1}-${side < 0 ? 'north' : 'south'}`, kind: 'planting' as const, smooth: false, outline: strip(BOULEVARD, side * 9.5, side * 13.5, from, to) }))),
      { id: 'mall-yards', kind: 'pavement', name: 'Service yards', smooth: false, outline: [[-148, 104], [157, 107], [150, 134], [60, 142], [-40, 148], [-140, 140]] },
      { id: 'ngee-ann-square', kind: 'plaza', name: 'Ngee Ann square', smooth: false, outline: box(78, 16, 156, 33) },
      { id: 'somerset-floor', kind: 'plaza', name: 'Somerset plaza', smooth: false, outline: box(-37, -111, 37, -29) },
      { id: 'peranakan-court', kind: 'plaza', name: 'Peranakan Place', outline: oval(128, -30, 12, 11) },
      { id: 'tanglin-forecourt', kind: 'plaza', name: 'Tanglin forecourt', outline: oval(-236, -88, 14, 14) },
      { id: 'station-plaza', kind: 'plaza', name: 'Dhoby Ghaut plaza', outline: oval(240, 124, 15, 20) },
    ],
    streets: [
      { id: 'boulevard', name: 'Orchard Road', kind: 'road', width: 16, pavement: 1.5, path: BOULEVARD },
      { id: 'turn', name: 'Orchard Turn', kind: 'road', width: 10, path: TURN },
      { id: 'scotts-street', name: 'Scotts Road', kind: 'road', width: 10, path: SCOTTS },
      { id: 'cairnhill-road', name: 'Cairnhill Road', kind: 'road', width: 8, path: CAIRNHILL },
      { id: 'emerald-hill-road', name: 'Emerald Hill Road', kind: 'walk', width: 7, path: EMERALD },
      { id: 'orchard-link', name: 'Orchard Link', kind: 'walk', width: 6, path: [[-58, 18], [-60, 60], [-56, 104], [-58, 140], [-64, 154]] },
      { id: 'service-lane', name: 'Service lane', kind: 'walk', width: 6, path: [[56, 18], [54, 60], [57, 104], [60, 140], [64, 152]] },
      { id: 'cuppage', kind: 'walk', width: 7, path: [[-66, -18], [-68, -60], [-64, -100], [-58, -132]] },
      { id: 'hill-steps', kind: 'walk', width: 4, path: [[126, -110], [150, -100], [186, -98]] },
      { id: 'green-path', kind: 'walk', width: 4, path: [[204, -8], [214, -50], [204, -96], [216, -124]] },
      { id: 'arcade', name: 'Arcade', kind: 'walk', width: 6, smooth: false, path: [[235, -2], [235, 102]] },
    ],
    blocks: [
      // The three malls, on the south side. Each is the built mall turned to face north across the boulevard.
      { id: 'ion-mall', name: 'ION Orchard', smooth: false, height: 24, outline: box(-148, 24, -82, 104) },
      { id: 'ion-tower', smooth: false, height: 80, base: 24, outline: box(-124, 56, -94, 90) },
      { id: 'wisma-mall', name: 'Wisma Atria', smooth: false, height: 20, outline: box(-34, 27, 34, 103) },
      { id: 'wisma-tower', smooth: false, height: 64, base: 20, outline: box(-18, 63, 18, 97) },
      { id: 'ngee-ann-mall', name: 'Ngee Ann City', smooth: false, height: 17, outline: box(77, 33, 157, 107) },
      { id: 'ngee-ann-tower-west', smooth: false, height: 86, base: 17, outline: box(84, 56, 112, 86) },
      { id: 'ngee-ann-tower-east', smooth: false, height: 86, base: 17, outline: box(122, 56, 150, 86) },
      { id: 'orchard-station', name: 'Orchard station', smooth: false, height: 3.5, outline: box(-39.5, 12, -26.5, 20) },
      { id: 'somerset-station', name: 'Somerset station', smooth: false, height: 3.5, outline: box(140.5, 14, 153.5, 22) },
      // Behind the malls: docks on the inside of Orchard Turn, a shophouse row on the outside.
      { id: 'ion-dock', name: 'Loading docks', smooth: false, height: 8, outline: strip(TURN, -8, -28, 4.6, 5.55) },
      { id: 'wisma-car-park', name: 'Car park', smooth: false, height: 14, outline: strip(TURN, -8, -28, 5.85, 7.45) },
      { id: 'ngee-ann-dock', smooth: false, height: 8, outline: strip(TURN, -8, -28, 7.85, 9.3) },
      ...row('turn-row', 'Orchard Turn shophouses', TURN, 8, 24, 12, [[4.4, 5.3], [5.45, 6.4], [6.55, 7.5], [7.65, 8.6], [8.75, 9.6], [9.75, 10]]),
      // Paterson Road and the Tanglin end.
      { id: 'hotel-slab', name: 'Hotel', smooth: false, height: 52, outline: box(-214, 16, -190, 104) },
      { id: 'paterson-hotel', name: 'Paterson hotel', smooth: false, height: 44, outline: strip(TURN, 9, 44, 2.45, 3.8) },
      { id: 'wheelock', name: 'Corner block', smooth: false, height: 30, outline: [[-256, 24], [-222, 24], [-222, -2], [-240, -20], [-256, -34]] },
      { id: 'tanglin-hotel', name: 'Tanglin hotel', smooth: false, height: 24, outline: box(-256, -150, -226, -106) },
      // The north side: TANGS on the Scotts Road corner, Cuppage Terrace, Somerset plaza, Centrepoint.
      { id: 'tangs-store', name: 'TANGS', smooth: false, height: 30, outline: box(-150, -107, -80, -33) },
      { id: 'tangs-hotel', smooth: false, height: 89, base: 30, outline: box(-127, -91, -97, -61) },
      { id: 'cuppage-terrace-south', name: 'Cuppage Terrace', smooth: false, height: 12, outline: box(-54, -68, -40, -34) },
      { id: 'cuppage-terrace-north', smooth: false, height: 12, outline: box(-54, -104, -40, -72) },
      { id: 'somerset-block', smooth: false, height: 28, outline: box(11, -78, 37, -30) },
      { id: 'somerset-screen', smooth: false, height: 20, outline: box(-34, -41.5, 2, -38.5) },
      { id: 'centrepoint-south', name: 'Centrepoint', smooth: false, height: 26, outline: box(44, -60, 86, -28) },
      { id: 'centrepoint-north', smooth: false, height: 26, outline: box(44, -100, 86, -66) },
      { id: 'orchard-point', name: 'Orchard Point', smooth: false, height: 22, outline: [[146, -24], [176, -10], [184, -40], [178, -76], [148, -76]] },
      // Scotts Road: three hotels that front the road, with driveways between.
      { id: 'scotts-hotel-1', name: 'Scotts Road hotels', smooth: false, height: 40, outline: strip(SCOTTS, -9, -36, 1.2, 2) },
      { id: 'scotts-hotel-2', smooth: false, height: 56, outline: strip(SCOTTS, -9, -40, 2.25, 3.1) },
      { id: 'scotts-hotel-3', smooth: false, height: 30, outline: strip(SCOTTS, -9, -34, 3.3, 4.3) },
      // Cairnhill: flats on street blocks along the back road, two with towers, then terraces at the top of the hill.
      ...row('cairnhill-flats', 'Cairnhill flats', CAIRNHILL, -8, -34, 12, [[0.8, 1.6], [1.75, 2.7], [2.85, 3.8], [3.95, 4.9], [5.05, 5.9]]),
      { id: 'cairnhill-tower-west', smooth: false, height: 60, base: 12, outline: strip(CAIRNHILL, -12, -30, 2, 2.45) },
      { id: 'cairnhill-tower-east', smooth: false, height: 60, base: 12, outline: strip(CAIRNHILL, -12, -30, 4.2, 4.65) },
      ...row('hilltop', 'Hilltop terraces', CAIRNHILL, -7, -23, 12, [[6.1, 6.9], [7.15, 8], [8.15, 9]]),
      // Emerald Hill: terraces both sides of the bent lane, with gaps for porches and the steps to the green.
      ...row('emerald-east', 'Emerald Hill terraces', EMERALD, 4, 20, 12, [[0.15, 1.4], [1.55, 2.7], [2.85, 3.9], [4.05, 4.8]]),
      ...row('emerald-west', undefined, EMERALD, -4, -20, 12, [[0.15, 1.2], [1.35, 2.5], [2.65, 3.8], [3.95, 4.75]]),
      // Dhoby Ghaut: the bandstand at the foot of the green and in line with the boulevard's middle stretch, a mall in two halves with an arcade through it, the station.
      { id: 'bandstand', name: 'Bandstand', height: 7, outline: oval(214, -8, 10, 10) },
      { id: 'plaza-singapura-west', name: 'Plaza Singapura', smooth: false, height: 28, outline: [[204, 6], [232, 6], [232, 92], [220, 92], [210, 50]] },
      { id: 'plaza-singapura-east', smooth: false, height: 28, outline: box(238, 6, 256, 92) },
      { id: 'dhoby-station', name: 'Dhoby Ghaut station', smooth: false, height: 6, outline: box(234, 152, 256, 166) },
    ],
  },
};
