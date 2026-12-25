/**
 * A district's streets at street level, as data: where the carriageway is (a kerb below the pavements), how each
 * street's edges are finished, and its zebra crossings with their dropped kerbs. Collision, the server and the scene
 * share it; the ground itself is built by `street-ground.ts`.
 *
 * Plain geometry only (no three.js).
 */
import { planRibbon, type PlanPoint } from './level-plan';
import { KERB } from './block-module';
import { createRoadField, type RoadField } from './road-field';

/**
 * How a street's edges are finished, as Singapore's are: a kerb painted in black and white blocks or left grey; a
 * verge behind it of clipped shrubs, of grass (the district's own ground shows there), or none; and a footway of
 * granite pavers or plain concrete.
 */
export interface StreetFinish { kerb: 'painted' | 'plain'; verge: 'hedge' | 'grass' | 'none'; footway: 'pavers' | 'concrete' }
/**
 * A place where a street leaves the district and becomes a street of the next (passages.ts): the axis it goes out along
 * and which way, the middle of the road on the border, and the width kerb to kerb that both districts give it there.
 */
export interface StreetOut { axis: 'x' | 'z'; direction: 1 | -1; x: number; z: number; width: number }
/** How far in from the border a road has the agreed width, and from where on in it has its own. */
const AGREED = 10, OWN = 34;

export interface KerbedStreet extends StreetFinish {
  /** Where it runs out into the next district. */
  outs?: readonly StreetOut[];
  id: string;
  /** Its name, for its plate at the corners. */
  name?: string;
  /** The street's middle line, already smoothed. */
  line: readonly PlanPoint[];
  /** Kerb to kerb. */
  width: number;
  /** The footway's width; 3 m when not given. */
  footwayWidth?: number;
  /** The verge's width, when it has one; 1.5 m when not given. */
  vergeWidth?: number;
  /** A broken white line down the middle; streets of 7 m and over have one when not given. */
  centre?: boolean;
}

/** Half the width of a crossing along the street, the flared kerb either side, how far a dropped kerb reaches into
 * the footway, and the level landing at its foot. */
export const CROSSING = { half: 2.5, flare: 1.5, reach: 2.4, landing: .6 } as const;
export interface StreetCrossing { road: string; x: number; z: number; /** Unit direction of the street here. */ tx: number; tz: number; /** Half the carriageway. */ half: number }
/** A crossing as a district lists it: the street, and a point near its line that is snapped onto it. */
export type CrossingPoint = readonly [road: string, x: number, z: number];

/** Where a point lies on a line: the nearest point on it, how far off, the line's direction there and how far along. */
export function onLine(line: readonly PlanPoint[], px: number, pz: number) {
  let best = { d: Infinity, x: line[0][0], z: line[0][1], tx: 1, tz: 0, at: 0 }, walked = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz);
    if (l < 1e-9) continue;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (l * l))), x = ax + dx * t, z = az + dz * t, d = Math.hypot(px - x, pz - z);
    if (d < best.d) best = { d, x, z, tx: dx / l, tz: dz / l, at: walked + t * l };
    walked += l;
  }
  return best;
}

/** Half a street's width, kerb to kerb, at a point on its line: its own, drawn in or let out to the width agreed with
 * the next district where it runs out into one. */
export function halfWidth(street: Pick<KerbedStreet, 'width' | 'outs'>, x: number, z: number) {
  for (const out of street.outs ?? []) {
    const inwards = (out.axis === 'x' ? out.x - x : out.z - z) * out.direction, aside = Math.abs(out.axis === 'x' ? z - out.z : x - out.x);
    if (inwards >= OWN || aside >= OWN) continue;
    const t = Math.max(0, Math.min(1, (Math.max(inwards, aside) - AGREED) / (OWN - AGREED)));
    return (out.width + (street.width - out.width) * t) / 2;
  }
  return street.width / 2;
}

/**
 * Where a street's centre line has its dashes, nine metres apart. Where it runs out into the next district they are
 * counted from the border, which falls midway between two of them, so that the next street's carry on in step.
 */
export function centreDashes(street: Pick<KerbedStreet, 'line' | 'outs'>) {
  const step = 9; if (!street.outs?.length) return stations(street.line, step, 4);
  const borders = street.outs.map(out => onLine(street.line, out.x, out.z).at);
  return borders.flatMap((border, i) => stations(street.line, step, (border + step / 2) % step).filter(p => {
    const far = Math.abs(p.at - border);
    // A road that leaves at both ends changes over in its middle, with a dash left out where two would meet.
    return borders.every((other, j) => j === i || far < Math.abs(p.at - other) - (j < i ? step : 0));
  }));
}

/** Points every `step` metres down a line from `from`, with the line's heading there and how far along each is. */
export function stations(line: readonly PlanPoint[], step: number, from = 0) {
  const out: { x: number; z: number; yaw: number; at: number }[] = []; let walked = 0, next = from;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az);
    while (next <= walked + length) { const t = (next - walked) / length; out.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, yaw: Math.atan2(-(bz - az), bx - ax), at: next }); next += step; }
    walked += length;
  }
  return out;
}

