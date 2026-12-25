/**
 * A district whose streets come from a plan (`PlanStreet`, level-plan.ts) at street level: its roads as kerbed streets
 * (kerbed-streets.ts), each with the finish the district gives it. Walks are not carriageways and are left out; so is
 * any road the district gives no finish, which stays as the district draws it.
 *
 * Plain geometry only (no three.js).
 */
import { planPath, streetPavement, type PlanPoint, type PlanStreet } from './level-plan';
import { createKerbedStreets, type CrossingPoint, type KerbedStreet, type KerbedStreets, type StreetFinish, type StreetOut } from './kerbed-streets';

/**
 * A street's finish, the verge's width where it has one (taken out of the plan's pavement), whether it has a centre
 * line (two-lane streets of 8 m and over, when not given), and its width kerb to kerb where that is narrower than the
 * plan's: where the five-foot ways of the rows either side come out to the kerb, the carriageway is what is left
 * between them, and the plan's width given up goes to the pavement.
 */
export type PlanStreetFinish = StreetFinish & { /** Where it runs out into the next district (roads-out.ts). */ outs?: readonly StreetOut[]; vergeWidth?: number; centre?: boolean; width?: number };
interface Edge { minX: number; maxX: number; minZ: number; maxZ: number }

/**
 * A road the plan draws to the district's edge runs on past it, out over the apron of ground beyond: otherwise the
 * pavement would close across its end in a kerb, in plain sight of anyone standing at the edge.
 */
function runOut(line: readonly PlanPoint[], edge: Edge, by: number): PlanPoint[] {
  const out: PlanPoint[] = line.map(p => [p[0], p[1]] as const);
  const atEdge = ([x, z]: PlanPoint) => x <= edge.minX + 1 || x >= edge.maxX - 1 || z <= edge.minZ + 1 || z >= edge.maxZ - 1;
  const past = (end: PlanPoint, before: PlanPoint): PlanPoint => { const dx = end[0] - before[0], dz = end[1] - before[1], l = Math.hypot(dx, dz) || 1; return [end[0] + dx / l * by, end[1] + dz / l * by]; };
  if (atEdge(out[out.length - 1])) out.push(past(out[out.length - 1], out[out.length - 2]));
  if (atEdge(out[0])) out.unshift(past(out[0], out[1]));
  return out;
}

export function planKerbedStreet(street: PlanStreet, finish: PlanStreetFinish, edge: Edge, apron = 28): KerbedStreet {
  const { vergeWidth, centre, width = street.width, ...edges } = finish, verge = edges.verge === 'none' ? 0 : vergeWidth ?? 1.5;
  const footway = streetPavement(street) + (street.width - width) / 2 - verge;
  return { id: street.id, name: street.name, line: runOut(planPath(street), edge, apron), width, ...edges, ...(verge ? { vergeWidth: verge } : {}), footwayWidth: Math.max(1, footway), centre: centre ?? width >= 8 };
}

/** The plan's roads that have a finish, kerbed, with the district's crossings. */
export function planKerbedStreets(streets: readonly PlanStreet[], finish: Readonly<Record<string, PlanStreetFinish>>, edge: Edge, crossings: readonly CrossingPoint[] = [], apron = 28): KerbedStreets {
  return createKerbedStreets(streets.filter(street => street.kind === 'road' && finish[street.id]).map(street => planKerbedStreet(street, finish[street.id], edge, apron)), crossings);
}

/**
 * The streets' ground height (`KerbedStreets.height`) as a district's bounds ask for it, for every footstep a bot's
 * navigator tries: a metre grid, filled as it is asked, answers at once wherever a square lies wholly on the
 * carriageway or wholly off it, away from the dropped kerbs; only squares a kerb line crosses are worked out exactly.
 */
export function quickHeight(streets: KerbedStreets, edge: Edge, margin = 40): (x: number, z: number) => number {
  const minX = Math.floor(edge.minX - margin), minZ = Math.floor(edge.minZ - margin), w = Math.ceil(edge.maxX + margin) - minX, d = Math.ceil(edge.maxZ + margin) - minZ;
  // 0 not yet asked, 1 off the carriageway, 2 on it, 3 worked out each time.
  const grid = new Uint8Array(w * d), road = -streets.drop;
  return (x: number, z: number) => {
    const i = Math.floor(x) - minX, j = Math.floor(z) - minZ;
    if (i < 0 || j < 0 || i >= w || j >= d) return streets.height(x, z);
    const k = j * w + i; let kind = grid[k];
    if (!kind) {
      const cx = minX + i + .5, cz = minZ + j + .5, s = streets.field().signed(cx, cz);
      kind = grid[k] = Math.abs(s) < .8 || streets.crossingAt(cx, cz, 1) ? 3 : s < 0 ? 2 : 1;
    }
    return kind === 1 ? 0 : kind === 2 ? road : streets.height(x, z);
  };
}
