/**
 * Sewing onto a model figure's own cloth: badges and markings laid over the sleeve or the vest where it really is,
 * and moving with it, in place of flat boxes stood off the body at a distance measured once for the whole part.
 *
 * Everything here is in the figure's frame at rest (feet at the origin, facing -z, left at -x), which is the frame
 * the model's own geometry is in, so a sewn piece takes the model's skeleton and the weights of the cloth under it.
 */
import * as THREE from 'three';
import { FIGURE_JOINTS, FIGURE_REST, type FigureTemplate } from './character-models';

/** Where a badge goes: `at` is its height above the feet, and how far across the chest or back its middle is. */
export type SewingSpot =
  /** `pad` is a squashed ball worn over the top of the arm, its middle `y` from the shoulder: the badge lies on whichever is outermost. */
  | { on: 'sleeve'; side: -1 | 1; y: number; pad?: { r: number; y: number; squash: number } }
  | { on: 'front' | 'back'; x: number; y: number }
  /** Round a leg, its middle at the front or `turn` radians round from there. */
  | { on: 'leg'; side: -1 | 1; y: number; turn?: number }
  /** Flat on something worn over the cloth (a plate, a pack) that rides the chest: its face's middle, and its tilt. */
  | { on: 'plate'; facing: 'front' | 'back'; x: number; y: number; z: number; tilt: number };

const JOINTS = FIGURE_JOINTS.length, CHEST = FIGURE_JOINTS.indexOf('chest');
const GRID = 9;
/** A sleeve's badge bends round the arm; this is the arm's radius the badge's width is laid along. */
export const SLEEVE_RADIUS = .055;
/** The same for a leg at the knee, and how far out its cloth is taken to be where a model has none. */
export const LEG_RADIUS = .065;

interface Cloth { points: Float32Array; weights: Float32Array; count: number; rows?: { low: number; triangles: number[][] } }
/** Metres of height a row of triangles covers, for rays that run level. */
const ROW = .01;
/** The triangles a level ray at this height can meet, in their own order. A badge is 81 such rays, and a trunk is thousands of triangles. */
function rowAt(from: Cloth, y: number): readonly number[] {
  if (!from.rows) {
    const p = from.points, triangles: number[][] = []; let low = Infinity;
    for (let i = 1; i < p.length; i += 3) if (p[i] < low) low = p[i];
    for (let i = 0; i < from.count; i++) {
      const u = p[i * 9 + 1], v = p[i * 9 + 4], w = p[i * 9 + 7], last = Math.floor((Math.max(u, v, w) - low) / ROW);
      for (let row = Math.floor((Math.min(u, v, w) - low) / ROW); row <= last; row++) (triangles[row] ??= []).push(i);
    }
    from.rows = { low, triangles };
  }
  return from.rows.triangles[Math.floor((y - from.rows.low) / ROW)] ?? [];
}
const cloths = new WeakMap<FigureTemplate, Map<string, Cloth>>();
/** The triangles of the suit and vest that belong to one arm or leg, or to the trunk (`worn` is that with the whole of a headscarf over it). */
function cloth(figure: FigureTemplate, part: 'upperArmL' | 'upperArmR' | 'legL' | 'legR' | 'trunk' | 'worn'): Cloth {
  let parts = cloths.get(figure); if (!parts) cloths.set(figure, parts = new Map());
  const known = parts.get(part); if (known) return known;
  const limb = (part === 'legL' ? ['thighL', 'shinL'] : part === 'legR' ? ['thighR', 'shinR'] : [part]).map(name => FIGURE_JOINTS.indexOf(name as typeof FIGURE_JOINTS[number])).filter(index => index >= 0);
  const arms = FIGURE_JOINTS.map((name, index) => /Arm|forearm|hand/.test(name) ? index : -1).filter(index => index >= 0);
  const counted = new Uint8Array(JOINTS); (limb.length ? limb : arms).forEach(joint => { counted[joint] = 1; });
  const pieces: { position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute; blend: Float32Array; corners: number[] }[] = []; let count = 0;
  for (const { kind, geometry } of figure.parts) {
    // The trunk's skin shows at the collar, and a headscarf falls over it: what is laid over the chest lies over those too.
    if (kind !== 'suit' && kind !== 'vest' && !((kind === 'skin' || kind === 'hat') && !limb.length)) continue;
    const position = geometry.getAttribute('position'), index = geometry.index, si = geometry.getAttribute('skinIndex'), sw = geometry.getAttribute('skinWeight');
    const total = index ? index.count : position.count, blend = new Float32Array(position.count * JOINTS), shares = new Float64Array(position.count).fill(NaN), corners: number[] = [];
    /** How much of a corner is held by the joints that count, its weights read the first time it is met. */
    const share = (v: number) => {
      if (shares[v] === shares[v]) return shares[v];
      for (let k = 0; k < 4; k++) blend[v * JOINTS + si.getComponent(v, k)] += sw.getComponent(v, k);
      let sum = 0; for (let j = 0; j < JOINTS; j++) if (counted[j]) sum += blend[v * JOINTS + j];
      return shares[v] = sum;
    };
    for (let i = 0; i + 2 < total; i += 3) {
      const p = index ? index.getX(i) : i, q = index ? index.getX(i + 1) : i + 1, r = index ? index.getX(i + 2) : i + 2;
      // Nothing is worn on a leg but at the knee, and reading the weights of a whole suit takes a while.
      if (limb.length > 1 && Math.abs(position.getY(p) - FIGURE_REST.kneeY) > .12 && Math.abs(position.getY(q) - FIGURE_REST.kneeY) > .12 && Math.abs(position.getY(r) - FIGURE_REST.kneeY) > .12) continue;
      const u = share(p), v = share(q), w = share(r);
      if (limb.length ? Math.min(u, v, w) < .15 : Math.max(u, v, w) > .25) continue;
      // A headscarf's fall turns with the head: only its part on the chest is cloth to sew on or lay a sling over.
      if (kind === 'hat' && part !== 'worn' && Math.min(blend[p * JOINTS + CHEST], blend[q * JOINTS + CHEST], blend[r * JOINTS + CHEST]) < .8) continue;
      corners.push(p, q, r);
    }
    pieces.push({ position, blend, corners }); count += corners.length / 3;
  }
  const made: Cloth = { points: new Float32Array(count * 9), weights: new Float32Array(count * 3 * JOINTS), count }; let at = 0;
  for (const { position, blend, corners } of pieces) for (const v of corners) {
    made.points[at * 3] = position.getX(v); made.points[at * 3 + 1] = position.getY(v); made.points[at * 3 + 2] = position.getZ(v);
    made.weights.set(blend.subarray(v * JOINTS, (v + 1) * JOINTS), at * JOINTS); at++;
  }
  parts.set(part, made); return made;
}