export interface KerbedStreets {
  readonly streets: readonly KerbedStreet[];
  /** How far the carriageway lies below the pavement. */
  readonly drop: number;
  readonly crossings: readonly StreetCrossing[];
  /** Each street's carriageway, kerb to kerb: the outline its tarmac is laid to. */
  carriageway(index: number): PlanPoint[];
  /** Where the carriageway is, all streets together; the field's outlines are in the streets' order. Built on first use. */
  field(): RoadField;
  /** The crossing, if any, whose dropped kerbs or approach markings take in this point (within `margin` of them). */
  crossingAt(x: number, z: number, margin?: number): StreetCrossing | undefined;
  /** How far below the pavement the ground lies at a crossing's dropped kerb (a negative number); 0 elsewhere. */
  kerbDrop(x: number, z: number): number;
  /** The ground's height against the pavement's: `-drop` on the carriageway, the dropped kerbs, and 0 elsewhere. */
  height(x: number, z: number): number;
}

/** A point's place in a crossing's frame: along the street from its middle, and across it from the street's line. */
export const crossingFrame = (c: StreetCrossing, x: number, z: number) => ({ along: (x - c.x) * c.tx + (z - c.z) * c.tz, across: (x - c.x) * -c.tz + (z - c.z) * c.tx });

export function createKerbedStreets(streets: readonly KerbedStreet[], crossingPoints: readonly CrossingPoint[] = [], options: { drop?: number } = {}): KerbedStreets {
  const drop = options.drop ?? KERB.height;
  /**
   * Where a street ends on another (a bend or a T), it runs on half its width past the end, so the two overlap and no
   * sliver of ground is left between their square ends to be kerbed in the middle of the junction.
   */
  const carriageway = (index: number) => {
    const street = streets[index], line = [...street.line];
    const meets = (p: PlanPoint) => streets.some((other, j) => j !== index && onLine(other.line, p[0], p[1]).d < 1);
    const extend = (end: PlanPoint, before: PlanPoint): PlanPoint => {
      const dx = end[0] - before[0], dz = end[1] - before[1], l = Math.hypot(dx, dz);
      return [end[0] + dx / l * street.width / 2, end[1] + dz / l * street.width / 2];
    };
    if (meets(line[0])) line.unshift(extend(line[0], line[1]));
    if (meets(line[line.length - 1])) line.push(extend(line[line.length - 1], line[line.length - 2]));
    if (!street.outs?.length) return planRibbon(line, street.width);
    // Points often enough for its width to change along it.
    const fine = line.flatMap((p, i): PlanPoint[] => { const q = line[i + 1]; if (!q) return [p]; const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 6)); return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });
    return planRibbon(fine, p => halfWidth(street, p[0], p[1]) * 2);
  };
  let built: RoadField | undefined;
  const field = () => built ??= createRoadField(streets.map((_, i) => carriageway(i)));
  const crossings: StreetCrossing[] = crossingPoints.map(([id, px, pz]) => {
    const street = streets.find(s => s.id === id);
    if (!street) throw new Error(`No street ${id} for a crossing`);
    const at = onLine(street.line, px, pz);
    return { road: id, x: at.x, z: at.z, tx: at.tx, tz: at.tz, half: halfWidth(street, at.x, at.z) };
  });
  const crossingAt = (x: number, z: number, margin = 0) => crossings.find(c => {
    const { along, across } = crossingFrame(c, x, z);
    return Math.abs(along) <= CROSSING.half + CROSSING.flare + margin && Math.abs(across) <= c.half + CROSSING.reach + margin;
  });
  /** Down to the road at the landing, back up across the footway and up the flares either side. */
  const kerbDrop = (x: number, z: number) => {
    const c = crossingAt(x, z); if (!c) return 0;
    // Points on the kerb line itself come down with the landing, on whichever side of it a cut put them.
    const { along } = crossingFrame(c, x, z), depth = Math.max(0, field().signed(x, z));
    const up = Math.min(1, Math.max(0, (depth - CROSSING.landing) / (CROSSING.reach - CROSSING.landing)));
    const flare = Math.min(1, Math.max(0, (Math.abs(along) - CROSSING.half) / CROSSING.flare));
    return -drop * (1 - Math.max(up, flare));
  };
  const height = (x: number, z: number) => field().inside(x, z) ? -drop : kerbDrop(x, z);
  return { streets, drop, crossings, carriageway, field, crossingAt, kerbDrop, height };
}

/**
 * Crossings where walks meet the streets: wherever a walk's line crosses a street's, unless that is within `clear`
 * metres of where the street meets another (a junction is no place for a zebra). For districts to start their list
 * from; they add and leave out their own.
 */
