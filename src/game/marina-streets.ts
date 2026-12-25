/**
 * Marina Bay's roads at street level (kerbed-streets, docs/STREET-LEVEL.md): the straight roads round the bay, behind
 * the Sands and along the harbour, each a single straight street in game metres, and the west bank's two bent
 * streets (marina-river). Data and plain geometry only: collision, the server and the scene share it.
 *
 * What each street got, from what the real one is like (docs/MARINA-EXPANSION.md, "Street level"):
 * - Esplanade Drive, the south road and the links off it run between paved squares: grey kerbs and a strip of
 *   granite behind them, and the squares carry on from there. The south road's planters and shade trees are its verge.
 * - Raffles Avenue (to the Sands corner and on to the Flyer) and Bayfront Avenue are the avenues: a grass verge with
 *   trees behind the kerb and a granite footway. Bayfront Avenue keeps the black-and-white kerbs of its reference.
 * - Bayfront Road past the mall and the museum is narrower (the tower east of it stands on its old edge), with granite.
 * - The garden road is granite past the courts and a grass verge with trees east of the avenue, by the gardens.
 * - The harbour road has a clipped verge with trees and a concrete footway; the gardens' east road has painted kerbs
 *   and concrete, and the west side road and the link down the middle are plain.
 * - Marina Boulevard and Raffles Quay keep the pavement the plan gave them, in granite, with their grass verges and
 *   trees where they were.
 */
import type { PlanPoint } from './level-plan';
import { marinaPoint } from './marina-layout';
import { MARINA_WEST_STREETS } from './marina-river';
import { createKerbedStreets, CROSSING, type CrossingPoint, type KerbedStreet, type KerbedStreets, type StreetFinish } from './kerbed-streets';
import { roadOut } from './roads-out';

/** The straight roads, in authored units. West of the bay the rings gave way to the two curved streets in
 * marina-river.ts, so the inner ring is three sides and the outer ring stops at the south-west and north-east. */
export const AUTHORED_ROADS = [
  { points: [{ x: -97, z: -112 }, { x: 103, z: -112 }] },
  // The east side of the ring made way for the Shoppes (marina-shoppes).
  { points: [{ x: 103, z: 94 }, { x: -103, z: 94 }] },
  { points: [{ x: 103, z: -218 }, { x: 238, z: -218 }, { x: 238, z: 164 }, { x: -310, z: 164 }] },
  { points: [{ x: -103, z: 94 }, { x: -103, z: 164 }] },
  { points: [{ x: 103, z: 94 }, { x: 103, z: 164 }] },
  { points: [{ x: 103, z: -112 }, { x: 103, z: -218 }] },
  // The outer ring's east side went with the gardens' road (marina-gardens), and the north road now stops at the
  // Flyer's forecourt: the length beyond it ran through the foot of the Flyer's service core to a dead end. It lies
  // 1.8 m north of where it was drawn, from under the gantry to the wheel's hub.
  { points: [{ x: 103, z: -298 }, { x: 285, z: -298 }] },
  { points: [{ x: 350, z: 164 }, { x: 350, z: 252 }, { x: -310, z: 252 }, { x: -310, z: 164 }] },
  { points: [{ x: 238, z: 164 }, { x: 350, z: 164 }] },
  { points: [{ x: 103, z: -218 }, { x: 103, z: -298 }] },
  { points: [{ x: 0, z: 164 }, { x: 0, z: 252 }] },
  // In from Raffles Place, to the outer ring's west side.
  { points: [{ x: -391, z: 219 }, { x: -310, z: 219 }] },
];

interface Straight extends StreetFinish {
  id: string; /** What the docs call it. */ name: string; /** The road in `AUTHORED_ROADS` and the piece of it. */ road: number; piece: number; width: number; footwayWidth: number; vergeWidth?: number;
  /** The road and piece the street runs on to, when it is more than one. */
  until?: readonly [road: number, piece: number];
  /** Metres added to the line's start and its end; a negative number leaves them off. */
  from?: number; to?: number;
  /** The gateway it leaves over into the next district (roads-out.ts). */ out?: string;
}
/**
 * Where two streets of one width meet at a corner or a T, each would run on half its width past its end and stop
 * exactly on the other's far kerb, and two outlines' edges lying on one another leave the kerb line undecided
 * (kerbed-streets, `gridStreets`). Such an end stops half a metre short; an outer corner is left with a half-metre
 * notch, as the street grids' ring corners are.
 */
