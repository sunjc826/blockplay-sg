/** Queenstown's streets as built: one straight avenue under the viaduct, the estate lane south of the station, and
 * six roads that bend. They replaced two square ring roads in December 2026 (docs/QUEENSTOWN-LANDSCAPE.md,
 * "Bent roads"). Authored lines, not surveyed streets; the names are real Queenstown names placed loosely.
 * The terrain grades to these lines, the scene paves them and the map draws them, so there is one road shape. */
import { roadOut } from './roads-out';
import { createKerbedStreets, type CrossingPoint, type KerbedStreet, type KerbedStreets, type StreetFinish } from './kerbed-streets';
import type { PlanPoint } from './level-plan';

type Point = readonly [number, number];
export interface QueenstownRoad { id: string; name: string; width: number; /** Kerbed pavement each side, metres. */ pavement: number; line: readonly Point[] }

/** Uniform Catmull-Rom through the control points, so the built line passes through every point given. */
function bend(points: readonly Point[], steps = 6): Point[] {
  const n = points.length, at = (i: number) => points[Math.max(0, Math.min(n - 1, i))], out: Point[] = [];
  for (let i = 0; i < n - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      const axis = (k: 0 | 1) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3);
      out.push([axis(0), axis(1)]);
    }
  }
  out.push(points[n - 1]);
  return out;
}
const straight = (a: Point, b: Point, step = 12): Point[] => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step); return Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n] as const); };

export const QUEENSTOWN_ROADS: readonly QueenstownRoad[] = [
  { id: 'commonwealth-avenue', name: 'Commonwealth Avenue', width: 24, pavement: 3, line: straight([-258, 22], [258, 22]) },
  { id: 'mei-ling-street', name: 'Mei Ling Street', width: 12, pavement: 0, line: straight([-15, 34], [-15, 190]) },
  { id: 'margaret-drive', name: 'Margaret Drive', width: 9, pavement: 2.5, line: bend([[14, -211], [14, -205], [14, -201], [12.6, -194], [6, -181], [2, -166], [-10, -134], [-14, -100], [-11, -64], [-14, -30], [-6, -4], [-2, 10]]) },
  { id: 'commonwealth-crescent', name: 'Commonwealth Crescent', width: 9, pavement: 2.5, line: bend([[5, -179], [-50, -183], [-112, -187], [-150, -177], [-162, -146], [-158, -116], [-166, -88], [-174, -56], [-170, -22], [-158, 2], [-152, 10]]) },
  { id: 'stirling-road', name: 'Stirling Road', width: 7, pavement: 2.5, line: bend([[-161, -106], [-136, -109], [-90, -111], [-40, -106], [-13, -103]]) },
  { id: 'queens-crescent', name: 'Queen’s Crescent', width: 9, pavement: 2.5, line: bend([[-10, -133], [30, -128], [72, -126], [114, -128], [134, -106], [140, -60], [146, -16], [137, 10]]) },
  { id: 'strathmore-avenue', name: 'Strathmore Avenue', width: 9, pavement: 2.5, line: bend([[136, 34], [130, 58], [136, 98], [130, 132], [138, 160], [122, 184], [70, 194], [20, 193], [-15, 189.4], [-33, 189], [-43.5, 194], [-47.6, 202], [-48, 209], [-48, 211]]) },
  { id: 'commonwealth-drive', name: 'Commonwealth Drive', width: 8, pavement: 2.5, line: bend([[-258, -184], [-253, -184], [-248, -183.9], [-242, -183.3], [-231, -181], [-216, -177.4], [-198, -175.4], [-180, -176], [-168, -173.4], [-157.4, -169.4]]) },
  { id: 'alexandra-road', name: 'Alexandra Road', width: 9, pavement: 2.5, line: bend([[228, 34], [228, 50], [230, 66], [235.4, 78], [242, 85.8], [248, 89.3], [253, 90], [258, 90]]) },
  { id: 'tanglin-halt-road', name: 'Tanglin Halt Road', width: 9, pavement: 2.5, line: bend([[-151, 34], [-143, 48], [-134, 78], [-126, 100], [-100, 115], [-50, 115], [-15, 112]]) },
];