const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), hit = new THREE.Vector3(), bary = new THREE.Vector3(), ray = new THREE.Ray();
/** The outermost cloth a ray meets: how far along it, and its weights. */
function strike(from: Cloth, origin: THREE.Vector3, direction: THREE.Vector3) {
  let best = Infinity, face = -1; ray.set(origin, direction);
  const p = from.points, still = [direction.x === 0, direction.y === 0, direction.z === 0], at = [origin.x, origin.y, origin.z];
  // Most rays run along an axis: a triangle wholly to one side of one cannot be met, and there are thousands.
  const beside = (i: number) => {
    for (let axis = 0; axis < 3; axis++) if (still[axis]) {
      const u = p[i * 9 + axis], v = p[i * 9 + 3 + axis], w = p[i * 9 + 6 + axis], here = at[axis];
      if (u > here && v > here && w > here || u < here && v < here && w < here) return true;
    }
    return false;
  };
  const row = still[1] ? rowAt(from, origin.y) : null, tries = row ? row.length : from.count;
  for (let n = 0; n < tries; n++) {
    const i = row ? row[n] : n; if (beside(i)) continue;
    a.fromArray(p, i * 9); b.fromArray(p, i * 9 + 3); c.fromArray(p, i * 9 + 6);
    if (!ray.intersectTriangle(a, b, c, false, hit)) continue;
    const far = hit.distanceTo(origin); if (far < best) { best = far; face = i; }
  }
  if (face < 0) return undefined;
  a.fromArray(p, face * 9); b.fromArray(p, face * 9 + 3); c.fromArray(p, face * 9 + 6);
  THREE.Triangle.getBarycoord(ray.at(best, hit), a, b, c, bary);
  const weights = new Float32Array(JOINTS), share = bary.toArray();
  for (let k = 0; k < 3; k++) for (let j = 0; j < JOINTS; j++) weights[j] += share[k] * from.weights[(face * 3 + k) * JOINTS + j];
  return { far: best, weights };
}

