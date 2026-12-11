/** The shape of Marina Bay's water in game metres. The north end keeps its straight quay under the Esplanade steps
 * and the Helix Bridge, with its north-east corner rounded off; south of the bridge landings the bay opens into a
 * rounded bowl that the promenade follows.
 * Built by hand from the agreed basin plan (src/plans/marina-bay-basin.ts); the game reads this file, not the plan.
 * Data and plain geometry only: the server and the boat rules read it too. */
import { smoothPlanLine, type PlanPoint } from './level-plan.ts';

/** The square north end: the quay walls stand on these lines. */
const NORTH = { minX: -48, maxX: 48, minZ: -54 };
/** Where the square end gives way to the bowl, clear of the foot of both Helix Bridge stairs. */
const CHORD = -18;
/** The north-east corner is a quarter circle from the north quay round to the east quay. The north-west corner is where the river comes in. */
const CORNER = { x: 36, z: -42, radius: 12 };
/** The corner's edge, north quay to east quay. */
const corner: PlanPoint[] = Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 1) * Math.PI / 2; return [CORNER.x + Math.cos(a) * CORNER.radius, CORNER.z + Math.sin(a) * CORNER.radius]; });
corner[0] = [CORNER.x, NORTH.minZ]; corner[8] = [NORTH.maxX, CORNER.z];
/** The bowl's edge, west end to east end. It bows furthest on the city side and is deepest just west of the middle. */
const RIM: PlanPoint[] = [[NORTH.minX, CHORD], [-51.5, -11.5], [-54.8, -3], [-57.2, 6], [-56.5, 15], [-52, 24.5], [-43, 31.5], [-26, 35.6], [-6, 37.2], [14, 36.2], [32, 33], [44, 27], [50, 18.5], [52, 8], [52, -3], [50.2, -11], [NORTH.maxX, CHORD]];

const cross = (o: PlanPoint, a: PlanPoint, b: PlanPoint) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
/** The smoothed rim with any inward kink dropped, so the bowl is convex and one footprint test answers for it. */
function convexRim(): PlanPoint[] {
  const out: PlanPoint[] = [];
  for (const p of [...smoothPlanLine(RIM, false, 4), RIM[RIM.length - 1]]) {
    // Walking west end to east end round the south, every turn is the same way; a point that turns back is left out.
    while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) >= 0) out.pop();
    out.push(p);
  }
  return out;
}
const rim = convexRim();
const bounds = { minX: Math.min(...rim.map(p => p[0])), maxX: Math.max(...rim.map(p => p[0])), minZ: NORTH.minZ, maxZ: Math.max(...rim.map(p => p[1])) };

export const MARINA_BASIN = {
  north: { ...NORTH, maxZ: CHORD }, chord: CHORD,
  /** The bowl's edge from the west quay round the south to the east quay. With the chord it closes a convex outline. */
  rim,
  /** The box round all of the water. */
  bounds,
  /** The rounded north-east corner's edge, from the north quay to the east quay. */
  corner,
  /** The whole water's edge as one outline. */
  outline: [[NORTH.minX, NORTH.minZ], ...corner, ...[...rim].reverse()] as PlanPoint[],
};

/** How far inside the bowl a point is: positive in the water, measured to the nearest stretch of rim. Only for points south of the chord. */
const inward = (line: PlanPoint[]) => line.slice(1).map((b, i) => { const a = line[i], length = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x: a[0], z: a[1], nx: (b[1] - a[1]) / length, nz: -(b[0] - a[0]) / length }; });
const edges = inward(rim), cornerEdges = inward([...corner].reverse());
function depth(sides: typeof edges, x: number, z: number) {
  let least = Infinity;
  for (const e of sides) { const d = (x - e.x) * e.nx + (z - e.z) * e.nz; if (d < least) least = d; }
  return least;
}
/** Whether a point is over the bay, at least `margin` metres from its edge. */
export function inMarinaBasin(x: number, z: number, margin = 0) {
  if (z <= CHORD) return x >= NORTH.minX + margin && x <= NORTH.maxX - margin && z >= NORTH.minZ + margin && (x <= CORNER.x || z >= CORNER.z || depth(cornerEdges, x, z) >= margin);
  // Open water well inside the bowl needs no measuring; boats ask this many times a step.
  if (margin <= 1 && (z <= 25 && Math.abs(x) <= 42 || z <= 33 && Math.abs(x) <= 20)) return true;
  return depth(edges, x, z) >= margin;
}
/** The rim's z at an x on the south side, and its x at a z on the west (`side` -1) or east (1) side. */
export function marinaRimZ(x: number) {
  for (let i = 1; i < rim.length; i++) { const a = rim[i - 1], b = rim[i]; if (a[0] !== b[0] && x >= Math.min(a[0], b[0]) && x <= Math.max(a[0], b[0]) && Math.max(a[1], b[1]) > 20) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
  return bounds.maxZ;
}
export function marinaRimX(z: number, side: -1 | 1) {
  for (let i = 1; i < rim.length; i++) { const a = rim[i - 1], b = rim[i]; if (a[1] !== b[1] && Math.sign(a[0] + b[0]) === side && z >= Math.min(a[1], b[1]) && z <= Math.max(a[1], b[1])) return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); }
  return side < 0 ? NORTH.minX : NORTH.maxX;
}