const segments = QUEENSTOWN_ROADS.flatMap(road => road.line.slice(1).map((b, i) => ({ road, ax: road.line[i][0], az: road.line[i][1], bx: b[0], bz: b[1] })));
const toSegment = (x: number, z: number, s: { ax: number; az: number; bx: number; bz: number }) => {
  const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - s.ax - dx * t, z - s.az - dz * t);
};
/** Metres from the nearest carriageway edge: negative on the asphalt. `except` leaves one road out. */
export function queenstownRoadEdge(x: number, z: number, except?: string) {
  let best = Infinity;
  for (const s of segments) {
    if (s.road.id === except) continue;
    // A cheap reject keeps the terrain build, which asks this for every vertex, quick.
    const reach = best + s.road.width / 2;
    if (x < Math.min(s.ax, s.bx) - reach || x > Math.max(s.ax, s.bx) + reach || z < Math.min(s.az, s.bz) - reach || z > Math.max(s.az, s.bz) + reach) continue;
    best = Math.min(best, toSegment(x, z, s) - s.road.width / 2);
  }
  return best;
}
export const onQueenstownRoad = (x: number, z: number, margin = 0, except?: string) => queenstownRoadEdge(x, z, except) <= margin;
/** The map's roads: the same lines, thinned so the map and the navigation anchors do not carry every sample,
 * and stopped short of the edge, where no car can stand. */
export const QUEENSTOWN_ROAD_MAP = QUEENSTOWN_ROADS.map(road => ({ points: road.line.filter((_, i) => i % 2 === 0 || i === road.line.length - 1).map(([x, z]) => ({ x: Math.max(-256, Math.min(256, x)), z: Math.max(-206, Math.min(206, z)) })).filter((p, i, all) => !i || p.x !== all[i - 1].x || p.z !== all[i - 1].z) }));

/**
 * The roads at street level (kerbed-streets, docs/STREET-LEVEL.md): carriageways a kerb below their pavements, laid
 * on the hillside. Commonwealth Avenue is two carriageways of three lanes either side of a raised median under the
 * viaduct, its piers standing in it, with gaps in the median where the side roads come in; grey kerbs, a grass verge
 * with trees and a wide concrete footway, as an old main road through an HDB town has. Margaret Drive, Queen's
 * Crescent and Strathmore Avenue are estate roads with grey kerbs and grass verges under rain trees; Commonwealth
 * Crescent has the same with its kerbs painted black and white. Stirling Road, Tanglin Halt Road and Mei Ling Street,
 * the estate lanes past the flats and the market, have painted kerbs and a concrete path to the kerb, nothing planted.
 * Old Queenstown is concrete everywhere: no granite.
 *
 * Each side road's line runs on into the avenue's near carriageway, so the two overlap and no kerb is left across
 * the mouth of the junction; the avenue and the roads that run off the map run on past its edge.
 */
