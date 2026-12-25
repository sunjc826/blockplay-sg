/**
 * What the HDB towns (Bishan, Punggol, Tampines, Toa Payoh, Yishun) share in bringing their streets to street level
 * (docs/STREET-LEVEL.md): their roads' kerbed streets from the plan's `PlanStreet`s and a finish for each, and the
 * land the street ground is cut out of with the district's water left out of it.
 *
 * Plain geometry and data only (no three.js).
 */
import { planPath, streetPavement, type PlanPoint, type PlanStreet } from './level-plan';
import { createKerbedStreets, type CrossingPoint, type KerbedStreet, type KerbedStreets, type StreetFinish, type StreetOut } from './kerbed-streets';
import { ARENA_TEAMS, TDM_AREAS } from './arena-match';
import type { WorldZoneId } from './world-zones';

/** The kerb stone's width (street-ground.ts, `KERB_STONE`), which this plain module cannot import. */
const KERB_STONE_WIDTH = .3;

/** A street's finish, and its widths when the plan's pavement does not give them. */
export type HeartlandFinish = StreetFinish & { /** Where it runs out into the next district (roads-out.ts). */ outs?: readonly StreetOut[]; vergeWidth?: number; footwayWidth?: number; centre?: boolean };

/**
 * The roads of a plan as kerbed streets: each with its finish, its footway out to the edge of the pavement the plan
 * gives it (past the kerb stone and the verge) unless the finish says otherwise, and `line` to change the line a
 * street is laid along (a straight one cut into steps, say).
 */
export function heartlandStreets(streets: readonly PlanStreet[], finish: Readonly<Record<string, HeartlandFinish>>, crossings: readonly CrossingPoint[],
  options: { line?: (street: PlanStreet) => PlanPoint[] } = {}): KerbedStreets {
  return createKerbedStreets(streets.filter(street => street.kind === 'road').map((street): KerbedStreet => {
    const f = finish[street.id];
    if (!f) throw new Error(`No finish for street ${street.id}`);
    const verge = f.verge === 'none' ? 0 : f.vergeWidth ?? 1.5;
    return { id: street.id, name: street.name, line: options.line?.(street) ?? planPath(street), width: street.width, ...f, footwayWidth: f.footwayWidth ?? Math.max(1.2, streetPavement(street) - KERB_STONE_WIDTH - verge) };
  }), crossings);
}

const ringArea = (ring: readonly PlanPoint[]) => ring.reduce((sum, [x, z], i) => { const [nx, nz] = ring[(i + 1) % ring.length]; return sum + x * nz - nx * z; }, 0);

/**
 * The land with holes in it (water), as one outline: each hole is reached from the land's nearest corner by a slit,
 * so the street ground, which takes one outline, lays nothing of its bed under the water.
 */
export function withoutWater(land: readonly PlanPoint[], holes: readonly (readonly PlanPoint[])[]): PlanPoint[] {
  let out = [...land];
  for (const hole of holes) {
    const ring = Math.sign(ringArea(hole)) === Math.sign(ringArea(out)) ? [...hole].reverse() : [...hole];
    let best = { d: Infinity, i: 0, j: 0 };
    out.forEach(([x, z], i) => ring.forEach(([hx, hz], j) => { const d = Math.hypot(hx - x, hz - z); if (d < best.d) best = { d, i, j }; }));
    out = [...out.slice(0, best.i + 1), ...ring.slice(best.j), ...ring.slice(0, best.j + 1), ...out.slice(best.i)];
  }
  return out;
}

/** The part of an outline between two x (Sutherland–Hodgman against the two sides): for water a bridge crosses, so
 * the land runs on under the bridge's deck. */
export function clipBetweenX(outline: readonly PlanPoint[], minX: number, maxX: number): PlanPoint[] {
  const clip = (points: readonly PlanPoint[], inside: (p: PlanPoint) => boolean, at: number) => {
    const out: PlanPoint[] = [];
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length], pin = inside(p), qin = inside(q);
      if (pin) out.push(p);
      if (pin !== qin) { const t = (at - p[0]) / (q[0] - p[0]); out.push([at, p[1] + (q[1] - p[1]) * t]); }
    });
    return out;
  };
  return clip(clip(outline, p => p[0] >= minX, minX), p => p[0] <= maxX, maxX);
}

/** Where a district's arenas put someone or send a bot: every team's starts and every patrol point. A verge tree or a
 * crossing's bollard keeps off them (with `streetKeepClear`). */
export const arenaPoints = (region: WorldZoneId) => TDM_AREAS.filter(area => area.region === region)
  .flatMap(area => [...ARENA_TEAMS.flatMap(team => area.spawns[team]), ...area.patrols]);
