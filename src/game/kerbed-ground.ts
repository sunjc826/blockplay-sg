/**
 * Ground cut along a district's kerb line (`road-field`): the pavement and everything laid on it stop at the kerb,
 * the carriageway lies a kerb lower, and a kerb face joins them. Shapes are cut on triangles small enough near the
 * kerb that the cut follows a bent road, and left whole away from it, so a district's ground stays a few draws.
 * Where the ground is not flat (a crossing's dropped kerb) triangles are cut finer and laid on its slope.
 */
import { takeAllSteps, type Steps } from './district-standby';
import * as THREE from 'three';
import type { PlanPoint } from './level-plan';
import type { RoadField } from './road-field';

/** Flat triangles: x and z of each corner, six numbers a triangle. */
export type FlatTriangles = number[];
/** A band of the field: where `lo <= s <= hi`, `s` being the signed distance to the kerb (negative on the road). */
export interface FieldBand { lo: number; hi: number }
export interface CutOptions {
  /** Longest side a triangle is cut on near the kerb. */
  maxEdge?: number;
  /** One number for each source triangle, carried over to the pieces cut from it. */
  tags?: readonly number[];
  /** Whether a box lies on ground that is not flat; triangles there are halved down to `fineEdge`. */
  fine?: (minX: number, minZ: number, maxX: number, maxZ: number) => boolean;
  fineEdge?: number;
}

interface Corner { x: number; z: number; s: number; cut: boolean }
/** Smallest triangle a kerb corner is cut on, and how near the true kerb line a cut must land. */
const CORNER = .2, TRUE = .01;
/** Triangles worked on between places to stop: a millisecond or two of them. */
const STRIDE = 250;

/** Keep the part of a convex polygon on one side of `t`, the field taken as linear along each edge. */
function clip(polygon: Corner[], t: number, keepAbove: boolean): Corner[] {
  const out: Corner[] = [], keeps = (c: Corner) => keepAbove ? c.s >= t : c.s <= t;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length];
    if (keeps(a)) out.push(a);
    if (keeps(a) !== keeps(b)) {
      const f = (t - a.s) / (b.s - a.s);
      out.push({ x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, s: t, cut: keepAbove });
    }
  });
  return out;
}

/**
 * `source` (flat triangles) sorted into the bands between `levels` (rising, each within the field's reach): band 0
 * lies below the first level, band `levels.length` above the last. Triangles are halved along their longest side
 * until each lies wholly in one band or is no longer than `maxEdge`, then cut. `cuts[i]` gathers the pieces of
 * level `i` that bound band `i + 1` from below, each as x0 z0 x1 z1 with that band on its left (x across, z up the
 * page).
 */
