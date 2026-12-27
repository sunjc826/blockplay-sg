import type { RegionId } from './region-ids.ts';
import type { PlanPoint } from './level-plan';
import { CROSSING, stations, type KerbedStreet, type KerbedStreets } from './kerbed-streets';

/**
 * What stands along a kerbed street and lies in its pavement, worked out from the street data alone
 * (kerbed-streets.ts): traffic lights and railings at the junctions, street-name plates, the beacons of the zebras,
 * hydrants, inspection covers and the drains. Pure data, no three.js: `street-fixtures.ts` builds it. The photographs
 * and rules it follows are in docs/STREET-DETAIL.md.
 */

/**
 * How a street sheds its water, past the gully gratings every kerbed street has (street-ground.ts):
 * - `covered`: a drain under the footpath, whose concrete is its lid; all that shows is a steel grating every 6 m.
 * - `channel`: a concrete channel in the road against the kerb, with long gratings (industrial roads).
 * - `open`: a small open drain along the back of the footpath (shophouse streets, older estates).
 * - `deep`: a walled drain a metre deep and more, railed.
 */
export type DrainStyle = 'covered' | 'channel' | 'open' | 'deep';
const STREET_DRAINS: Partial<Record<RegionId, { rest: DrainStyle; streets?: Record<string, DrainStyle> }>> = {
  'toa-payoh': { rest: 'covered', streets: { 'lorong-1': 'open', 'kim-keat-avenue': 'open' } },
  queenstown: { rest: 'covered', streets: { 'stirling-road': 'open', 'tanglin-halt-road': 'open' } },
  tuas: { rest: 'channel' },
  chinatown: { rest: 'open', streets: { 'new-bridge-road': 'covered', 'south-bridge-road': 'covered', 'upper-cross': 'covered' } },
  'botanic-gardens': { rest: 'covered', streets: { 'bukit-timah-road': 'deep' } },
};
/** The shophouse districts: the wide main roads have covered drains, the streets between them open ones. */
const SHOPHOUSES: readonly RegionId[] = ['kampong-glam', 'little-india', 'geylang', 'katong-joo-chiat'];
export function drainStyle(region: RegionId, street: Pick<KerbedStreet, 'id' | 'width'>): DrainStyle {
  const own = STREET_DRAINS[region];
  return own?.streets?.[street.id] ?? own?.rest ?? (SHOPHOUSES.includes(region) && street.width < 9 ? 'open' : 'covered');
}

/** Metres. Drain sizes are PUB's Code of Practice on Surface Water Drainage: 4.3.1, 4.5.1, 9.8.1, 9.9 and 9.11.4. */
export const DRAIN = {
  grating: { along: .7, across: .85, step: 6 }, channel: { width: .4, grating: 1.1, step: 6 },
  open: { width: .45, depth: .6 }, deep: { width: 1.1, depth: 1.3 }, run: 14, bridge: 2.6,
} as const;
export const FIXTURES = {
  /** A junction has traffic lights where every street in it is this wide or wider; the arm reaches over one this wide. */
  signalStreet: 8, armStreet: 9, signalSetback: 5.5,
  plateHeight: 2.8, beaconHeight: 2.86, railHeight: 1, hydrantStep: 90, chamberStep: 64, sumpStep: 46,
} as const;
/** Kerb stone, as street-ground.ts lays it. */
const STONE = .3;

export interface FixtureSpot { x: number; z: number }
/** `dx, dz` is the way it faces. */
export interface FacingSpot extends FixtureSpot { dx: number; dz: number }
export interface StreetSignal extends FacingSpot { /** How far the arm reaches over the road; 0 for a post alone. */ reach: number; /** Which of the junction's two turns is this arm's. */ phase: 0 | 1 }
export interface StreetPlate extends FixtureSpot { /** The street's direction, which the plate lies along. */ tx: number; tz: number; text: string }
export interface FlatPiece extends FixtureSpot { tx: number; tz: number; along: number; across: number; kind: 'grating' | 'mesh' | 'chamber' | 'channel' }
export interface DrainRun { points: PlanPoint[]; width: number; depth: number }
export interface Junction extends FixtureSpot { streets: [number, number]; arms: { street: number; dx: number; dz: number }[] }
export interface StreetFixturePlan {
  junctions: Junction[]; signals: StreetSignal[]; beacons: FacingSpot[]; plates: StreetPlate[]; /** Facing the road, and the ground they stand on once built. */ hydrants: (FacingSpot & { y?: number })[]; sumps: FlatPiece[];
  flats: FlatPiece[]; drains: DrainRun[]; railings: PlanPoint[][];
}
export interface FixturePlanOptions {
  /** Nothing solid stands within `room` of the point. */
  clear: (x: number, z: number, room: number) => boolean;
  /** Clear, and not a place the game keeps open: a post or a railing may stand there. */
  free?: (x: number, z: number, room: number) => boolean;
  /** Lines of covered walkways: a mesh drain runs beside each. */
  linkways?: readonly (readonly PlanPoint[])[];
}