/** How far forward (-z) the cloth over the trunk stands at a point, in the figure's frame; `fallback` where there is none. */
export function clothFront(figure: FigureTemplate, x: number, y: number, fallback: number) {
  const found = strike(cloth(figure, 'worn'), new THREE.Vector3(x, y, -.5), new THREE.Vector3(0, 0, 1));
  return found ? found.far - .5 : fallback;
}

/** A place on the body a badge is laid out over: across `u`, up `v`, both in metres from its middle, `lift` off the cloth. */
export interface SewingPlace { point(u: number, v: number, lift: number, target: THREE.Vector3): THREE.Vector3; weights(u: number, v: number): Float32Array; mirrored: boolean }

const places = new WeakMap<FigureTemplate, Map<string, SewingPlace>>();
export function sewingPlace(figure: FigureTemplate, spot: SewingSpot, width: number, height: number): SewingPlace {
  let known = places.get(figure); if (!known) places.set(figure, known = new Map());
  const key = `${JSON.stringify(spot)} ${width} ${height}`, made = known.get(key) ?? layOut(figure, spot, width, height);
  known.set(key, made); return made;
}

function layOut(figure: FigureTemplate, spot: SewingSpot, width: number, height: number): SewingPlace {
  if (spot.on === 'plate') {
    const out = spot.facing === 'front' ? -1 : 1, chest = new Float32Array(JOINTS); chest[CHEST] = 1;
    return { mirrored: out < 0, weights: () => chest,
      point: (u, v, lift, target) => target.set(spot.x + u, spot.y + v, spot.z + v * Math.tan(spot.tilt) + out * lift) };
  }
  // Rays come in from outside: along z onto the trunk, or towards the limb's middle all the way round it.
  const sleeve = spot.on === 'sleeve', leg = spot.on === 'leg', turn = spot.on === 'leg' ? spot.turn ?? 0 : 0, out = sleeve ? spot.side : spot.on === 'back' ? 1 : -1;
  const from = cloth(figure, sleeve ? spot.side < 0 ? 'upperArmL' : 'upperArmR' : leg ? spot.side < 0 ? 'legL' : 'legR' : 'trunk');
  const direction = (u: number, target: THREE.Vector3) => sleeve ? target.set(out * Math.cos(u / SLEEVE_RADIUS), 0, Math.sin(u / SLEEVE_RADIUS))
    : leg ? target.set(Math.sin(turn + u / LEG_RADIUS), 0, -Math.cos(turn + u / LEG_RADIUS)) : target.set(0, 0, out);
  const middle = (u: number, v: number, target: THREE.Vector3) => sleeve ? target.set(spot.side * FIGURE_REST.shoulderX, spot.y + v, 0)
    : leg ? target.set(spot.side * FIGURE_REST.hipX, spot.y + v, 0) : target.set(spot.x + u, spot.y + v, 0);
  const flat = sleeve ? figure.fit.sleeve : leg ? LEG_RADIUS : Math.abs(spot.on === 'front' ? figure.fit.chestFront : figure.fit.chestBack), REACH = .5;
  const raw = new Float32Array(GRID * GRID).fill(NaN), cloths: (Float32Array | undefined)[] = [], way = new THREE.Vector3(), origin = new THREE.Vector3(), back = new THREE.Vector3();
  const across = (i: number) => (i / (GRID - 1) - .5) * width, up = (j: number) => (j / (GRID - 1) - .5) * height;
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
    direction(across(i), way); middle(across(i), up(j), origin).addScaledVector(way, REACH);
    const found = strike(from, origin, back.copy(way).negate());
    if (found) { raw[j * GRID + i] = REACH - found.far; cloths[j * GRID + i] = found.weights; }
  }
  // A gap in the cloth (a hem, an opening) takes the nearest depth found; a badge is stiffer than cloth, so it spans
  // the folds from crest to crest and never lies under one.
  const near = (i: number, j: number) => {
    let best = -1, apart = Infinity;
    for (let k = 0; k < raw.length; k++) if (cloths[k]) { const d = (k % GRID - i) ** 2 + (Math.floor(k / GRID) - j) ** 2; if (d < apart) { apart = d; best = k; } }
    return best;
  };
  const rigid = new Float32Array(JOINTS); rigid[sleeve ? FIGURE_JOINTS.indexOf(spot.side < 0 ? 'upperArmL' : 'upperArmR') : leg ? FIGURE_JOINTS.indexOf(spot.side < 0 ? 'shinL' : 'shinR') : CHEST] = 1;
  const depth = new Float32Array(GRID * GRID), held: Float32Array[] = [];
  for (let k = 0; k < depth.length; k++) { const own = cloths[k] ? k : near(k % GRID, Math.floor(k / GRID)); depth[k] = own < 0 ? flat : raw[own]; held[k] = own < 0 ? rigid : cloths[own]!; }
  if (sleeve && spot.pad) for (let k = 0; k < depth.length; k++) {
    const { pad } = spot, rise = (spot.y + up(Math.floor(k / GRID)) - FIGURE_REST.shoulderY - pad.y) / (pad.r * pad.squash);
    depth[k] = Math.max(depth[k], pad.r * Math.sqrt(Math.max(0, 1 - rise * rise)));
  }
  const smooth = depth.map((value, k) => {
    let sum = 0, count = 0; const i = k % GRID, j = Math.floor(k / GRID);
    for (let y = Math.max(0, j - 1); y <= Math.min(GRID - 1, j + 1); y++) for (let x = Math.max(0, i - 1); x <= Math.min(GRID - 1, i + 1); x++) { sum += depth[y * GRID + x]; count++; }
    return Math.max(value, sum / count);
  });
  const cell = (u: number, v: number) => {
    const x = Math.max(0, Math.min(GRID - 1.001, (u / width + .5) * (GRID - 1))), y = Math.max(0, Math.min(GRID - 1.001, (v / height + .5) * (GRID - 1)));
    const i = Math.floor(x), j = Math.floor(y), s = x - i, t = y - j, k = j * GRID + i;
    return [[k, (1 - s) * (1 - t)], [k + 1, s * (1 - t)], [k + GRID, (1 - s) * t], [k + GRID + 1, s * t]] as const;
  };
  return {
    // Seen from outside, `u` runs to +x on the front, the back and a leg, and to +z round either sleeve.
    mirrored: sleeve ? spot.side > 0 : out < 0,
    point(u, v, lift, target) {
      direction(u, way); let deep = lift; for (const [k, share] of cell(u, v)) deep += smooth[k] * share;
      return middle(u, v, target).addScaledVector(way, deep);
    },
    weights(u, v) { const sum = new Float32Array(JOINTS); for (const [k, share] of cell(u, v)) for (let j = 0; j < JOINTS; j++) sum[j] += held[k][j] * share; return sum; },
  };
}