export function cutBands(...of: Parameters<typeof cutBandSteps>) { return takeAllSteps(cutBandSteps(...of)); }
/** `cutBands`, able to stop between triangles. */
export function* cutBandSteps(source: FlatTriangles, field: RoadField, levels: readonly number[], options: CutOptions = {}) {
  const maxEdge = options.maxEdge ?? 2, fineEdge = options.fineEdge ?? .5, n = levels.length;
  const bands = Array.from({ length: n + 1 }, () => ({ triangles: [] as FlatTriangles, tags: [] as number[] }));
  const cuts = levels.map(() => [] as number[]);
  const bandOf = (s: number) => { let b = 0; while (b < n && s >= levels[b]) b++; return b; };
  // Seven numbers a triangle while it is worked on: its corners and the tag it came with.
  const stack: number[] = [];
  for (let t = 0; t < source.length / 6; t++) stack.push(...source.slice(t * 6, t * 6 + 6), options.tags?.[t] ?? 0);
  let worked = 0;
  while (stack.length) {
    if (++worked % STRIDE === 0) yield 'cutting';
    const tag = stack.pop()!, cz = stack.pop()!, cx = stack.pop()!, bz = stack.pop()!, bx = stack.pop()!, az = stack.pop()!, ax = stack.pop()!;
    const minX = Math.min(ax, bx, cx), minZ = Math.min(az, bz, cz), maxX = Math.max(ax, bx, cx), maxZ = Math.max(az, bz, cz);
    const ab = Math.hypot(bx - ax, bz - az), bc = Math.hypot(cx - bx, cz - bz), ca = Math.hypot(ax - cx, az - cz), longest = Math.max(ab, bc, ca);
    const split = () => {
      if (longest === ab) { const mx = (ax + bx) / 2, mz = (az + bz) / 2; stack.push(ax, az, mx, mz, cx, cz, tag, mx, mz, bx, bz, cx, cz, tag); }
      else if (longest === bc) { const mx = (bx + cx) / 2, mz = (bz + cz) / 2; stack.push(ax, az, bx, bz, mx, mz, tag, ax, az, mx, mz, cx, cz, tag); }
      else { const mx = (cx + ax) / 2, mz = (cz + az) / 2; stack.push(ax, az, bx, bz, mx, mz, tag, mx, mz, bx, bz, cx, cz, tag); }
    };
    const coarse = longest > fineEdge && !!options.fine?.(minX, minZ, maxX, maxZ);
    const keep = (band: number) => { if (coarse) split(); else { bands[band].triangles.push(ax, az, bx, bz, cx, cz); bands[band].tags.push(tag); } };
    // No kerb near: all carriageway or all not, and further from the kerb than any level.
    if (!field.near(minX, minZ, maxX, maxZ)) { keep(field.inside((ax + bx + cx) / 3, (az + bz + cz) / 3) ? 0 : n); continue; }
    const sa = field.signed(ax, az), sb = field.signed(bx, bz), sc = field.signed(cx, cz);
    // The distance changes by no more than the distance moved, so this settles a triangle without cutting it.
    const low = bandOf(Math.min(sa, sb, sc) - longest), high = bandOf(Math.max(sa, sb, sc) + longest);
    if (low === high) { keep(low); continue; }
    // At a corner of the kerb line the distance bends: there a triangle is halved further, down to `CORNER`, until
    // a straight cut across it lands within `TRUE` of where the kerb is.
    const bent = () => {
      if (longest <= CORNER) return false;
      for (const [u, v, w] of [[.5, .5, 0], [0, .5, .5], [.5, 0, .5], [1 / 3, 1 / 3, 1 / 3]])
        if (Math.abs(field.signed(ax * u + bx * v + cx * w, az * u + bz * v + cz * w) - (sa * u + sb * v + sc * w)) > TRUE) return true;
      return false;
    };
    if (longest > maxEdge || coarse || bent()) { split(); continue; }
    // Cutting keeps the triangle's turn, so a band lies on the side its corners turn towards; read from the
    // triangle, since what is kept can be a sliver with no area of its own (a side lying along a level).
    const anticlockwise = (bx - ax) * (cz - az) - (cx - ax) * (bz - az) > 0;
    const whole: Corner[] = [{ x: ax, z: az, s: sa, cut: false }, { x: bx, z: bz, s: sb, cut: false }, { x: cx, z: cz, s: sc, cut: false }];
    for (let band = bandOf(Math.min(sa, sb, sc)); band <= bandOf(Math.max(sa, sb, sc)); band++) {
      let polygon = whole;
      if (band > 0) polygon = clip(polygon, levels[band - 1], true);
      if (band < n && polygon.length) polygon = clip(polygon.map(c => c.cut ? c : { ...c }), levels[band], false);
      if (polygon.length < 3) continue;
      for (let i = 1; i + 1 < polygon.length; i++) {
        const p = polygon[0], q = polygon[i], r = polygon[i + 1];
        if (Math.abs((q.x - p.x) * (r.z - p.z) - (r.x - p.x) * (q.z - p.z)) > 1e-9) { bands[band].triangles.push(p.x, p.z, q.x, q.z, r.x, r.z); bands[band].tags.push(tag); }
      }
      // The band's lower edge: a side both of whose ends were made by the lower cut.
      if (band > 0) polygon.forEach((a, i) => {
        const b = polygon[(i + 1) % polygon.length];
        if (!a.cut || !b.cut || Math.hypot(b.x - a.x, b.z - a.z) < 1e-6) return;
        // In x, z an anticlockwise run has its inside on the left of each side; the cuts keep the band there.
        if (anticlockwise) cuts[band - 1].push(a.x, a.z, b.x, b.z); else cuts[band - 1].push(b.x, b.z, a.x, a.z);
      });
    }
  }
  return { bands, cuts };
}

