/** Orchard's streets, open ground and street rows as built, from the `bends` plan (src/plans/orchard-bends.ts; the
 * owner let the sketch and ground plan run through to a build on 2026-12-15). The scene lays these out and the map
 * draws them; the plan file is the proposal and is not read by the game, so a later change to the drawing does not
 * move a built street. What the build does differently from the drawing is listed in docs/ORCHARD.md. */
import { planPath, smoothPlanLine, streetPavement, type PlanArea, type PlanPoint, type PlanStreet } from './level-plan';
import { createKerbedStreets, type KerbedStreets, type StreetFinish, type StreetOut } from './kerbed-streets';
import { roadOut } from './roads-out';

const box = (x0: number, z0: number, x1: number, z1: number): PlanPoint[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const oval = (x: number, z: number, rx: number, rz: number, n = 14): PlanPoint[] => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * rx, z + Math.sin(i / n * Math.PI * 2) * rz] as const);

const STEPS = 8;
/** A line beside a street, `offset` metres from its centre (positive on the right of travel), between two places
 * counted along the street's own points. `every` is how many of the smoothed steps go by between points kept. */
export function orchardEdge(path: readonly PlanPoint[], offset: number, from: number, to: number, every = 1): PlanPoint[] {
  const line = smoothPlanLine(path, false, STEPS), a = Math.round(from * STEPS), b = Math.round(to * STEPS), out: PlanPoint[] = [];
  for (let i = a; i <= b; i++) {
    if ((i - a) % every && i !== b) continue;
    const before = line[Math.max(0, i - 1)], after = line[Math.min(line.length - 1, i + 1)];
    const dx = after[0] - before[0], dz = after[1] - before[1], length = Math.hypot(dx, dz) || 1;
    out.push([Math.round((line[i][0] - dz / length * offset) * 10) / 10, Math.round((line[i][1] + dx / length * offset) * 10) / 10]);
  }
  return out;
}
const strip = (path: readonly PlanPoint[], near: number, far: number, from: number, to: number): PlanPoint[] => [...orchardEdge(path, near, from, to), ...orchardEdge(path, far, from, to).reverse()];

export const ORCHARD_BOULEVARD: PlanPoint[] = [[-257, -56], [-253, -56], [-249, -55.8], [-243, -53.8], [-235, -48.4], [-226, -39.4], [-214, -28.4], [-200, -18], [-168, -4], [-120, 0], [-40, 0], [40, 0], [120, 0], [150, 2], [174, 16], [190, 46], [198, 90], [204, 130]];
const TURN: PlanPoint[] = [[-168, -4], [-174, 48], [-178, 96], [-170, 132], [-146, 152], [-100, 160], [-40, 164], [20, 164], [80, 158], [140, 148], [180, 140], [204, 128]];
const SCOTTS: PlanPoint[] = [[-168, -4], [-170, -48], [-178, -96], [-176, -140], [-163, -174], [-157, -184.6], [-153.4, -192.4], [-152.1, -197.6], [-152, -202], [-152, -207], [-152, -215], [-152, -237]];
const CAIRNHILL: PlanPoint[] = [[-177, -112], [-150, -126], [-100, -134], [-40, -140], [20, -144], [70, -150], [112, -158], [152, -160], [190, -156], [226, -140], [258, -132]];
const EMERALD: PlanPoint[] = [[126, -40], [116, -64], [114, -92], [128, -116], [148, -134], [154, -158]];
/** Where the rain trees' grass verge runs along the boulevard, counted along its points: broken at the junctions,
 * the lanes and the station entrances. */
export const ORCHARD_VERGES: readonly (readonly [number, number])[] = [[5.3, 7.6], [8.4, 9.6], [9.9, 10.4], [10.6, 11.15], [11.35, 12.55], [14.3, 16.8]];