export function walkCrossings(streets: readonly KerbedStreet[], walks: readonly (readonly PlanPoint[])[], clear = 14): CrossingPoint[] {
  const out: CrossingPoint[] = [];
  for (const walk of walks) for (let i = 1; i < walk.length; i++) {
    const [ax, az] = walk[i - 1], [bx, bz] = walk[i];
    for (const street of streets) for (let j = 1; j < street.line.length; j++) {
      const [cx, cz] = street.line[j - 1], [dx, dz] = street.line[j];
      const den = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (Math.abs(den) < 1e-9) continue;
      const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / den, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / den;
      if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      if (streets.some(other => other !== street && onLine(other.line, x, z).d < other.width / 2 + clear)) continue;
      if (out.some(([id, ox, oz]) => id === street.id && Math.hypot(ox - x, oz - z) < 12)) continue;
      out.push([street.id, x, z]);
    }
  }
  return out;
}

/** A road of a street grid: its finish, and what it has that the grid's other roads may not. */
export interface GridRoad extends StreetFinish {
  /** Kerb to kerb, when it is not the grid's width. */
  width?: number;
  footwayWidth?: number;
  vergeWidth?: number;
  /** Four lanes (a double line down the middle and a broken line each side of it) or two (one broken line). Two when not given. */
  lanes?: 2 | 4;
  /** Where a cross road starts and ends along its line, when it does not run edge to edge: an end short of the edge
   * or of another road is a dead end, kerbed round, and one may run on past the ring (a causeway). An end on a road
   * stops half a metre short of its line, as the grid's own do. */
  span?: readonly [number, number];
}
export interface GridStreet extends KerbedStreet { lanes: 2 | 4; /** Runs east and west (along x), or north and south. */ axis: 'x' | 'z' }
/** The lines of a street grid (scene-kit's `streetGrid`): roads east-west at each `ew` z and north-south at each
 * `ns` x, out to the edges, with a ring road round the edges unless `loop` is false. */
export interface StreetGridLines { ew: readonly number[]; ns: readonly number[]; edgeX: number; edgeZ: number; width?: number; loop?: boolean }

/**
 * A street grid's roads at street level: each a straight `KerbedStreet` with the finish `roads` gives it by name, or
 * `roads.default`. A road is named `ew` or `ns` and its line (`ew-110`, `ns40`); the ring's four sides are named by
 * the edge they run along (`ring-z-`, `ring-z+`, `ring-x-`, `ring-x+`). Lines are stepped every 8 m, as a smoothed
 * line is. A footway not given is what is left of 4 m behind the kerb line after the verge: the grid's old pavement
 * strip, which districts built clear of.
 *
 * With a ring, every line stops half a metre short of the ring line it ends on: a street that ends on another runs on
 * half its width past its end (`createKerbedStreets`), and from the ring line that would put its end exactly on the
 * ring's far kerb, where two outlines' edges lying on one another leave the kerb line undecided. The ring's corners
 * are left with a half-metre notch in their outer kerb. No centre line is drawn here: the grid draws its own, broken
 * at the junctions. A road given as `false` is left out (a ring side along a beach), and the roads that would have met
 * it end short of it.
 */
export function gridStreets(grid: StreetGridLines, roads: Record<string, GridRoad | false> & { default: GridRoad }, crossings: readonly CrossingPoint[] = []) {
  const { ew, ns, edgeX, edgeZ } = grid, loop = grid.loop !== false, short = loop ? .5 : 0;
  const stepped = (ax: number, az: number, bx: number, bz: number): PlanPoint[] => {
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 8));
    return Array.from({ length: n + 1 }, (_, i) => [ax + (bx - ax) * i / n, az + (bz - az) * i / n] as const);
  };
  const street = (id: string, axis: 'x' | 'z', line: PlanPoint[]): GridStreet => {
    const { width = grid.width ?? 16, lanes = 2, kerb, verge, footway, vergeWidth, footwayWidth } = roads[id] || roads.default;
    const planted = verge === 'none' ? 0 : vergeWidth ?? 1.5;
    return { id, axis, line, width, lanes, kerb, verge, footway, vergeWidth, footwayWidth: footwayWidth ?? 3.7 - planted, centre: false };
  };
  const x = edgeX - short, z = edgeZ - short;
  const span = (id: string, edge: number) => { const road = roads[id]; return (road && road.span) || [-edge, edge] as const; };
  const streets = [
    ...ew.map(at => { const [a, b] = span(`ew${at}`, x); return street(`ew${at}`, 'x', stepped(a, at, b, at)); }),
    ...ns.map(at => { const [a, b] = span(`ns${at}`, z); return street(`ns${at}`, 'z', stepped(at, a, at, b)); }),
    ...(loop ? [
      street('ring-z-', 'x', stepped(-x, -edgeZ, x, -edgeZ)), street('ring-z+', 'x', stepped(-x, edgeZ, x, edgeZ)),
      street('ring-x-', 'z', stepped(-edgeX, -z, -edgeX, z)), street('ring-x+', 'z', stepped(edgeX, -z, edgeX, z)),
    ] : []),
  ].filter(s => roads[s.id] !== false);
  for (const id of Object.keys(roads)) if (id !== 'default' && roads[id] !== false && !streets.some(s => s.id === id)) throw new Error(`No grid road ${id}`);
  return createKerbedStreets(streets, crossings) as Omit<KerbedStreets, 'streets'> & { readonly streets: readonly GridStreet[] };
}
export type GridKerbedStreets = ReturnType<typeof gridStreets>;