/** The part of `source` in one band, and the pieces of its lower edge; see `cutBands`. */
export function cutBand(source: FlatTriangles, field: RoadField, band: FieldBand, maxEdge = 2, tags?: readonly number[]) {
  const levels = [band.lo, band.hi].filter(Number.isFinite), at = band.lo > -Infinity ? 1 : 0;
  const result = cutBands(source, field, levels, { maxEdge, tags });
  return { triangles: result.bands[at].triangles, tags: result.bands[at].tags, cuts: at ? result.cuts[0] : [] };
}

/** Triangles halved along their longest side until none is longer than `maxEdge`: for laying on ground that is not flat. */
export function subdivide(source: FlatTriangles, maxEdge: number): FlatTriangles {
  const out: FlatTriangles = [], stack = [...source], limit = maxEdge * maxEdge;
  while (stack.length) {
    const cz = stack.pop()!, cx = stack.pop()!, bz = stack.pop()!, bx = stack.pop()!, az = stack.pop()!, ax = stack.pop()!;
    const ab = (bx - ax) ** 2 + (bz - az) ** 2, bc = (cx - bx) ** 2 + (cz - bz) ** 2, ca = (ax - cx) ** 2 + (az - cz) ** 2;
    if (Math.max(ab, bc, ca) <= limit) { out.push(ax, az, bx, bz, cx, cz); continue; }
    if (ab >= bc && ab >= ca) { const mx = (ax + bx) / 2, mz = (az + bz) / 2; stack.push(ax, az, mx, mz, cx, cz, mx, mz, bx, bz, cx, cz); }
    else if (bc >= ca) { const mx = (bx + cx) / 2, mz = (bz + cz) / 2; stack.push(bx, bz, mx, mz, ax, az, mx, mz, cx, cz, ax, az); }
    else { const mx = (cx + ax) / 2, mz = (cz + az) / 2; stack.push(cx, cz, mx, mz, bx, bz, mx, mz, ax, az, bx, bz); }
  }
  return out;
}

/**
 * Triangles halved along their longest side only where `height` bends under them by more than `tolerance` (tested at
 * the midpoints of the sides and the middle), down to `minEdge`: ground laid on a slope follows it, and a street on
 * level ground stays a few large triangles.
 */
export function drapeTriangles(source: FlatTriangles, height: (x: number, z: number) => number, tolerance = .01, minEdge = .5): FlatTriangles {
  const out: FlatTriangles = [], stack = [...source], limit = minEdge * minEdge;
  while (stack.length) {
    const cz = stack.pop()!, cx = stack.pop()!, bz = stack.pop()!, bx = stack.pop()!, az = stack.pop()!, ax = stack.pop()!;
    const ab = (bx - ax) ** 2 + (bz - az) ** 2, bc = (cx - bx) ** 2 + (cz - bz) ** 2, ca = (ax - cx) ** 2 + (az - cz) ** 2;
    const ha = height(ax, az), hb = height(bx, bz), hc = height(cx, cz);
    const off = (u: number, v: number, w: number) => Math.abs(height(ax * u + bx * v + cx * w, az * u + bz * v + cz * w) - (ha * u + hb * v + hc * w));
    if (Math.max(ab, bc, ca) <= limit || Math.max(off(.5, .5, 0), off(0, .5, .5), off(.5, 0, .5), off(1 / 3, 1 / 3, 1 / 3)) <= tolerance) { out.push(ax, az, bx, bz, cx, cz); continue; }
    if (ab >= bc && ab >= ca) { const mx = (ax + bx) / 2, mz = (az + bz) / 2; stack.push(ax, az, mx, mz, cx, cz, mx, mz, bx, bz, cx, cz); }
    else if (bc >= ca) { const mx = (bx + cx) / 2, mz = (bz + cz) / 2; stack.push(bx, bz, mx, mz, ax, az, mx, mz, cx, cz, ax, az); }
    else { const mx = (cx + ax) / 2, mz = (cz + az) / 2; stack.push(cx, cz, mx, mz, bx, bz, mx, mz, ax, az, bx, bz); }
  }
  return out;
}

/** Flat triangles of a closed outline, less any holes in it. */
export function outlineTriangles(outline: readonly PlanPoint[], holes: readonly (readonly PlanPoint[])[] = []): FlatTriangles {
  const [points, ...inner] = [outline, ...holes].map(line => line.map(([x, z]) => new THREE.Vector2(x, z))), all = [points, ...inner].flat();
  return THREE.ShapeUtils.triangulateShape(points, inner).flatMap(face => face.flatMap(i => [all[i].x, all[i].y]));
}

