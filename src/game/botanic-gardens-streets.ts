/**
 * The town roads round the Botanic Gardens at street level (kerbed-streets, docs/STREET-LEVEL.md): carriageways a
 * kerb below their pavements, with kerbs, verges, footways and road paint. Each runs on past the map's edge, so the
 * corners are crossroads and a road is not seen to stop at the boundary.
 *
 * - Bukit Timah Road along the north: the busy trunk road, grey kerbs and a clipped hedge in its verge on both sides,
 *   a concrete footway behind it.
 * - Cluny Road along the east: the old tree-lined road past the rain forest, grey kerbs and a grass verge under big
 *   trees, a concrete footway.
 * - Holland Road along the south, past Tanglin Gate: grey kerbs and granite pavers to the kerb, as the gate's
 *   forecourt is paved.
 * - Tyersall Avenue along the west: a quiet road, kerbs painted black and white, a grass verge and a concrete path.
 *
 * - Adam Road from the north and Nassim Road from the east: short ends of the roads to Bukit Timah and to Orchard
 *   (docs/PASSAGES.md). The road each one joins bends into the gardens to make room for it.
 *
 * The ring road through the gardens and every path inside them are park ways, not town roads: they stay as they are,
 * draped on the ground with no kerb. Where the ring road comes out on Cluny Road and Tyersall Avenue the footway runs on
 * across its mouth, as it does across a park's gate.
 *
 * Data only; the edge comes from the ground's module.
 */
import { createKerbedStreets, type CrossingPoint, type KerbedStreet, type KerbedStreets } from './kerbed-streets';
import type { PlanPoint } from './level-plan';
import { BOTANIC_EDGE, bukitTimahRoadZ, clunyRoadX } from './botanic-gardens-ground';
import { roadOut } from './roads-out';

const E = BOTANIC_EDGE, WIDTH = 12;
/** How far past the map's edge the roads run: far enough that their ends are lost in the haze. */
export const BOTANIC_STREET_RUN = { x: 275, z: 328 } as const;
const along = (axis: 'x' | 'z', at: number, from: number, to: number, step = 10): PlanPoint[] => {
  const n = Math.ceil(Math.abs(to - from) / step);
  return Array.from({ length: n + 1 }, (_, i) => { const v = from + (to - from) * i / n; return axis === 'x' ? [v, at] as const : [at, v] as const; });
};
const R = BOTANIC_STREET_RUN;
export const BOTANIC_STREETS: readonly KerbedStreet[] = [
  { id: 'bukit-timah-road', line: along('x', -E.z, -R.x, R.x, 5).map(([x]) => [x, bukitTimahRoadZ(x)] as const), width: WIDTH, kerb: 'plain', verge: 'hedge', vergeWidth: 1.2, footway: 'concrete', footwayWidth: 2 },
  { id: 'holland-road', line: along('x', E.z, -R.x, R.x), width: WIDTH, kerb: 'plain', verge: 'none', footway: 'pavers', footwayWidth: 3 },
  { id: 'cluny-road', line: along('z', E.x, -R.z, R.z, 5).map(([, z]) => [clunyRoadX(z), z] as const), width: WIDTH, kerb: 'plain', verge: 'grass', vergeWidth: 2, footway: 'concrete', footwayWidth: 1.4 },
  { id: 'tyersall-avenue', line: along('z', -E.x, -R.z, R.z), width: WIDTH, kerb: 'painted', verge: 'grass', vergeWidth: 1.2, footway: 'concrete', footwayWidth: 1.8 },
  { id: 'adam-road', line: [[80, -243], [80, -250], [80, -258], [80, -262], [80, -270], [80, -300], [80, -R.z]], width: 9, kerb: 'plain', verge: 'none', footway: 'concrete', footwayWidth: 2, outs: [roadOut('botanic-gardens-to-bukit-timah')] },
  { id: 'nassim-road', line: [[191, 168], [198, 168], [208, 168], [212, 168], [220, 168], [245, 168], [R.x, 168]], width: 10, kerb: 'plain', verge: 'none', footway: 'concrete', footwayWidth: 2, outs: [roadOut('botanic-gardens-to-orchard')] },
];
/** The land the street ground is cut out of: the roads' whole run. */
export const BOTANIC_STREET_LAND: readonly PlanPoint[] = [[-R.x - 1, -R.z - 1], [R.x + 1, -R.z - 1], [R.x + 1, R.z + 1], [-R.x - 1, R.z + 1]];
/**
 * Zebras where the gates meet the roads: Tanglin Gate's court on Holland Road, Nassim Gate's concourse on Bukit
 * Timah Road, and on Cluny Road and Tyersall Avenue where the rain forest's flank path and the Swan Lake walk come
 * near the edge, each well clear of the corners and of the ring road's mouth.
 */
export const BOTANIC_CROSSINGS: readonly CrossingPoint[] = [
  ['holland-road', 56, E.z], ['bukit-timah-road', 150, -E.z], ['cluny-road', E.x, -150], ['tyersall-avenue', -E.x, 190],
];
export const BOTANIC_KERBED: KerbedStreets = createKerbedStreets(BOTANIC_STREETS, BOTANIC_CROSSINGS);