export const ORCHARD_AREAS: readonly PlanArea[] = [
  { id: 'green-lawn', kind: 'planting', name: 'Dhoby Ghaut green', outline: [[198, -4], [230, 4], [256, -10], [256, -116], [236, -126], [200, -138], [184, -118], [178, -60], [184, -24]] },
  { id: 'emerald-gardens', kind: 'planting', name: 'Emerald gardens', outline: [[144, -82], [174, -84], [178, -116], [160, -128], [146, -112]] },
  { id: 'cairnhill-rise', kind: 'planting', outline: [[42, -106], [92, -104], [104, -130], [96, -140], [44, -134]] },
  { id: 'cairnhill-verge', kind: 'planting', smooth: false, outline: strip(CAIRNHILL, 6, 14, 0.5, 5.5) },
  { id: 'slab-garden', kind: 'planting', name: 'Hotel garden', smooth: false, outline: box(-256, 30, -220, 104) },
  { id: 'paterson-corner', kind: 'planting', outline: [[-256, 112], [-230, 112], [-228, 160], [-206, 198], [-256, 200]] },
  { id: 'scotts-gardens', kind: 'planting', outline: [[-256, -200], [-200, -200], [-214, -160], [-256, -156]] },
  { id: 'somerset-trees', kind: 'planting', smooth: false, outline: [[160, 100], [176, 100], [168, 52], [160, 42]] },
  ...ORCHARD_VERGES.flatMap(([from, to], i) => [-1, 1].map(side => ({ id: `verge-${i + 1}-${side < 0 ? 'north' : 'south'}`, kind: 'planting' as const, smooth: false, outline: strip(ORCHARD_BOULEVARD, side * 9.5, side * 13.5, from, to) }))),
  { id: 'mall-yards', kind: 'pavement', name: 'Service yards', smooth: false, outline: [[-148, 104], [157, 107], [150, 134], [60, 142], [-40, 148], [-140, 140]] },
  { id: 'ngee-ann-square', kind: 'plaza', name: 'Ngee Ann square', smooth: false, outline: box(78, 16, 156, 33) },
  { id: 'somerset-floor', kind: 'plaza', name: 'Somerset plaza', smooth: false, outline: box(-37, -111, 37, -29) },
  { id: 'peranakan-court', kind: 'plaza', name: 'Peranakan Place', outline: oval(128, -30, 12, 11) },
  { id: 'tanglin-forecourt', kind: 'plaza', name: 'Tanglin forecourt', outline: oval(-236, -88, 14, 14) },
  { id: 'station-plaza', kind: 'plaza', name: 'Dhoby Ghaut plaza', outline: oval(240, 124, 15, 20) },
];

export const ORCHARD_STREETS: readonly PlanStreet[] = [
  { id: 'boulevard', name: 'Orchard Road', kind: 'road', width: 16, pavement: 1.5, path: [[-292, -56], [-272, -56], [-262, -56], ...ORCHARD_BOULEVARD] },
  // Orchard Road's two ways on: Bras Basah Road to Chinatown and Selegie Road to Little India.
  { id: 'bras-basah', name: 'Bras Basah Road', kind: 'road', width: 15, path: [[203.6, 126], [206.4, 141], [212, 160], [219.6, 178], [225, 188.6], [227.4, 194.6], [228, 198.5], [228, 202], [228, 207], [228, 215], [228, 237]] },
  { id: 'selegie', name: 'Selegie Road', kind: 'road', width: 10, path: [[204, 128], [218, 130.8], [230, 129], [241, 125.8], [248, 124.3], [253, 124], [257, 124], [262, 124], [270, 124], [292, 124]] },
  { id: 'turn', name: 'Orchard Turn', kind: 'road', width: 10, path: TURN },
  { id: 'scotts-street', name: 'Scotts Road', kind: 'road', width: 10, path: SCOTTS },
  { id: 'cairnhill-road', name: 'Cairnhill Road', kind: 'road', width: 8, path: CAIRNHILL },
  { id: 'emerald-hill-road', name: 'Emerald Hill Road', kind: 'walk', width: 7, path: EMERALD },
  { id: 'orchard-link', name: 'Orchard Link', kind: 'walk', width: 6, path: [[-58, 18], [-60, 60], [-56, 104], [-58, 140], [-64, 154]] },
  { id: 'service-lane', name: 'Service lane', kind: 'walk', width: 6, path: [[56, 18], [54, 60], [57, 104], [60, 140], [64, 152]] },
  { id: 'cuppage', name: 'Cuppage Road', kind: 'walk', width: 7, path: [[-66, -18], [-68, -60], [-64, -100], [-58, -132]] },
  // The steps leave the lane square through a gap in the east row, where the drawing ran them across the row.
  { id: 'hill-steps', kind: 'walk', width: 4, smooth: false, path: [...orchardEdge(EMERALD, 0, 2.68, 2.68), ...orchardEdge(EMERALD, 26, 2.68, 2.68), [166, -100], [186, -98]] },
  { id: 'green-path', kind: 'walk', width: 4, path: [[198, -22], [214, -50], [204, -96], [216, -124]] },
  { id: 'arcade', name: 'Arcade', kind: 'walk', width: 6, smooth: false, path: [[235, -2], [235, 102]] },
];
export const orchardStreet = (id: string) => ORCHARD_STREETS.find(street => street.id === id)!;