/** The triangles of a flat mesh, as x, z, and the height each was laid at. */
export function meshTriangles(geometry: THREE.BufferGeometry) {
  const position = geometry.getAttribute('position'), index = geometry.index, count = (index?.count ?? position.count) / 3;
  const triangles: FlatTriangles = [], heights: number[] = [];
  for (let f = 0; f < count; f++) {
    for (let c = 0; c < 3; c++) { const v = index ? index.getX(f * 3 + c) : f * 3 + c; triangles.push(position.getX(v), position.getZ(v)); }
    heights.push(position.getY(index ? index.getX(f * 3) : f * 3));
  }
  return { triangles, heights };
}

/** What a corner of the ground carries besides its place: texture coordinates and a colour. */
export interface SurfaceOptions {
  /** Height added at a point, for ground that is not flat. */
  lift?: (x: number, z: number) => number;
  /** Texture coordinates at a point. */
  uv?: (x: number, z: number, y: number) => readonly [number, number];
  /** Colour of a triangle (by its index), or at a point. */
  color?: (triangle: number, x: number, z: number) => readonly [number, number, number];
}

function build(positions: number[], normals: number[], uvs: number[], colors: number[]) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  if (uvs.length) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (colors.length) geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

/** A mesh of triangles facing up at height `y` (or each triangle's own height), lifted where the ground slopes. */
export function flatGeometry(...of: Parameters<typeof flatGeometrySteps>) { return takeAllSteps(flatGeometrySteps(...of)); }
/** `flatGeometry`, able to stop between triangles. */
export function* flatGeometrySteps(triangles: FlatTriangles, y: number | ((triangle: number) => number), options: SurfaceOptions = {}): Steps<THREE.BufferGeometry> {
  const positions: number[] = [], normals: number[] = [], uvs: number[] = [], colors: number[] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), normal = new THREE.Vector3();
  for (let t = 0; t < triangles.length / 6; t++) {
    if (t % STRIDE === STRIDE - 1) yield 'ground laid';
    const o = t * 6, h = typeof y === 'number' ? y : y(t);
    let [ax, az, bx, bz, cx, cz] = triangles.slice(o, o + 6);
    // Seen from above, the corners must run anticlockwise for the face to look up.
    if ((bx - ax) * (cz - az) - (cx - ax) * (bz - az) > 0) [bx, bz, cx, cz] = [cx, cz, bx, bz];
    const lift = options.lift;
    a.set(ax, h + (lift?.(ax, az) ?? 0), az); b.set(bx, h + (lift?.(bx, bz) ?? 0), bz); c.set(cx, h + (lift?.(cx, cz) ?? 0), cz);
    normal.subVectors(c, b).cross(a.clone().sub(b)).normalize();
    for (const p of [a, b, c]) {
      positions.push(p.x, p.y, p.z); normals.push(normal.x, normal.y, normal.z);
      if (options.uv) uvs.push(...options.uv(p.x, p.z, p.y));
      if (options.color) colors.push(...options.color(t, p.x, p.z));
    }
  }
  return build(positions, normals, uvs, colors);
}

/**
 * Upright faces along `cuts` (as `cutBands` gives them) from `top` down to `bottom`, facing off the band. Where the
 * top comes down to the bottom (a dropped kerb) the face goes with it.
 */