/** The practice range on the south promenade: stands spread along the quay either side of the spawn, each back from the rail. */
export const MARINA_RANGE_TARGETS = [[-26.4, 37.1], [-31, 36.6], [-21.5, 37.5], [-36, 36], [-16.5, 38], [-40.5, 35.2], [-11.5, 38.4], [-6.5, 38.6]].map(([x, z]) => ({ x, z }));

interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }
type Piece = Rect & { footprint?: { x: number; z: number }[] };
/** A convex shape's share of a rectangle, in strips six metres wide, so each piece's box hugs the curved edge: a
 * single wide piece would have a box reaching as far as the edge's furthest point all the way along. */
function strips(shape: readonly PlanPoint[], r: Rect, out: Piece[]) {
  const STRIP = 6, from = Math.min(...shape.map(p => p[0])), to = Math.max(...shape.map(p => p[0]));
  for (let x0 = Math.floor(Math.max(r.minX, from) / STRIP) * STRIP; x0 < Math.min(r.maxX, to); x0 += STRIP) {
    const minX = Math.max(r.minX, x0), maxX = Math.min(r.maxX, x0 + STRIP);
    // Clip the shape to the strip, one side at a time.
    let piece: PlanPoint[] = [...shape];
    const sides: ((p: PlanPoint) => number)[] = [p => p[0] - minX, p => maxX - p[0], p => p[1] - r.minZ, p => r.maxZ - p[1]];
    for (const inside of sides) {
      const next: PlanPoint[] = [];
      piece.forEach((p, i) => {
        const q = piece[(i + 1) % piece.length], dp = inside(p), dq = inside(q);
        if (dp >= 0) next.push(p);
        if (dp >= 0 !== dq >= 0) { const t = dp / (dp - dq); next.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
      });
      piece = next; if (piece.length < 3) break;
    }
    // A repeated corner would leave an edge with no length, and a footprint with one overlaps nothing.
    piece = piece.filter((p, i) => { const q = piece[(i + piece.length - 1) % piece.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
    if (piece.length < 3) continue;
    const box = { minX: Math.min(...piece.map(p => p[0])), maxX: Math.max(...piece.map(p => p[0])), minZ: Math.min(...piece.map(p => p[1])), maxZ: Math.max(...piece.map(p => p[1])) };
    let area = 0; piece.forEach((p, i) => { const q = piece[(i + 1) % piece.length]; area += p[0] * q[1] - q[0] * p[1]; });
    const whole = Math.abs(Math.abs(area) / 2 - (box.maxX - box.minX) * (box.maxZ - box.minZ)) < 1e-6;
    if (Math.abs(area) > .02) out.push(whole ? box : { ...box, footprint: piece.map(([x, z]) => ({ x, z })) });
  }
}
/** The part of a rectangle that is over the bay, as convex pieces: its share of the straight north end, of the rounded corner and of the bowl. */
export function marinaBasinPieces(r: Rect): Piece[] {
  const out: Piece[] = [], real = (p: Rect) => p.maxX - p.minX > 1e-6 && p.maxZ - p.minZ > 1e-6;
  const square = { minX: Math.max(r.minX, NORTH.minX), maxX: Math.min(r.maxX, NORTH.maxX), minZ: Math.max(r.minZ, NORTH.minZ), maxZ: Math.min(r.maxZ, CHORD) };
  if (real(square)) {
    // West of the corner and south of it the end is square; the corner itself is cut to its curve.
    const west = { ...square, maxX: Math.min(square.maxX, CORNER.x) }, east = { ...square, minX: Math.max(square.minX, CORNER.x) };
    if (real(west)) out.push(west);
    if (real(east)) {
      const south = { ...east, minZ: Math.max(east.minZ, CORNER.z) };
      if (real(south)) out.push(south);
      if (east.minZ < CORNER.z) strips([[CORNER.x, CORNER.z], ...corner], { ...east, maxZ: Math.min(east.maxZ, CORNER.z) }, out);
    }
  }
  strips(rim, { ...r, minZ: Math.max(r.minZ, CHORD) }, out);
  return out;
}