const SHORT = -.5;
const GRANITE = { kerb: 'plain', verge: 'none', footway: 'pavers' } as const;
const AVENUE = { kerb: 'plain', verge: 'grass', footway: 'pavers', vergeWidth: 1.5 } as const;
const STRAIGHT: readonly Straight[] = [
  // Its west end runs on past Raffles Quay's start, which leaves it on the slant.
  { id: 'esplanade-drive', name: 'Esplanade Drive', road: 0, piece: 1, width: 9, ...GRANITE, footwayWidth: 1, from: 4.5 },
  { id: 'south-road', name: 'South road', road: 1, piece: 1, width: 9.6, ...GRANITE, footwayWidth: 1.2, from: SHORT, to: SHORT },
  { id: 'raffles-avenue', name: 'Raffles Avenue', road: 2, piece: 1, width: 9.6, ...AVENUE, footwayWidth: 1.5, to: SHORT },
  { id: 'bayfront-avenue', name: 'Bayfront Avenue', road: 2, piece: 2, width: 9.6, ...AVENUE, kerb: 'painted', footwayWidth: 1.8, from: SHORT, to: SHORT },
  { id: 'garden-road', name: 'Garden road', road: 2, piece: 3, width: 9.6, ...GRANITE, footwayWidth: 1.5, to: SHORT },
  { id: 'west-link', name: 'West link', road: 3, piece: 1, width: 9.6, ...GRANITE, footwayWidth: 1.5, from: SHORT, to: SHORT },
  { id: 'east-link', name: 'East link', road: 4, piece: 1, width: 9.6, ...GRANITE, footwayWidth: 1.5, from: SHORT, to: SHORT },
  // One street from Esplanade Drive to the north road, narrower than the rest: the tower east of it stands on the old edge.
  { id: 'bayfront-road', name: 'Bayfront Road', road: 5, piece: 1, until: [9, 1], width: 8, ...GRANITE, footwayWidth: 1.8 },
  { id: 'flyer-road', name: 'Raffles Avenue', road: 6, piece: 1, width: 9.6, ...AVENUE, footwayWidth: 1.5 },
  { id: 'gardens-drive', name: 'Marina Gardens Drive', road: 7, piece: 1, width: 9.6, kerb: 'painted', verge: 'none', footway: 'concrete', footwayWidth: 1.5, from: SHORT, to: SHORT },
  { id: 'harbour-road', name: 'Harbour road', road: 7, piece: 2, width: 9.6, kerb: 'plain', verge: 'hedge', vergeWidth: 1.2, footway: 'concrete', footwayWidth: 1.8, from: SHORT, to: SHORT },
  { id: 'harbour-road-west', name: 'Harbour road', road: 7, piece: 3, width: 9.6, kerb: 'plain', verge: 'none', footway: 'concrete', footwayWidth: 1.5, from: SHORT, to: SHORT },
  // East of the avenue the garden road is a hand narrower, so its kerbs do not lie along the western length's where the two overlap.
  { id: 'garden-road-east', name: 'Garden road', road: 8, piece: 1, width: 9.4, kerb: 'plain', verge: 'grass', vergeWidth: 1.5, footway: 'concrete', footwayWidth: 1.5, to: SHORT },
  { id: 'boulevard-west', name: 'Marina Boulevard', road: 11, piece: 1, width: 9.6, ...GRANITE, footwayWidth: 1.8, to: SHORT, out: 'marina-to-raffles' },
  { id: 'garden-link', name: 'Garden link', road: 10, piece: 1, width: 9.6, ...GRANITE, footwayWidth: 1.5, from: SHORT, to: SHORT },
];
/** A straight line stepped every 8 m, as a smoothed line is, with so many metres added to its start and its end. */
function stepped(a: { x: number; z: number }, b: { x: number; z: number }, from = 0, to = 0): PlanPoint[] {
  const length = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / length, uz = (b.z - a.z) / length;
  const ax = a.x - ux * from, az = a.z - uz * from, bx = b.x + ux * to, bz = b.z + uz * to, n = Math.max(1, Math.round((length + from + to) / 8));
  return Array.from({ length: n + 1 }, (_, i) => [ax + (bx - ax) * i / n, az + (bz - az) * i / n] as const);
}
/** A line with its first metres left off. A bent street that comes into a straight road on the slant would run on
 * past it (a street that ends on another's line runs on half its width) and put a corner through the far kerb;
 * ending short of the line, it stops inside the road it joins. */
