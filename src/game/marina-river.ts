/** The west bank of Marina Bay in game metres: the river that enters the bay from the north-west, the two
 * streets that replaced the straight ring roads there, and where those streets cross the river.
 * Built by hand from the agreed basin plan (src/plans/marina-bay-basin.ts, docs/LEVEL-PLANS.md); the game
 * reads this file, not the plan. Data and plain geometry only: the server and the boat rules read it too. */
import { smoothPlanLine, type PlanPoint } from './level-plan.ts';
import type { Obstacle } from './region-collision.ts';

/** The bay's west quay wall, where the river comes out. */
const MOUTH_X = -48.3, WEST_X = -216;
/** Half the channel's width: 18 m across for most of its length, drawn in to 13.6 m over the last stretch so the
 * mouth fits between the bay's north-west corner and the Helix Bridge landing. */
const HALF = 9, MOUTH_HALF = 6.8, TAPER = 30;
/** Centre line, upstream to mouth. Both ends run past where the channel is cut off. */
const COURSE: PlanPoint[] = [[-232, -140], [-203, -130], [-165, -116], [-128, -90], [-96, -74], [-74, -60], [-58, -50], [-48.3, -46.8], [-36, -45.6]];

/** A line resampled at even steps, so stations along it are metres. */
function resample(line: readonly PlanPoint[], step: number): PlanPoint[] {
  const out: PlanPoint[] = [line[0]]; let carry = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let d = step - carry; d <= length; d += step) out.push([a[0] + (b[0] - a[0]) * d / length, a[1] + (b[1] - a[1]) * d / length]);
    carry = (carry + length) % step;
  }
  return out;
}
/** Keeps the part of a west-to-east line between two x values, ending exactly on them. */
function between(line: readonly PlanPoint[], minX: number, maxX: number): PlanPoint[] {
  const out: PlanPoint[] = [];
  const cross = (a: PlanPoint, b: PlanPoint, x: number): PlanPoint => [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])];
  for (let i = 0; i < line.length; i++) {
    const p = line[i], q = line[i - 1];
    if (q && q[0] < minX && p[0] >= minX) out.push(cross(q, p, minX));
    if (q && q[0] <= maxX && p[0] > maxX) out.push(cross(q, p, maxX));
    if (p[0] >= minX && p[0] <= maxX) out.push(p);
  }
  return out;
}
const centre = resample(smoothPlanLine(COURSE, false, 12), 1);
const mouthAt = centre.findIndex(p => p[0] >= MOUTH_X);
const halfAt = (i: number) => HALF - (HALF - MOUTH_HALF) * Math.max(0, Math.min(1, 1 - (mouthAt - i) / TAPER));
const bank = (side: 1 | -1) => centre.map((p, i): PlanPoint => {
  const a = centre[Math.max(0, i - 1)], b = centre[Math.min(centre.length - 1, i + 1)], length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, half = halfAt(i);
  return [p[0] + side * (b[1] - a[1]) / length * half, p[1] - side * (b[0] - a[0]) / length * half];
});
/** Bank lines, west to east, cut off at the map's west edge and at the bay wall. */
const north = between(bank(1), WEST_X, MOUTH_X), south = between(bank(-1), WEST_X, MOUTH_X);

export interface RiverBridge { id: string; name: string; /** Stations along the centre line, in metres from its start. */ from: number; to: number }
const station = (x: number, z: number) => centre.reduce((best, p, i) => Math.hypot(p[0] - x, p[1] - z) < Math.hypot(centre[best][0] - x, centre[best][1] - z) ? i : best, 0);
const span = (id: string, name: string, x: number, z: number, half: number): RiverBridge => ({ id, name, from: station(x, z) - half, to: station(x, z) + half });
/** Both crossings are level with the street: the deck is the channel roofed over between two stations. */
const bridges: readonly RiverBridge[] = [span('boulevard-bridge', 'Boulevard bridge', -136.5, -95, 14), span('mouth-bridge', 'Mouth Bridge', -66.5, -55.5, 9)];