/** One flat shape of a badge (a field, a stripe, a pip) turned by `angle` in the badge's plane and laid over the cloth. */
export function sewnPiece(place: SewingPlace, u: number, v: number, width: number, height: number, angle: number, lift: number, color: string) {
  const steps = (length: number) => Math.max(1, Math.ceil(length / .014));
  const geometry = new THREE.BoxGeometry(width, height, 1, steps(width), steps(height), 1); geometry.deleteAttribute('uv');
  const cos = Math.cos(angle), sin = Math.sin(angle);
  // Its edges are tucked just into the cloth, so no light shows under it.
  return layDown(place, geometry, (x, y, z) => [u + x * cos - y * sin, v + x * sin + y * cos, z > 0 ? lift : -.003], color);
}

/** A stiff pad with a rounded outline, `thick` at its middle and coming down to the cloth all round its edge. */
export function sewnPad(place: SewingPlace, width: number, height: number, thick: number, color: string) {
  const geometry = new THREE.PlaneGeometry(2, 2, 10, 12); geometry.deleteAttribute('uv');
  return layDown(place, geometry, (x, y) => {
    // The square's corners are drawn in to round the outline; most of the face is flat and the edge falls away quickly.
    const edge = Math.max(Math.abs(x), Math.abs(y)), round = 1 - .22 * (x * y) ** 2;
    return [x * round * width / 2, y * round * height / 2, edge >= .999 ? -.003 : thick * (1 - edge ** 5 * .55)];
  }, color);
}

/** Lays a flat shape over the cloth: `where` gives a corner's place across, up and off it. Each corner takes the cloth's own weights. */
function layDown(place: SewingPlace, geometry: THREE.BufferGeometry, where: (x: number, y: number, z: number) => [number, number, number], color: string) {
  const position = geometry.getAttribute('position'), count = position.count, at = new THREE.Vector3(), tint = new THREE.Color(color);
  const bones = new Uint16Array(count * 4), weights = new Float32Array(count * 4), colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const [pu, pv, off] = where(position.getX(i), position.getY(i), position.getZ(i));
    place.point(pu, pv, off, at); position.setXYZ(i, at.x, at.y, at.z);
    const all = [...place.weights(pu, pv)].map((w, j) => [j, w]).sort((p, q) => q[1] - p[1]).slice(0, 4), total = all.reduce((sum, [, w]) => sum + w, 0) || 1;
    all.forEach(([j, w], k) => { bones[i * 4 + k] = j; weights[i * 4 + k] = w / total; });
    colors.set([tint.r, tint.g, tint.b], i * 3);
  }
  const index = geometry.index!;
  if (place.mirrored) for (let i = 0; i < index.count; i += 3) { const keep = index.getX(i + 1); index.setX(i + 1, index.getX(i + 2)); index.setX(i + 2, keep); }
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(bones, 4)); geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3)); geometry.computeVertexNormals();
  return geometry;
}