function short(line: readonly PlanPoint[], by: number): PlanPoint[] {
  let walked = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (walked + length > by) { const t = (by - walked) / length; return [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ...line.slice(i)]; }
    walked += length;
  }
  return [...line];
}
/** How far short each starts: far enough that its end is more than a metre off the road's line, or it would count as
 * meeting it and run on. */
const WEST: Record<string, { from?: number }> = { boulevard: { from: 4.5 }, 'raffles-quay': { from: 1.5 } };
const streets: KerbedStreet[] = [
  ...STRAIGHT.map(({ road, piece, until = [road, piece], from, to, out, ...street }): KerbedStreet => ({ ...street, ...(out ? { outs: [roadOut(out)] } : {}), line: stepped(marinaPoint(AUTHORED_ROADS[road].points[piece - 1]), marinaPoint(AUTHORED_ROADS[until[0]].points[until[1]]), from, to) })),
  // The west bank's streets keep the 3 m pavement of the plan, kerb stone and all, in granite.
  ...MARINA_WEST_STREETS.map((street): KerbedStreet => ({ id: street.id, name: street.name, line: short(street.path, WEST[street.id]?.from ?? 0), width: street.width, ...GRANITE, footwayWidth: street.pavement })),
];

/**
 * Zebras where a walk, a square or a landmark's way in meets a road, clear of every junction: the Esplanade's
 * forecourt and the mall's passage, the two ends of the promenade's planter row on the south road (the row is the
 * Bayfront arena's wall between the promenade and the road, so no crossing opens a way through it), the garden courts
 * either side of the garden road, the two walks from the Sands into the gardens, the way to the Flyer under the
 * flyover, Battery Lane's two ends (the Helix Bridge stair lies beyond the eastern one) and Civic square.
 */
const CROSSINGS: readonly CrossingPoint[] = [
  ['esplanade-drive', -15, -67.2], ['bayfront-road', 61.8, -108],
  ['south-road', -51.5, 56.4], ['south-road', 51.5, 56.4],
  ['garden-road', -42, 98.4], ['garden-road', 40, 98.4],
  ['bayfront-avenue', 142.8, 18], ['bayfront-avenue', 142.8, -74], ['raffles-avenue', 127, -130.8],
  ['raffles-quay', -79.3, -22], ['boulevard', -144.5, -26], ['boulevard', -140, 55],
];
export const MARINA_KERBED: KerbedStreets = createKerbedStreets(streets, CROSSINGS);

export interface StreetRect { minX: number; maxX: number; minZ: number; maxZ: number }
const reachOf = (s: KerbedStreet) => s.width / 2 + .3 + (s.verge === 'none' ? 0 : s.vergeWidth ?? 1.5) + (s.footwayWidth ?? 3);
/**
 * What the straight streets take up, as rectangles: the carriageway with its kerb stones, verge and footway either
 * side, and the ground a crossing's dropped kerbs slope over. The scene's flat slabs (aprons, courts, forecourts) are
 * trimmed back to these. A street runs on half its width and a kerb stone past each end, as its carriageway does
 * where it meets another.
 */
export function marinaStreetRects(): StreetRect[] {
  const out: StreetRect[] = [];
  for (const s of MARINA_KERBED.streets.slice(0, STRAIGHT.length)) {
    const [ax, az] = s.line[0], [bx, bz] = s.line[s.line.length - 1], reach = reachOf(s), end = s.width / 2 + .3;
    out.push(ax === bx ? { minX: ax - reach, maxX: ax + reach, minZ: Math.min(az, bz) - end, maxZ: Math.max(az, bz) + end }
      : { minX: Math.min(ax, bx) - end, maxX: Math.max(ax, bx) + end, minZ: az - reach, maxZ: az + reach });
  }
  for (const c of marinaCrossingRamps()) out.push(c);
  return out;
}
/** The ground either side of each straight street's crossings that comes down with the dropped kerbs, kerb to kerb. */
export function marinaCrossingRamps(): StreetRect[] {
  const straight = new Set(STRAIGHT.map(s => s.id));
  return MARINA_KERBED.crossings.filter(c => straight.has(c.road)).map(c => {
    const along = CROSSING.half + CROSSING.flare + .5, across = c.half + CROSSING.reach + .1;
    return Math.abs(c.tx) > .5 ? { minX: c.x - along, maxX: c.x + along, minZ: c.z - across, maxZ: c.z + across } : { minX: c.x - across, maxX: c.x + across, minZ: c.z - along, maxZ: c.z + along };
  });
}