/** A stretch of the channel between two stations, as an outline: north bank west to east, then the south bank back. */
function reach(from: number, to: number): PlanPoint[] {
  const cut = (line: PlanPoint[]) => line.slice(Math.max(0, from), Math.min(line.length, to + 1));
  const n = cut(bank(1)).filter(p => p[0] >= WEST_X && p[0] <= MOUTH_X), s = cut(bank(-1)).filter(p => p[0] >= WEST_X && p[0] <= MOUTH_X);
  return [...n, ...s.reverse()];
}

export const MARINA_RIVER = {
  half: HALF, westX: WEST_X, mouthX: MOUTH_X, centre, north, south, bridges,
  /** The two banks station by station, in step with `centre` and not cut off at the ends. */
  banks: { north: bank(1), south: bank(-1) },
  /** Where the channel opens through the bay's west quay wall. */
  mouth: { north: north[north.length - 1][1], south: south[south.length - 1][1] },
  /** The whole channel as one outline. */
  outline: [...north, ...[...south].reverse()] as PlanPoint[],
  deck: (bridge: RiverBridge) => reach(bridge.from, bridge.to),
};

/** The channel as water for collision, in short convex pieces, left open under the two bridges. */
export function marinaRiverObstacles(): Obstacle[] {
  const pieces: Obstacle[] = [], n = bank(1), s = bank(-1), STEP = 5;
  const covered = (i: number) => bridges.some(b => i >= b.from && i < b.to);
  for (let i = 0; i < centre.length - 1;) {
    if (covered(i)) { i++; continue; }
    let j = i; while (j < centre.length - 1 && j - i < STEP && !covered(j)) j++;
    const footprint = [n[i], n[j], s[j], s[i]].map(p => ({ x: Math.max(WEST_X, Math.min(MOUTH_X, p[0])), z: p[1] }));
    // A piece wholly outside the cut-off has no width left.
    if (Math.max(...footprint.map(p => p.x)) - Math.min(...footprint.map(p => p.x)) > .2)
      pieces.push({ minX: Math.min(...footprint.map(p => p.x)), maxX: Math.max(...footprint.map(p => p.x)), minZ: Math.min(...footprint.map(p => p.z)), maxZ: Math.max(...footprint.map(p => p.z)), maxY: 2, water: true, footprint });
    i = j;
  }
  return pieces;
}

/** Streets on the west bank, as centre lines. Marina Boulevard leaves the south road, swings round behind the
 * quay blocks, crosses the river and runs along the Padang to the north road. Raffles Quay leaves the
 * Esplanade corner, crosses the river mouth and bows out round the bay to the south-west junction. */
export interface MarinaStreet { id: string; name: string; width: number; pavement: number; path: PlanPoint[] }
const street = (id: string, name: string, width: number, pavement: number, points: PlanPoint[]): MarinaStreet => ({ id, name, width, pavement, path: resample(smoothPlanLine(points, false, 10), 4).concat([points[points.length - 1]]) });
export const MARINA_WEST_STREETS: readonly MarinaStreet[] = [
  street('boulevard', 'Marina Boulevard', 10, 3, [[-92, 98.4], [-112, 93], [-138, 64], [-147, 4], [-142, -50], [-136.5, -95], [-121, -130], [-72, -149], [-10, -146], [30, -140], [52, -133.5], [61.8, -130.8]]),
  street('raffles-quay', 'Raffles Quay', 8, 3, [[-58, -67.2], [-66.5, -55.5], [-76, -40], [-79.5, -10], [-77, 20], [-69, 42], [-61.8, 56.4]]),
];
/** Road centre lines for the map and for anything that drives. */
export const MARINA_WEST_ROADS = MARINA_WEST_STREETS.map(s => ({ points: s.path.map(([x, z]) => ({ x, z })) }));