export function kerbFaceGeometry(...of: Parameters<typeof kerbFaceSteps>) { return takeAllSteps(kerbFaceSteps(...of)); }
/** `kerbFaceGeometry`, able to stop between faces. */
export function* kerbFaceSteps(cuts: number[], top: number | ((x: number, z: number) => number), bottom: number | ((x: number, z: number) => number), options: Omit<SurfaceOptions, 'lift'> = {}): Steps<THREE.BufferGeometry> {
  const positions: number[] = [], normals: number[] = [], uvs: number[] = [], colors: number[] = [];
  const low = (x: number, z: number) => typeof bottom === 'number' ? bottom : bottom(x, z);
  const height = (x: number, z: number) => Math.max(low(x, z), typeof top === 'number' ? top : top(x, z));
  for (let o = 0; o < cuts.length; o += 4) {
    if (o / 4 % STRIDE === STRIDE - 1) yield 'kerb faces';
    const [ax, az, bx, bz] = cuts.slice(o, o + 4), length = Math.hypot(bx - ax, bz - az), ha = height(ax, az), hb = height(bx, bz), la = low(ax, az), lb = low(bx, bz);
    if (ha - la < 1e-3 && hb - lb < 1e-3) continue;
    // The band is on the left walking a to b, so the face looks right: (dz, -dx). Corners run anticlockwise seen
    // from the side it faces.
    const nx = (bz - az) / length, nz = -(bx - ax) / length;
    const corners = [[ax, ha, az], [bx, hb, bz], [bx, lb, bz], [ax, ha, az], [bx, lb, bz], [ax, la, az]];
    for (const [x, y, z] of corners) {
      positions.push(x, y, z); normals.push(nx, 0, nz);
      if (options.uv) uvs.push(...options.uv(x, z, y));
      if (options.color) colors.push(...options.color(o / 4, x, z));
    }
  }
  return build(positions, normals, uvs, colors);
}

/**
 * `cuts` joined end to end into runs and straightened wherever a run strays less than `tolerance` from a straight
 * line, so a long straight kerb is one face and not one a triangle. Direction is kept. A point `keep` holds to stays.
 */
export function joinCuts(cuts: number[], tolerance = .01, keep?: (x: number, z: number) => boolean) {
  const key = (x: number, z: number) => `${Math.round(x * 1e4)},${Math.round(z * 1e4)}`;
  const count = cuts.length / 4, from = new Map<string, number>(), to = new Map<string, number>(), used = new Uint8Array(count);
  for (let i = 0; i < count; i++) { from.set(key(cuts[i * 4], cuts[i * 4 + 1]), i); to.set(key(cuts[i * 4 + 2], cuts[i * 4 + 3]), i); }
  const out: number[] = [];
  for (let first = 0; first < count; first++) {
    if (used[first]) continue;
    // Walk back to where this run starts (or once round a closed loop), then forward along it.
    let start = first;
    for (let guard = 0; guard < count; guard++) {
      const before = to.get(key(cuts[start * 4], cuts[start * 4 + 1]));
      if (before === undefined || used[before] || before === first) break;
      start = before;
    }
    const run: number[] = [cuts[start * 4], cuts[start * 4 + 1]];
    for (let at: number | undefined = start; at !== undefined && !used[at];) {
      used[at] = 1; run.push(cuts[at * 4 + 2], cuts[at * 4 + 3]);
      at = from.get(key(cuts[at * 4 + 2], cuts[at * 4 + 3]));
    }
    const kept = straighten(run, tolerance, keep);
    for (let i = 0; i + 3 < kept.length; i += 2) out.push(kept[i], kept[i + 1], kept[i + 2], kept[i + 3]);
  }
  return out;
}

/** Ramer–Douglas–Peucker on a run of x, z points, holding any point `keep` asks for. */
function straighten(run: number[], tolerance: number, keep?: (x: number, z: number) => boolean): number[] {
  const n = run.length / 2, kept = new Uint8Array(n); kept[0] = kept[n - 1] = 1;
  if (keep) for (let i = 1; i < n - 1; i++) if (keep(run[i * 2], run[i * 2 + 1])) kept[i] = 1;
  const spans: [number, number][] = [];
  for (let a = 0, b = 1; b < n; b++) if (kept[b]) { spans.push([a, b]); a = b; }
  while (spans.length) {
    const [a, b] = spans.pop()!, ax = run[a * 2], az = run[a * 2 + 1], dx = run[b * 2] - ax, dz = run[b * 2 + 1] - az, length = Math.hypot(dx, dz);
    let worst = -1, far = tolerance;
    for (let i = a + 1; i < b; i++) {
      const px = run[i * 2] - ax, pz = run[i * 2 + 1] - az;
      const d = length > 1e-9 ? Math.abs(px * dz - pz * dx) / length : Math.hypot(px, pz);
      if (d > far) { far = d; worst = i; }
    }
    if (worst >= 0) { kept[worst] = 1; spans.push([a, worst], [worst, b]); }
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) if (kept[i]) out.push(run[i * 2], run[i * 2 + 1]);
  return out;
}
