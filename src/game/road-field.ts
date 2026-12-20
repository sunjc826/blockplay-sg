/**
 * Where a district's carriageway is: the union of its road outlines, answered fast enough to be asked for every
 * footstep, grass tuft and wheel. `inside` says whether a point is on the carriageway; `signed` gives the distance
 * to the kerb line, negative on the carriageway, exact within `reach` of it and clamped to ±`reach` past that.
 *
 * Data and plain geometry only (no three.js), so collision, the server and tests can share it.
 */
import type { PlanPoint } from './level-plan';

export interface RoadField {
  readonly outlines: readonly (readonly PlanPoint[])[];
  readonly reach: number;
  inside(x: number, z: number): boolean;
  signed(x: number, z: number): number;
  /** The outline whose kerb line passes nearest, within `reach`; -1 if none does. */
  nearest(x: number, z: number): number;
  /** Whether a kerb line passes within `reach` of anywhere in this box: outside such boxes `inside` is the same everywhere. */
  near(minX: number, minZ: number, maxX: number, maxZ: number): boolean;
}

/** Outline edges are tested for lying inside another road in pieces this long. */
const PIECE = .25;
/** Points a side, in each cell near a kerb, at which the quick side test is checked against the outlines once. */
const CHECK = 5;
const key = (i: number, j: number) => (i + 32768) * 65536 + j + 32768;