/** Footways between the quay blocks: paved lanes, no carriageway. */
export const MARINA_WEST_LANES: readonly MarinaStreet[] = [
  street('battery-lane', 'Battery Lane', 6, 0, [[-139, -26], [-112, -23.5], [-86, -22]]),
  street('change-alley', 'Change Alley', 5, 0, [[-112, 52], [-104, 33], [-85, 27]]),
  street('boat-quay', 'Boat Quay', 5, 0, [[-196, -143], [-165, -131.5], [-140, -113], [-124, -102.5], [-96, -89.5], [-78, -77], [-66, -69]]),
];

/** A building on the west bank: a rectangle turned about its middle. `yaw` turns the long side as three.js does. */
export interface MarinaBlock { id: string; name: string; kind: 'podium' | 'tower' | 'shophouses' | 'hall'; x: number; z: number; width: number; depth: number; yaw: number; height: number; base?: number; tone?: number }
export const MARINA_WEST_BLOCKS: readonly MarinaBlock[] = [
  // Raffles Quay: three street blocks between the quay street and the boulevard, a tower on each.
  { id: 'quay-block-north', name: 'Quay block, north', kind: 'podium', x: -112.5, z: -47.5, width: 40, depth: 30, yaw: -.174, height: 20 },
  { id: 'quay-tower-north', name: 'North tower', kind: 'tower', x: -115, z: -47, width: 19, depth: 17, yaw: -.174, base: 20, height: 70, tone: 0 },
  // The stone arcade (marina-scene) is this block's quay front, so the podium stands behind it.
  { id: 'quay-block-mid', name: 'Quay block, middle', kind: 'podium', x: -118.2, z: 3, width: 24, depth: 36, yaw: 0, height: 16 },
  { id: 'quay-tower-mid', name: 'Middle tower', kind: 'tower', x: -119, z: 3, width: 17, depth: 17, yaw: 0, base: 16, height: 55, tone: 1 },
  { id: 'quay-block-south', name: 'Quay block, south', kind: 'podium', x: -91.5, z: 48, width: 21, depth: 21, yaw: .66, height: 14 },
  { id: 'quay-tower-south', name: 'South tower', kind: 'tower', x: -91.5, z: 48, width: 12.5, depth: 12.5, yaw: .66, base: 14, height: 40, tone: 2 },
  { id: 'clifford', name: 'Clifford block', kind: 'podium', x: -85, z: 76.5, width: 28, depth: 21, yaw: .125, height: 22 },
  // Across the boulevard.
  { id: 'shenton-north', name: 'Shenton row, north', kind: 'podium', x: -174.5, z: -25, width: 27, depth: 35, yaw: .11, height: 34, tone: 3 },
  { id: 'shenton-mid', name: 'Shenton row, middle', kind: 'podium', x: -173, z: 23, width: 28, depth: 36, yaw: .105, height: 26, tone: 1 },
  { id: 'shenton-south', name: 'Shenton row, south', kind: 'podium', x: -169, z: 67, width: 27, depth: 30, yaw: .3, height: 20, tone: 0 },
  // Boat Quay and the Padang.
  { id: 'shophouses-east', name: 'Shophouse row', kind: 'shophouses', x: -102.5, z: -104.5, width: 30, depth: 12, yaw: -.464, height: 10 },
  { id: 'shophouses-west', name: 'Shophouse row, west', kind: 'shophouses', x: -153.5, z: -139.5, width: 25, depth: 12, yaw: -.499, height: 10 },
  { id: 'city-hall', name: 'City Hall', kind: 'hall', x: -127, z: -185, width: 126, depth: 13, yaw: 0, height: 16 },
  { id: 'centre-west', name: 'Marina Centre, west', kind: 'podium', x: 29, z: -176, width: 46, depth: 28, yaw: 0, height: 12 },
  { id: 'centre-west-tower', name: 'Marina Centre, west', kind: 'tower', x: 29, z: -178, width: 38, depth: 16, yaw: 0, base: 12, height: 40, tone: 3 },
];
/** The four corners of a block, in the order a collision footprint wants them. */
export function blockCorners(b: Pick<MarinaBlock, 'x' | 'z' | 'width' | 'depth' | 'yaw'>, grow = 0) {
  const c = Math.cos(b.yaw), s = Math.sin(b.yaw), w = b.width / 2 + grow, d = b.depth / 2 + grow;
  return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([lx, lz]) => ({ x: b.x + lx * c + lz * s, z: b.z - lx * s + lz * c }));
}