const AVENUE = { north: 29.5, south: 14.5, width: 9 } as const;
const runOn = (line: readonly Point[], at: 'start' | 'end', z: number): Point[] => {
  const points = [...line], [end, before] = at === 'end' ? [points[points.length - 1], points[points.length - 2]] : [points[0], points[1]];
  const dz = end[1] - before[1], t = (z - end[1]) / dz, next: Point = [end[0] + (end[0] - before[0]) * t, z];
  return at === 'end' ? [...points, next] : [next, ...points];
};
const roadLine = (id: string) => QUEENSTOWN_ROADS.find(road => road.id === id)!.line;
const finish = (kerb: StreetFinish['kerb'], verge: StreetFinish['verge'], footwayWidth: number, vergeWidth?: number): StreetFinish & { footwayWidth: number; vergeWidth?: number } => ({ kerb, verge, footway: 'concrete', footwayWidth, ...(vergeWidth ? { vergeWidth } : {}) });
const estate = finish('plain', 'grass', 1.6, 1.2), lane = finish('painted', 'none', 2.2);
const gap = (id: string, x: number, width: number): KerbedStreet => ({ id, line: [[x, AVENUE.south + 2.5], [x, (AVENUE.south + AVENUE.north) / 2], [x, AVENUE.north - 2.5]], width, kerb: 'plain', verge: 'none', footway: 'concrete', footwayWidth: 0, centre: false });
export const QUEENSTOWN_KERBED_STREETS: readonly KerbedStreet[] = [
  ...(['north', 'south'] as const).map((side): KerbedStreet => ({ id: `commonwealth-avenue-${side}`, line: straight([-272, AVENUE[side]], [272, AVENUE[side]]), width: AVENUE.width, ...finish('plain', 'grass', 2.6, 1.8) })),
  gap('commonwealth-gap-west', -151.5, 12), gap('commonwealth-gap-centre', -8, 22), gap('commonwealth-gap-east', 136.5, 12),
  // A little inside the old asphalt's edge, so its kerbs do not lie on the whole metres round the spawn that the ground's checks walk.
  { id: 'mei-ling-street', line: runOn(roadLine('mei-ling-street'), 'start', AVENUE.north), width: 11.6, ...lane },
  { id: 'margaret-drive', line: [[14, -241], ...runOn(roadLine('margaret-drive'), 'end', AVENUE.south)], width: 9, ...estate, outs: [roadOut('queenstown-to-bukit-timah')] },
  { id: 'commonwealth-crescent', line: runOn(roadLine('commonwealth-crescent'), 'end', AVENUE.south), width: 9, ...estate, kerb: 'painted' },
  { id: 'stirling-road', line: roadLine('stirling-road'), width: 7, ...lane },
  { id: 'queens-crescent', line: runOn(roadLine('queens-crescent'), 'end', AVENUE.south), width: 9, ...estate },
  { id: 'strathmore-avenue', line: runOn(runOn(roadLine('strathmore-avenue'), 'end', 240), 'start', AVENUE.north), width: 9, ...estate, outs: [roadOut('queenstown-to-harbourfront')] },
  { id: 'commonwealth-drive', line: [[-290, -184], ...roadLine('commonwealth-drive')], width: 8, ...estate, outs: [roadOut('queenstown-to-jurong-lake')] },
  { id: 'alexandra-road', line: [...runOn(roadLine('alexandra-road'), 'start', AVENUE.north), [264, 90], [292, 90]], width: 9, ...estate, outs: [roadOut('queenstown-to-raffles')] },
  { id: 'tanglin-halt-road', line: runOn(roadLine('tanglin-halt-road'), 'start', AVENUE.north), width: 9, ...lane },
];
/** The land the street ground is cut out of: the terrain's own extent, past the bounds, so the avenue's tarmac runs
 * as far as the hillside does. */
export const QUEENSTOWN_STREET_LAND: readonly PlanPoint[] = [[-272, -224], [272, -224], [272, 224], [-272, 224]];
/**
 * Zebras: across both carriageways of the avenue under the viaduct, half way between its piers, and where the estate's
 * walks meet its roads clear of the junctions: on Margaret Drive by the market row, Mei Ling Street where the walk to
 * the station crosses it, Commonwealth Crescent by the church and below the west garden, Stirling Road on the way up
 * to the terraces, and Tanglin Halt Road on the walk down to the flats.
 */
export const QUEENSTOWN_CROSSINGS: readonly CrossingPoint[] = [
  ['commonwealth-avenue-south', -122, AVENUE.south], ['commonwealth-avenue-north', -122, AVENUE.north],
  ['commonwealth-avenue-south', 102, AVENUE.south], ['commonwealth-avenue-north', 102, AVENUE.north],
  ['margaret-drive', -8.2, -10], ['mei-ling-street', -15, 58], ['commonwealth-crescent', -161.6, -4], ['commonwealth-crescent', -161.6, -137],
  ['stirling-road', -119, -110.2], ['tanglin-halt-road', -119, 106.5],
];
export const QUEENSTOWN_KERBED: KerbedStreets = createKerbedStreets(QUEENSTOWN_KERBED_STREETS, QUEENSTOWN_CROSSINGS);