/**
 * A sling for a weapon hung at the right hip: from the stock up across the chest, over the left shoulder, down across
 * the back and round to the fore-end. `stock` and `fore` are its two ends in the figure's frame at rest. It lies on
 * the vest, so it runs in under any plate worn over that.
 */
export function slingStrap(figure: FigureTemplate, stock: THREE.Vector3, fore: THREE.Vector3, width = .034) {
  // A squad is a few figures many times over, and each is met again in the next district. The caller's copy is its own.
  let known = straps.get(figure); if (!known) straps.set(figure, known = new Map());
  const key = [...stock.toArray(), ...fore.toArray(), width].join(' ');
  let made = known.get(key); if (!made) known.set(key, made = layStrap(figure, stock, fore, width));
  return made.clone();
}
const straps = new WeakMap<FigureTemplate, Map<string, THREE.BufferGeometry>>();
function layStrap(figure: FigureTemplate, stock: THREE.Vector3, fore: THREE.Vector3, width: number) {
  const trunk = cloth(figure, 'trunk'), way = new THREE.Vector3(), origin = new THREE.Vector3(), y = FIGURE_REST.chestY;
  const points: THREE.Vector3[] = [], outs: THREE.Vector3[] = [];
  const add = (point: THREE.Vector3, out: THREE.Vector3) => { points.push(point); outs.push(out.normalize()); };
  const lay = (x: number, height: number, out: 1 | -1) => {
    way.set(0, 0, -out); origin.set(x, height, out * .5);
    const vest = Math.abs(out < 0 ? figure.fit.chestFront : figure.fit.chestBack), found = strike(trunk, origin, way);
    add(new THREE.Vector3(x, height, out * ((found ? .5 - found.far : vest) + .006)), new THREE.Vector3(x * 1.2, 0, out));
  };
  add(stock.clone(), new THREE.Vector3(.6, 0, -1));
  for (const [x, h] of [[.115, .07], [.04, .045], [-.04, .065], [-.1, .13], [-.113, .2]] as const) lay(x, y + h, -1);
  // Over the top of the shoulder, beside the neck.
  const top = (x: number, z: number) => {
    const found = strike(trunk, origin.set(x, y + .6, z), way.set(0, -1, 0));
    add(new THREE.Vector3(x, (found ? y + .6 - found.far : y + .27) + .006, z), new THREE.Vector3(0, 1, z * 8));
  };
  for (const [x, z] of [[-.088, -.06], [-.1, -.03], [-.104, 0], [-.1, .03]] as const) top(x, z);
  for (const [x, h] of [[-.07, .2], [0, .12], [.07, .03], [.12, -.06]] as const) lay(x, y + h, 1);
  add(new THREE.Vector3(.175, y - .15, .03), new THREE.Vector3(1, 0, .2));
  add(fore.clone(), new THREE.Vector3(1, 0, -.3));
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal'), facing = new THREE.CatmullRomCurve3(outs), steps = 72;
  const places: number[] = [], index: number[] = [], at = new THREE.Vector3(), along = new THREE.Vector3(), out = new THREE.Vector3(), side = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; curve.getPoint(t, at); curve.getTangent(t, along); facing.getPoint(t, out);
    side.crossVectors(along, out).normalize(); out.crossVectors(side, along).normalize();
    // Four corners of the webbing's section, thin enough to lie flat.
    for (const [s, o] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) places.push(at.x + side.x * s * width / 2 + out.x * o * .004, at.y + side.y * s * width / 2 + out.y * o * .004, at.z + side.z * s * width / 2 + out.z * o * .004);
    if (i < steps) for (let k = 0; k < 4; k++) { const p = i * 4 + k, q = i * 4 + (k + 1) % 4; index.push(p, q, p + 4, q, q + 4, p + 4); }
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(places, 3)); geometry.setIndex(index);
  const flat = geometry.toNonIndexed(); geometry.dispose(); flat.computeVertexNormals();
  return flat;
}
