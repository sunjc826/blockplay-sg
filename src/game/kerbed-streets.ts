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
export interface KerbedStreet extends StreetFinish {
  id: string;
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
    return planRibbon(line, street.width);
  };
  let built: RoadField | undefined;
  const field = () => built ??= createRoadField(streets.map((_, i) => carriageway(i)));
  const crossings: StreetCrossing[] = crossingPoints.map(([id, px, pz]) => {
    const street = streets.find(s => s.id === id);
    if (!street) throw new Error(`No street ${id} for a crossing`);
    const at = onLine(street.line, px, pz);
    return { road: id, x: at.x, z: at.z, tx: at.tx, tz: at.tz, half: street.width / 2 };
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