/** A plate as the real ones are written: Lor 6 Toa Payoh, Keong Saik Rd. None for a street with no real name. */
export function plateText(street: Pick<KerbedStreet, 'id' | 'name'>) {
  const words = street.id.split('-').filter(word => !['north', 'south', 'east', 'west'].includes(word));
  const name = street.name ?? (/^(road|street|avenue|drive|crescent)$/.test(words[words.length - 1]) ? words.map(word => word === 'queens' ? "Queen's" : word[0].toUpperCase() + word.slice(1)).join(' ') : '');
  // Names the plans made up for a road without one are written "River road", "Garden link".
  if (!name || /\s[a-z]/.test(name)) return '';
  return name.replace(/^(.+) Lorong (\d+)$/, 'Lor $2 $1').replace(/^Lorong\b/, 'Lor').replace(/\bRoad$/, 'Rd').replace(/\bStreet$/, 'St').replace(/\bAvenue\b/, 'Ave').replace(/\bCrescent$/, 'Cres').replace(/\bDrive$/, 'Dr').replace(/^Jalan\b/, 'Jln').replace(/^Upper\b/, 'Upp');
}

/** Where two streets meet or cross, and which ways each of them leads off. */
export function streetJunctions(streets: KerbedStreets): Junction[] {
  const out: Junction[] = [], list = streets.streets, inside = streets.field().inside;
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) for (let p = 1; p < list[i].line.length; p++) for (let q = 1; q < list[j].line.length; q++) {
    const [a, b] = [list[i].line[p - 1], list[i].line[p]], [c, d] = [list[j].line[q - 1], list[j].line[q]];
    const rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1], cross = rx * sz - rz * sx, r = Math.hypot(rx, rz), s = Math.hypot(sx, sz);
    if (r < 1e-6 || s < 1e-6 || Math.abs(cross) < .2 * r * s) continue; // one street running on into another is no junction
    const t = ((c[0] - a[0]) * sz - (c[1] - a[1]) * sx) / cross, u = ((c[0] - a[0]) * rz - (c[1] - a[1]) * rx) / cross;
    if (t < -2 / r || t > 1 + 2 / r || u < -2 / s || u > 1 + 2 / s) continue;
    const x = a[0] + rx * t, z = a[1] + rz * t;
    if (out.some(k => Math.hypot(k.x - x, k.z - z) < 8)) continue;
    const arms = ([[i, rx / r, rz / r], [i, -rx / r, -rz / r], [j, sx / s, sz / s], [j, -sx / s, -sz / s]] as const)
      .filter(([, dx, dz]) => inside(x + dx * 14, z + dz * 14)).map(([street, dx, dz]) => ({ street, dx, dz }));
    out.push({ x, z, streets: [i, j], arms });
  }
  return out;
}