/** The Padang: an open lawn between the boulevard and City Hall. */
export const MARINA_PADANG: PlanPoint[] = [[-196, -153], [-120, -155], [-62, -165], [-60, -174], [-196, -174]];
/** Civic square, where the western team starts. */
export const MARINA_CIVIC_SQUARE = { x: -117, z: 63, radiusX: 16, radiusZ: 14 };

/** Grass on the west bank, agreed on the review board on 2026-12-13 (src/plans/marina-west-grass.ts): lawns where
 * the rebuild left bare paving. The river green runs back from the south bank to the Shenton row; the Shenton lawn
 * lies behind the row out to the edge of the district, with a strip in each gap between its blocks. */
export const MARINA_WEST_LAWNS: readonly { id: string; name?: string; outline: PlanPoint[] }[] = [
  { id: 'river-green', name: 'River green', outline: [...south.filter(p => p[0] > -214 && p[0] < -158).map(([x, z]): PlanPoint => [x + 1.5, z + 4]), [-152, -88], [-154, -48], [-214, -48]] },
  { id: 'shenton-lawn', name: 'Shenton lawn', outline: [[-214, -42], [-195, -42], [-193, 88], [-214, 88]] },
  { id: 'shenton-court-north', outline: [[-187, -4.5], [-159, -4.5], [-159, 1.5], [-187, 1.5]] },
  { id: 'shenton-court-south', outline: [[-186, 43.5], [-158, 43.5], [-158, 48.5], [-186, 48.5]] },
  { id: 'boat-quay-lawn', name: 'Boat Quay lawn', outline: [[-92, -125], [-72, -135], [-60, -134], [-60, -90], [-72, -86], [-80, -102]] },
];
/** The ring of lawn in Civic square, as shares of the square's radii: outside the setts in the middle, where the
 * command post camps, and inside the benches. */
export const MARINA_CIVIC_LAWN = { inner: .42, outer: .7 };
/** The grass verges the street trees stand in: the outer strip of each pavement, as centre lines, stopping for the
 * river, the lanes and the street's two ends. Raffles Quay has the promenade on its bay side, so only its landward
 * pavement gets one. */
export const MARINA_VERGE_WIDTH = 1.8;
export function marinaWestVerges(): { id: string; line: PlanPoint[] }[] {
  const out: { id: string; line: PlanPoint[] }[] = [], lanes = MARINA_WEST_LANES.flatMap(l => [l.path[0], l.path[l.path.length - 1]]);
  const near = (p: PlanPoint, line: readonly PlanPoint[], within: number) => line.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < within);
  for (const s of MARINA_WEST_STREETS) {
    const by = s.width / 2 + s.pavement - .8, path = s.path;
    for (const side of s.id === 'raffles-quay' ? [1] : [-1, 1]) {
      let run: PlanPoint[] = [];
      const close = () => { if (run.length > 3) out.push({ id: `verge-${s.id}-${side < 0 ? 'a' : 'b'}-${out.length}`, line: run }); run = []; };
      path.forEach((p, i) => {
        const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const at: PlanPoint = [p[0] - (b[1] - a[1]) / length * side * by, p[1] + (b[0] - a[0]) / length * side * by];
        if (i > 4 && i < path.length - 5 && !near(at, centre, HALF + 7) && !near(at, lanes, 7)) run.push(at); else close();
      });
      close();
    }
  }
  return out;
}