/**
 * How each road's edges are finished (kerbed-streets), within the pavement the plan gives it: Orchard Road's granite
 * footway runs to the grass verges and their rain trees; Scotts Road's hotels have a clipped verge and pavers; the
 * service road behind the malls and Cairnhill's back road have painted kerbs and plain concrete.
 */
const FINISH: Record<string, StreetFinish & { vergeWidth?: number; outs?: readonly StreetOut[] }> = {
  boulevard: { kerb: 'plain', verge: 'none', footway: 'pavers', outs: [roadOut('orchard-to-botanic-gardens')] },
  'bras-basah': { kerb: 'plain', verge: 'none', footway: 'pavers', outs: [roadOut('orchard-to-chinatown')] },
  selegie: { kerb: 'plain', verge: 'none', footway: 'concrete', outs: [roadOut('orchard-to-little-india')] },
  turn: { kerb: 'painted', verge: 'none', footway: 'concrete' },
  'scotts-street': { kerb: 'plain', verge: 'hedge', vergeWidth: 1.2, footway: 'pavers', outs: [roadOut('orchard-to-toa-payoh')] },
  'cairnhill-road': { kerb: 'painted', verge: 'none', footway: 'concrete' },
};
/** The roads at street level: carriageways a kerb below the pavements, and the zebras where the lanes and the station
 * meet the boulevard. Orchard Road is one way, with its own lane lines and no centre line. */
export const ORCHARD_KERBED: KerbedStreets = createKerbedStreets(ORCHARD_STREETS.filter(street => street.kind === 'road').map(street => {
  const finish = FINISH[street.id];
  return { id: street.id, name: street.name, line: planPath(street), width: street.width, ...finish, footwayWidth: streetPavement(street) - (finish.verge === 'none' ? 0 : finish.vergeWidth ?? 1.5), centre: street.id !== 'boulevard' };
}), [['boulevard', -62, 0], ['boulevard', -8, 0], ['boulevard', 56, 0]]);

/** A row of buildings whose front follows a street. `front` runs so the buildings stand on the left of travel and
 * face right, onto the street; each stretch between two points is one straight piece. */
export interface OrchardRow { id: string; kind: 'terrace' | 'shophouse' | 'flats' | 'hotel' | 'dock' | 'car-park'; front: PlanPoint[]; depth: number; height: number; name?: string }
/** A row on the left of a street keeps the street's direction; one on its right runs back the other way. */
const rowFront = (path: readonly PlanPoint[], near: number, from: number, to: number, every: number) => near < 0 ? orchardEdge(path, near, from, to, every) : orchardEdge(path, near, from, to, every).reverse();
const rows = (id: string, kind: OrchardRow['kind'], path: readonly PlanPoint[], near: number, far: number, height: number, cuts: readonly (readonly [number, number])[], every = 4, name?: string): OrchardRow[] =>
  cuts.map(([from, to], i) => ({ id: `${id}-${i + 1}`, kind, front: rowFront(path, near, from, to, every), depth: Math.abs(far - near), height, ...(name && !i ? { name } : {}) }));