export function planStreetFixtures(region: RegionId, streets: KerbedStreets, options: FixturePlanOptions): StreetFixturePlan {
  const list = streets.streets, field = streets.field(), { clear, free = clear } = options, junctions = streetJunctions(streets);
  const plan: StreetFixturePlan = { junctions, signals: [], beacons: [], plates: [], hydrants: [], sumps: [], flats: [], drains: [], railings: [] };
  const nearJunction = (x: number, z: number, room: number) => junctions.some(k => Math.hypot(k.x - x, k.z - z) < room);
  const atCrossing = (x: number, z: number, margin = 0) => !!streets.crossingAt(x, z, margin);
  const standing: FixtureSpot[] = [];
  /** Moves a point off the carriageway along (nx, nz) until it is `off` behind the kerb, and takes the place if it is free. */
  const stand = (x: number, z: number, nx: number, nz: number, off: number, room = .35): FixtureSpot | null => {
    for (let i = 0; i < 60 && field.signed(x, z) < off; i++) { x += nx * .1; z += nz * .1; }
    if (field.signed(x, z) < off - .05 || !free(x, z, room) || standing.some(p => Math.hypot(p.x - x, p.z - z) < .8)) return null;
    const spot = { x, z }; standing.push(spot); return spot;
  };

  // Zebras: a banded post with an amber globe on the left of each approach (traffic keeps left), its sign to the driver.
  for (const c of streets.crossings) for (const s of [-1, 1]) {
    const hx = c.tx * s, hz = c.tz * s, lx = hz, lz = -hx;
    for (const back of [CROSSING.half + CROSSING.flare + .3, CROSSING.half + CROSSING.flare + 1.3]) {
      const spot = stand(c.x - hx * back + lx * c.half, c.z - hz * back + lz * c.half, lx, lz, .5);
      if (spot) { plan.beacons.push({ ...spot, dx: -hx, dz: -hz }); break; }
    }
  }

  for (const k of junctions) {
    const [first, second] = k.streets, lights = k.arms.length > 2 && Math.min(list[first].width, list[second].width) >= FIXTURES.signalStreet, named = new Set<string>();
    for (const { street, dx, dz } of k.arms) {
      const own = list[street], other = list[street === first ? second : first], half = own.width / 2, lx = -dz, lz = dx;
      const at = (out: number, across: number) => [k.x + dx * out + lx * across, k.z + dz * out + lz * across] as const;
      const line = other.width / 2 + FIXTURES.signalSetback;
      if (lights && !atCrossing(...at(line, half), 1)) {
        const [x, z] = at(line, half), spot = stand(x, z, lx, lz, .6);
        if (spot) plan.signals.push({ ...spot, dx, dz, reach: own.width >= FIXTURES.armStreet ? half + .4 : 0, phase: street === first ? 0 : 1 });
      }
      const text = plateText(own);
      if (text && !named.has(text)) {
        const [x, z] = at(other.width / 2 + 2.6, half + .4), l = Math.hypot(dx + lx, dz + lz), spot = stand(x, z, (dx + lx) / l, (dz + lz) / l, .9);
        if (spot) { plan.plates.push({ ...spot, tx: dx, tz: dz, text }); named.add(text); }
      }
      // A railing keeps people off the road behind the lights; a hedge does it where there is one.
      if (lights && own.verge !== 'hedge') {
        const points: PlanPoint[] = [];
        for (let i = 0; i <= 6; i++) {
          let [x, z] = at(line + 3.5 + i * 1.8, half - 1);
          for (let n = 0; n < 60 && field.signed(x, z) < .2; n++) { x += lx * .1; z += lz * .1; }
          if (field.signed(x, z) < .15 || field.signed(x, z) > .6 || atCrossing(x, z, .5) || !free(x, z, .3)) break;
          points.push([x, z]);
        }
        if (points.length > 3) plan.railings.push(points);
      }
    }
  }

  list.forEach((street, index) => {
    const verge = street.verge === 'none' ? 0 : street.vergeWidth ?? 1.5, foot = street.footwayWidth ?? 3, style = drainStyle(region, street), half = street.width / 2;
    // The field answers only within 2 m of a kerb: further back, a point is this street's unless another's kerb is near.
    const own = (x: number, z: number, off: number) => { const near = field.nearest(x, z); return (near === index || near < 0 && off > 1.8) && field.signed(x, z) > Math.min(1.9, off) - .2; };
    for (const side of [-1, 1]) {
      const every = (step: number, from: number, visit: (put: (off: number) => [number, number], tx: number, tz: number, at: number) => void) => {
        for (const p of stations(street.line, step, from)) {
          const tx = Math.cos(p.yaw), tz = -Math.sin(p.yaw);
          visit(off => [p.x - tz * side * (half + off), p.z + tx * side * (half + off)], tx, tz, p.at);
        }
      };
      const flat = (x: number, z: number, tx: number, tz: number, along: number, across: number, kind: FlatPiece['kind'], off: number) => {
        if (!own(x, z, off) || atCrossing(x, z, .6) || nearJunction(x, z, half + 4) || !clear(x, z, across / 2)) return;
        // Where two streets' footpaths run together, one of them has it.
        if (plan.flats.some(p => p.kind !== 'channel' && Math.hypot(p.x - x, p.z - z) < 2.5)) return;
        plan.flats.push({ x, z, tx, tz, along, across, kind });
      };
      if (style === 'covered') every(DRAIN.grating.step, side > 0 ? 3 : 6, (put, tx, tz) => {
        const off = STONE + verge + foot / 2; flat(...put(off), tx, tz, DRAIN.grating.along, Math.min(DRAIN.grating.across, foot - .3), 'grating', off);
      });
      if (style === 'channel') {
        const off = -DRAIN.channel.width / 2;
        every(2, 1, (put, tx, tz, at) => {
          const [x, z] = put(off);
          if (field.nearest(x, z) !== index || Math.abs(field.signed(x, z) - off) > .06 || atCrossing(x, z, 14) || nearJunction(x, z, half + 8)) return;
          plan.flats.push({ x, z, tx, tz, along: 2, across: DRAIN.channel.width, kind: 'channel' });
          if (Math.round(at - 1) % DRAIN.channel.step === 0) plan.flats.push({ x, z, tx, tz, along: DRAIN.channel.grating, across: DRAIN.channel.width - .08, kind: 'grating' });
        });
      }
      if (style === 'open' || style === 'deep') {
        const size = DRAIN[style], off = style === 'open' ? STONE + verge + foot - size.width / 2 - .08 : STONE + verge + foot + size.width / 2 + .25;
        let run: PlanPoint[] = [], length = 0;
        const close = () => {
          if (run.length > 2) {
            plan.drains.push({ points: run, width: size.width, depth: size.depth });
            if (style === 'deep') plan.railings.push(run.map((p, i) => {
              const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = -side * (size.width / 2 + .1);
              return [p[0] - (b[1] - a[1]) / l * n, p[1] + (b[0] - a[0]) / l * n] as const;
            }));
          }
          run = []; length = 0;
        };
        every(1, 1, put => {
          const [x, z] = put(off);
          // A lid every so often, where people step over it; it stops at crossings, corners and anything in the way.
          if (length >= DRAIN.run + DRAIN.bridge) length = 0;
          if (length >= DRAIN.run || !own(x, z, off) || atCrossing(x, z, .8) || nearJunction(x, z, half + 5) || !(style === 'deep' ? free : clear)(x, z, size.width / 2 + .1)) { const kept = length; close(); length = kept >= DRAIN.run ? kept + 1 : 0; return; }
          run.push([x, z]); length++;
        });
        close();
      }
      every(FIXTURES.chamberStep, side > 0 ? 17 : 41, (put, tx, tz) => {
        const off = STONE + verge + Math.min(foot * .4, 1); if (foot >= 1.6) flat(...put(off), tx, tz, .9, .9, 'chamber', off);
      });
      every(FIXTURES.hydrantStep, side > 0 ? 29 : 74, put => {
        const off = STONE + (verge && street.verge !== 'hedge' ? .5 : verge + (verge ? foot + .25 : .3)), [x, z] = put(off);
        if (own(x, z, off) && !atCrossing(x, z, 2) && !nearJunction(x, z, half + 9)) { const spot = stand(x, z, 0, 0, Math.min(1.9, off) - .2, .5); if (spot) { const [nx, nz] = put(off - 1); plan.hydrants.push({ ...spot, dx: nx - x, dz: nz - z }); } }
      });
      if (street.verge === 'grass' && verge >= 1.2) every(FIXTURES.sumpStep, side > 0 ? 21 : 37, (put, tx, tz) => {
        const off = STONE + verge / 2, [x, z] = put(off);
        if (own(x, z, off) && !atCrossing(x, z, 3) && !nearJunction(x, z, half + 9) && clear(x, z, .9) && !standing.some(p => Math.hypot(p.x - x, p.z - z) < 1.5)) plan.sumps.push({ x, z, tx, tz, along: .9, across: .75, kind: 'grating' });
      });
    }
  });

  for (const line of options.linkways ?? []) for (const p of stations(line, 1, .5)) {
    const tx = Math.cos(p.yaw), tz = -Math.sin(p.yaw), x = p.x - tz * 2.45, z = p.z + tx * 2.45;
    if (field.signed(x, z) > 1.5 && clear(x, z, .2)) plan.flats.push({ x, z, tx, tz, along: 1, across: .3, kind: 'mesh' });
  }
  return plan;
}