export function createRoadField(outlines: readonly (readonly PlanPoint[])[], options: { cell?: number; reach?: number } = {}): RoadField {
  const cell = options.cell ?? 2, reach = options.reach ?? 2;
  // Every kerb piece, as x0 z0 x1 z1, the way off the carriageway across it (a unit normal) and its outline, binned
  // into each cell within `reach` of its box.
  const edges: number[] = [], normals: number[] = [], owners: number[] = [], edgeBins = new Map<number, number[]>(), shapeBins = new Map<number, number[]>();
  const bin = (bins: Map<number, number[]>, minX: number, minZ: number, maxX: number, maxZ: number, item: number) => {
    for (let i = Math.floor(minX / cell); i <= Math.floor(maxX / cell); i++) for (let j = Math.floor(minZ / cell); j <= Math.floor(maxZ / cell); j++) {
      const k = key(i, j), row = bins.get(k); if (row) row.push(item); else bins.set(k, [item]);
    }
  };
  outlines.forEach((outline, shape) => {
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    for (const [x, z] of outline) { minX = Math.min(minX, x); minZ = Math.min(minZ, z); maxX = Math.max(maxX, x); maxZ = Math.max(maxZ, z); }
    bin(shapeBins, minX, minZ, maxX, maxZ, shape);
  });
  const none: number[] = [];
  // Each outline's edges sorted into rows of the grid by the z they span, so the crossing-number test only looks at
  // the edges that can cross a point's row: a long street's outline has hundreds.
  const rows = outlines.map(outline => {
    const byRow = new Map<number, number[]>();
    for (let n = 0, m = outline.length - 1; n < outline.length; m = n++) {
      const z0 = Math.min(outline[n][1], outline[m][1]), z1 = Math.max(outline[n][1], outline[m][1]);
      for (let j = Math.floor(z0 / cell); j <= Math.floor(z1 / cell); j++) { const row = byRow.get(j); if (row) row.push(n); else byRow.set(j, [n]); }
    }
    return byRow;
  });
  const within = (shape: number, x: number, z: number) => {
    const outline = outlines[shape], row = rows[shape].get(Math.floor(z / cell)); if (!row) return false;
    let odd = false;
    for (const n of row) {
      const m = n === 0 ? outline.length - 1 : n - 1, [xi, zi] = outline[n], [xj, zj] = outline[m];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) odd = !odd;
    }
    return odd;
  };
  /** Crossing-number test against the outlines whose boxes reach this cell, leaving out one of them if asked. */
  const contains = (x: number, z: number, except = -1) => {
    for (const shape of shapeBins.get(key(Math.floor(x / cell), Math.floor(z / cell))) ?? none) if (shape !== except && within(shape, x, z)) return true;
    return false;
  };
  // Only the kerb line counts: where one road's outline runs inside another's (a junction), that stretch is
  // carriageway on both sides and is left out. Edges are cut into short pieces for the test.
  outlines.forEach((outline, shape) => {
    outline.forEach(([x0, z0], n) => {
    const [x1, z1] = outline[(n + 1) % outline.length], length = Math.hypot(x1 - x0, z1 - z0) || 1, pieces = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / PIECE));
    for (let p = 0; p < pieces; p++) {
      const ax = x0 + (x1 - x0) * p / pieces, az = z0 + (z1 - z0) * p / pieces, bx = x0 + (x1 - x0) * (p + 1) / pieces, bz = z0 + (z1 - z0) * (p + 1) / pieces;
      if (contains((ax + bx) / 2, (az + bz) / 2, shape)) continue;
      bin(edgeBins, Math.min(ax, bx) - reach, Math.min(az, bz) - reach, Math.max(ax, bx) + reach, Math.max(az, bz) + reach, edges.length / 4);
      // Which way is off the carriageway, read beside the piece itself: an outline that folds over at a tight bend
      // turns the other way in the fold, so its winding as a whole cannot say.
      const nx = (z1 - z0) / length, nz = -(x1 - x0) / length, turn = contains((ax + bx) / 2 + nx * .01, (az + bz) / 2 + nz * .01) ? -1 : 1;
      edges.push(ax, az, bx, bz); normals.push(turn * nx, turn * nz); owners.push(shape);
    }
    });
  });
  // A cell no kerb line comes near is all carriageway or all not: answered once, from its middle.
  const uniform = new Map<number, boolean>();
  // The nearest kerb piece to the last point asked about: its squared distance, its outline, and which side of it
  // the point is on (0 where that cannot be read from the piece alone: past its end, at a corner).
  let best = 0, owner = -1, side = 0;
  const closest = (x: number, z: number, row: readonly number[]) => {
    best = reach * reach; owner = -1; side = 0;
    for (const e of row) {
      const o = e * 4, ax = edges[o], az = edges[o + 1], dx = edges[o + 2] - ax, dz = edges[o + 3] - az, length = dx * dx + dz * dz;
      const raw = length > 0 ? ((x - ax) * dx + (z - az) * dz) / length : 0, t = Math.max(0, Math.min(1, raw));
      const ex = x - ax - dx * t, ez = z - az - dz * t, d = ex * ex + ez * ez;
      if (d < best) { best = d; owner = owners[e]; side = raw > 1e-6 && raw < 1 - 1e-6 ? Math.sign(ex * normals[e * 2] + ez * normals[e * 2 + 1]) : 0; }
    }
  };
  /** Cells near a kerb where the side of the nearest piece cannot be trusted (two roads' ends overlap and leave a
   * sliver between them): there the outlines are tested directly. */
  const doubtful = new Set<number>();
  const sideOf = (x: number, z: number, row: readonly number[], k: number) => {
    if (doubtful.has(k)) return contains(x, z);
    closest(x, z, row); return side ? side < 0 : contains(x, z);
  };
  for (const [k, row] of edgeBins) {
    const i = Math.floor(k / 65536) - 32768, j = k % 65536 - 32768;
    for (let a = 0; a < CHECK && !doubtful.has(k); a++) for (let b = 0; b < CHECK; b++) {
      const x = (i + (a + .5) / CHECK) * cell, z = (j + (b + .5) / CHECK) * cell;
      if (sideOf(x, z, row, k) !== contains(x, z)) { doubtful.add(k); break; }
    }
  }
  const inside = (x: number, z: number) => {
    const i = Math.floor(x / cell), j = Math.floor(z / cell), k = key(i, j), row = edgeBins.get(k);
    if (row) return sideOf(x, z, row, k);
    let answer = uniform.get(k);
    if (answer === undefined) { answer = contains((i + .5) * cell, (j + .5) * cell); uniform.set(k, answer); }
    return answer;
  };
  const signed = (x: number, z: number) => {
    const i = Math.floor(x / cell), j = Math.floor(z / cell), row = edgeBins.get(key(i, j));
    if (!row) return inside(x, z) ? -reach : reach;
    closest(x, z, row);
    const on = doubtful.has(key(i, j)) || !side ? contains(x, z) : side < 0, d = Math.sqrt(best);
    return on ? -d : d;
  };
  const nearest = (x: number, z: number) => {
    const row = edgeBins.get(key(Math.floor(x / cell), Math.floor(z / cell)));
    if (!row) return -1;
    closest(x, z, row); return owner;
  };
  const near = (minX: number, minZ: number, maxX: number, maxZ: number) => {
    for (let i = Math.floor(minX / cell); i <= Math.floor(maxX / cell); i++) for (let j = Math.floor(minZ / cell); j <= Math.floor(maxZ / cell); j++)
      if (edgeBins.has(key(i, j))) return true;
    return false;
  };
  return { outlines, reach, inside, signed, nearest, near };
}
