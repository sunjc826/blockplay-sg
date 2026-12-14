/** Queenstown's streets as built: one straight avenue under the viaduct, the estate lane south of the station, and
 * six roads that bend. They replaced two square ring roads in December 2026 (docs/QUEENSTOWN-LANDSCAPE.md,
 * "Bent roads"). Authored lines, not surveyed streets; the names are real Queenstown names placed loosely.
 * The terrain grades to these lines, the scene paves them and the map draws them, so there is one road shape. */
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
  { id: 'margaret-drive', name: 'Margaret Drive', width: 9, pavement: 2.5, line: bend([[0, -210], [2, -166], [-10, -134], [-14, -100], [-11, -64], [-14, -30], [-6, -4], [-2, 10]]) },
  { id: 'commonwealth-crescent', name: 'Commonwealth Crescent', width: 9, pavement: 2.5, line: bend([[1, -178], [-50, -183], [-112, -187], [-150, -177], [-162, -146], [-158, -116], [-166, -88], [-174, -56], [-170, -22], [-158, 2], [-152, 10]]) },
  { id: 'stirling-road', name: 'Stirling Road', width: 7, pavement: 2.5, line: bend([[-161, -106], [-136, -109], [-90, -111], [-40, -106], [-13, -103]]) },
  { id: 'queens-crescent', name: 'Queen’s Crescent', width: 9, pavement: 2.5, line: bend([[-10, -133], [30, -128], [72, -126], [114, -128], [134, -106], [140, -60], [146, -16], [137, 10]]) },
  { id: 'strathmore-avenue', name: 'Strathmore Avenue', width: 9, pavement: 2.5, line: bend([[136, 34], [130, 58], [136, 98], [130, 132], [138, 160], [122, 184], [70, 194], [20, 193], [-15, 188]]) },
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
/** The map's roads: the same lines, thinned so the map and the navigation anchors do not carry every sample. */
export const QUEENSTOWN_ROAD_MAP = QUEENSTOWN_ROADS.map(road => ({ points: road.line.filter((_, i) => i % 2 === 0 || i === road.line.length - 1).map(([x, z]) => ({ x, z })) }));