export const ORCHARD_ROWS: readonly OrchardRow[] = [
  // Behind the malls: docks and a car park on the inside of Orchard Turn, shophouses across the street.
  ...rows('ion-dock', 'dock', TURN, -8, -28, 8, [[4.6, 5.55]], 8),
  ...rows('wisma-car-park', 'car-park', TURN, -8, -28, 14, [[5.85, 7.45]], 8),
  ...rows('ngee-ann-dock', 'dock', TURN, -8, -28, 8, [[7.85, 9.3]], 8),
  ...rows('turn-row', 'shophouse', TURN, 8, 24, 12, [[4.4, 5.3], [5.45, 6.4], [6.55, 7.5], [7.65, 8.6], [8.75, 9.6], [9.75, 10]]),
  ...rows('paterson-hotel', 'hotel', TURN, 9, 44, 44, [[2.45, 3.8]], 4, 'PATERSON HOTEL'),
  // Scotts Road: three hotels that front the road, with driveways between.
  ...rows('scotts-hotel-a', 'hotel', SCOTTS, -9, -36, 40, [[1.2, 2]], 8, 'SCOTTS HOTEL'),
  ...rows('scotts-hotel-b', 'hotel', SCOTTS, -9, -40, 56, [[2.25, 3.1]], 8, 'THE ROYAL'),
  ...rows('scotts-hotel-c', 'hotel', SCOTTS, -9, -34, 30, [[3.3, 4.3]], 8, 'NEWTON INN'),
  // Cairnhill: flats on street blocks along the back road, then terraces at the top of the hill.
  ...rows('cairnhill-flats', 'flats', CAIRNHILL, -8, -34, 12, [[0.8, 1.6], [1.75, 2.7], [2.85, 3.8], [3.95, 4.9], [5.05, 5.9]], 8),
  ...rows('hilltop', 'terrace', CAIRNHILL, -7, -23, 12, [[6.1, 6.9], [7.15, 8], [8.15, 9]]),
  // Emerald Hill: terraces both sides of the bent lane, with gaps for porches and the steps to the green.
  ...rows('emerald-east', 'terrace', EMERALD, 4, 20, 12, [[0.15, 1.4], [1.55, 2.5], [2.86, 3.9], [4.05, 4.8]]),
  ...rows('emerald-west', 'terrace', EMERALD, -4, -20, 12, [[0.15, 1.2], [1.35, 2.5], [2.65, 3.8], [3.95, 4.75]]),
];
/** The two towers that stand on the Cairnhill flats: a line along the road, as a row's front. */
export const ORCHARD_CAIRNHILL_TOWERS: readonly PlanPoint[][] = [orchardEdge(CAIRNHILL, -12, 2, 2.45, 8), orchardEdge(CAIRNHILL, -12, 4.2, 4.65, 8)];

/** The streets a map, the lamps and the street furniture follow: every road. */
export const ORCHARD_MAP_ROADS = ORCHARD_STREETS.filter(street => street.kind === 'road')
  .map(street => ({ points: planPath(street, 3)
    // The plan draws its roads out to the district's edge; a car cannot stand on the edge, so the map's line stops short of it.
    .map(([x, z]) => ({ x: Math.round(Math.max(-252, Math.min(252, x)) * 10) / 10, z: Math.round(Math.max(-198, Math.min(198, z)) * 10) / 10 }))
    .filter((point, i, all) => !i || point.x !== all[i - 1].x || point.z !== all[i - 1].z) }));
