/**
 * A district's streets at street level, as Singapore's are (Raffles Place's Robinson Road and Cecil Street
 * photographs, 2024 and 2026, and the owner's review of the mockup on 2026-12-20): carriageways a kerb below the
 * pavements, kerbs painted in black and white blocks on some streets and grey on others, a verge of clipped shrubs or
 * grass with trees behind the kerb on some, granite pavers or plain concrete footways, double yellow lines, gully
 * gratings at the kerb, and zebra crossings with dropped kerbs, tactile tiles and yellow zigzags.
 *
 * Which street does what is the district's data (`KerbedStreets`, kerbed-streets.ts). Built as a handful of merged
 * meshes; the pavement-level ones are marked as ground paving so the ground cover leaves their levels alone. The
 * district's own ground (lawns, squares, the base it is laid on) must stop at the kerb: hand it to `offRoad`.
 */
import { takeAllSteps, type Steps } from './district-standby';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PlanPoint } from './level-plan';
import { createRoadField } from './road-field';
import { cutBands, cutBandSteps, drapeTriangles, flatGeometry, flatGeometrySteps, joinCuts, kerbFaceSteps, meshTriangles, outlineTriangles, type FlatTriangles } from './kerbed-ground';
import { centreDashes, CROSSING, crossingFrame, halfWidth, onLine, stations, type KerbedStreets, type StreetCrossing } from './kerbed-streets';
import { accelerateMeshRaycast } from './mesh-raycast';
import { boundedRaycast } from './ray-bounds-tree';
import { unpackPieceSteps, type Ground, type GroundAttributes, type GroundPlaces, type PackedPiece } from './map-pack';

/** Kerb stones, and the verge and footway when a street does not say. */
export const KERB_STONE = .3;
const VERGE = 1.5, FOOTWAY = 3;
/** Double yellow lines: two 0.1 m lines, the nearer 0.45 m out from the kerb. */
const YELLOW = [[.45, .55], [.65, .75]] as const;
const CUT = 2, GRATING_STEP = 12, TREE_STEP = 12;
/** The district's own ground is cut on larger pieces: the cut is still tested against the true kerb line and halved
 * where it strays (`cutBands`), so only bends and corners need small ones, and a lawn is not a hundred thousand
 * triangles. */
const GROUND_CUT = 6;

const linear = (hex: string) => new THREE.Color(hex).toArray() as [number, number, number];
const COLORS = {
  kerb: linear('#a9a8a2'), concrete: linear('#b6b5af'), soil: linear('#5d4c3b'), white: linear('#e9e7d8'), yellow: linear('#e2b52e'), tactile: linear('#dcae2a'),
  iron: linear('#24282a'), hedge: [linear('#3e6a33'), linear('#4a7a3b'), linear('#365f2e'), linear('#52813f')],
};
const hash = (x: number, z: number) => { const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return n - Math.floor(n); };

/** Triangles of the two strips running beside a street, from `inner` to `outer` metres out from its kerb on each side: a quad for
 * each step of the line, so they are already short where they are cut. */
function besideLine(line: readonly PlanPoint[], half: (p: PlanPoint) => number, inner: number, outer: number): FlatTriangles {
  const normal = line.map((_, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    return [-dz / l, dx / l] as const;
  });
  const out: FlatTriangles = [];
  for (const side of [1, -1]) for (let i = 1; i < line.length; i++) {
    const at = (j: number, off: number) => { const w = half(line[j]) + off; return [line[j][0] + normal[j][0] * side * w, line[j][1] + normal[j][1] * side * w]; };
    const a = at(i - 1, inner), b = at(i, inner), c = at(i, outer), d = at(i - 1, outer);
    out.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  return out;
}

/** A point `along` metres down a crossing's street from it, following the street's line, and `across` out from it. */
function onStreet(line: readonly PlanPoint[], c: StreetCrossing, along: number, across: number) {
  // Where the crossing sits on the line, then walk from there.
  let walked = 0; const at = onLine(line, c.x, c.z).at;
  for (let i = 1; i < line.length; i++) walked += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  // The crossing's own direction is the line's where it sits, so along runs with the line.
  const target = Math.max(0, Math.min(walked, at + along)); walked = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], l = Math.hypot(bx - ax, bz - az);
    if (walked + l >= target || i === line.length - 1) {
      const t = Math.min(1, (target - walked) / l), tx = (bx - ax) / l, tz = (bz - az) / l;
      return [ax + (bx - ax) * t - tz * across, az + (bz - az) * t + tx * across] as const;
    }
    walked += l;
  }
  return [c.x, c.z] as const;
}

/** A flat rectangle in a frame: centre, direction along it, half lengths along and across. Two triangles. */
export function quad(out: number[], x: number, z: number, tx: number, tz: number, halfAlong: number, halfAcross: number) {
  const nx = -tz, nz = tx, p = (u: number, v: number) => [x + tx * u + nx * v, z + tz * u + nz * v];
  out.push(...p(-halfAlong, -halfAcross), ...p(halfAlong, -halfAcross), ...p(halfAlong, halfAcross), ...p(-halfAlong, -halfAcross), ...p(halfAlong, halfAcross), ...p(-halfAlong, halfAcross));
}

/** Granite pavers on a canvas, when there is a document to draw on; headless copies of the district go without. */
function paverTexture() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas'), size = 2.4, px = 512, s = px / size; canvas.width = canvas.height = px;
  const g = canvas.getContext('2d'); if (!g) return null;
  g.fillStyle = '#6a6a67'; g.fillRect(0, 0, px, px);
  // 600 by 300 granite in a stretcher bond, a few greys and the odd darker stone, 6 mm joints.
  const tones = ['#a9aaa6', '#a0a19d', '#b3b3ae', '#a5a6a2', '#91928f'];
  for (let row = 0; row * .3 < size; row++) for (let col = -1; col * .6 < size; col++) {
    g.fillStyle = tones[Math.floor(hash(row * 7.3, col * 3.1) * tones.length)];
    g.fillRect(((col + (row % 2) * .5) * .6) * s + 1.5, row * .3 * s + 1.5, .6 * s - 3, .3 * s - 3);
  }
  const texture = new THREE.CanvasTexture(canvas); texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  return texture;
}
/** Black and white kerb paint, a metre a block along the kerb (the texture's two texels). */
function kerbPaint() {
  const texture = new THREE.DataTexture(new Uint8Array([40, 42, 43, 255, 231, 230, 223, 255]), 2, 1);
  texture.magFilter = texture.minFilter = THREE.NearestFilter; texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.colorSpace = THREE.SRGBColorSpace; texture.needsUpdate = true;
  return texture;
}

/**
 * The geometry built the first time, kept for the next, by district: the streets are fixed, and cutting them is most
 * of the cost of building the district. Each build gets its own copies of the arrays.
 */
const saved = new Map<string, GroundAttributes | PackedPiece>();
const placedBy = new Map<string, GroundPlaces>();
/** Puts in place what the build cut (baked-map.ts), for the next district built to lay. What has been cut here already stays. */
export function keepPackedGround(pieces: readonly PackedPiece[], places: readonly (readonly [string, GroundPlaces])[]) {
  for (const piece of pieces) if (!saved.has(piece.id)) saved.set(piece.id, piece);
  for (const [key, at] of places) if (!placedBy.has(key)) placedBy.set(key, at);
}
/** Everything cut since the last call, and forgets it: what the build stores for the district it has just built. */
export function takeCutGround(): Ground {
  const pieces: Ground['pieces'] = new Map(); for (const [id, kept] of saved) if (Array.isArray(kept)) pieces.set(id, kept);
  const places = new Map(placedBy); saved.clear(); placedBy.clear(); return { pieces, places };
}

export interface StreetGroundKit {
  scene: THREE.Scene;
  geo: <T extends THREE.BufferGeometry>(geometry: T) => T;
  material: (material: THREE.Material) => void;
  texture: (texture: THREE.Texture) => void;
}
/** A tree in a verge: `species` is 0, 1 or 2, for the district to pick from its own three. */
export interface StreetTree { x: number; z: number; species: number }

export interface StreetGroundOptions {
  /** Names the district's kept geometry. */
  key: string;
  /** The land the streets are cut out of: every street lies within it. */
  land: readonly PlanPoint[];
  tarmac: THREE.Material;
  /** Holes in the ground off the streets, as an underground station's stairs are: nothing is laid over them. */
  openings?: readonly (readonly PlanPoint[])[];
  /** The pavement's level; the carriageway lies the streets' drop below it. */
  pave?: number;
  /** The ground's own height off the streets, for a district that is not flat; the streets are laid on it. */
  base?: (x: number, z: number) => number;
  /**
   * A district paved wall to wall: plain concrete over all the land off the carriageway, but not under these greens
   * (concrete there would be paving under the lawn, and the ground cover grows no grass where paving lies). With
   * `wall`, its edge goes down that far, as a quay wall. Without it only the footways are laid, and the district's
   * own ground shows past them.
   */
  pavement?: { greens?: readonly (readonly PlanPoint[])[]; wall?: number };
  /** Water, where no verge is planted. */
  water?: (x: number, z: number) => boolean;
  /** Where hedges may stand. */
  within?: (x: number, z: number) => boolean;
  /** The district's own markings on the carriageway (lane lines, arrows), as flat triangles (`quad` makes them). */
  markings?: readonly { triangles: readonly number[]; color: 'white' | 'yellow' }[];
}

/**
 * Lays the streets' ground into the scene. Walks and other paving laid on the pavement are handed over with
 * `addPaving` and become part of the pavers; the district's own flat ground goes through `offRoad`; `finish` builds
 * the pavers and hands back what the scene places itself (verge trees and crossing bollards, which have colliders)
 * and an undo for the raycast broadphases.
 */
export function buildStreetGround(...of: Parameters<typeof streetGroundSteps>) { return takeAllSteps(streetGroundSteps(...of)); }
/** `buildStreetGround`, able to stop between its pieces: cut for the first time, a district's ground takes most of a second. */
export function* streetGroundSteps(kit: StreetGroundKit, streets: KerbedStreets, options: StreetGroundOptions) {
  const field = streets.field(), dense: THREE.Mesh[] = [], list = streets.streets, crossings = streets.crossings, key = options.key;
  // The ground cover lays a low slab that stands on the carriageway (a cover, a painted box) on the road, not on the
  // pavement's level.
  kit.scene.userData.carriageway = field.inside;
  // What stands along the streets is worked out from the same data once the district is built (street-fixtures.ts).
  kit.scene.userData.kerbedStreets = streets;
  const PAVE = options.pave ?? .006, ROAD = PAVE - streets.drop, base = options.base;
  const material = <T extends THREE.Material>(m: T) => { kit.material(m); return m; };
  const texture = <T extends THREE.Texture>(t: T) => { kit.texture(t); return t; };
  const laid = (attributes: GroundAttributes) => { const geometry = new THREE.BufferGeometry(); for (const [k, array, size] of attributes) geometry.setAttribute(k, new THREE.BufferAttribute(array, size)); return geometry; };
  const remembered = (name: string, make: () => THREE.BufferGeometry) => {
    const id = `${key}:${name}`, kept = saved.get(id);
    if (kept) return laid(Array.isArray(kept) ? kept.map(([k, array, size]) => [k, array.slice(), size]) : takeAllSteps(unpackPieceSteps(kept)));
    const geometry = make();
    saved.set(id, Object.entries(geometry.attributes).map(([k, a]) => [k, (a.array as Float32Array).slice(), a.itemSize]));
    return geometry;
  };
  function* rememberedSteps(name: string, make: () => Steps<THREE.BufferGeometry>): Steps<THREE.BufferGeometry> {
    const kept = saved.get(`${key}:${name}`);
    if (kept) return Array.isArray(kept) ? remembered(name, () => new THREE.BufferGeometry()) : laid(yield* unpackPieceSteps(kept));
    const made = yield* make(); return remembered(name, () => made);
  }
  const add = (geometry: THREE.BufferGeometry, m: THREE.Material, paving = true, parent: THREE.Object3D = kit.scene, hit = true) => {
    const mesh = new THREE.Mesh(kit.geo(geometry), m); mesh.receiveShadow = true; if (paving) mesh.userData.groundPaving = true;
    if (hit) dense.push(mesh); else mesh.raycast = boundedRaycast(() => {});
    parent.add(mesh); return mesh;
  };
  const offset = (m: THREE.MeshStandardMaterial, order: number) => { m.polygonOffset = true; m.polygonOffsetFactor = -order; m.polygonOffsetUnits = -order * 4; return m; };
  // Ground that is not flat (a dropped kerb) is cut finer and laid on its slope.
  const boxes = crossings.map(c => {
    const r = Math.hypot(CROSSING.half + CROSSING.flare, c.half + CROSSING.reach) + 1;
    return [c.x - r, c.z - r, c.x + r, c.z + r] as const;
  });
  const fine = (minX: number, minZ: number, maxX: number, maxZ: number) => boxes.some(([x0, z0, x1, z1]) => maxX > x0 && minX < x1 && maxZ > z0 && minZ < z1);
  /** Height off the pavement's level at a point: the dropped kerbs, and the ground's own slope. */
  const lift = base ? (x: number, z: number) => base(x, z) + streets.kerbDrop(x, z) : streets.kerbDrop;
  const ground = base ?? (() => 0);
  /** Ground laid on a slope is halved where the slope bends under it, so it follows it.  */
  const drape = (triangles: FlatTriangles) => base ? drapeTriangles(triangles, base) : triangles;
  const world = (x: number, z: number) => [x / 2.4, z / 2.4] as const;
  /** The street whose kerb is nearest a point; -1 where none is near. */
  const street = (x: number, z: number) => field.nearest(x, z);
  const footwayOf = (s: number) => list[s].footwayWidth ?? FOOTWAY, vergeOf = (s: number) => list[s].verge === 'none' ? 0 : list[s].vergeWidth ?? VERGE;
  /** How far along its street's line a point lies, for the kerb paint's blocks. */
  const lines = list.map(s => {
    const line = s.line, walked = [0];
    for (let i = 1; i < line.length; i++) walked.push(walked[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    return { line, walked };
  });
  const along = (road: number, x: number, z: number) => {
    const { line, walked } = lines[road]; let best = Infinity, at = 0;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < best) { best = d; at = walked[i - 1] + t * Math.sqrt(l); }
    }
    return at;
  };

  yield 'street field';
  // Tarmac kerb to kerb, a kerb down, with its own bed under it.
  add(remembered('tarmac', () => {
    const parts = list.flatMap((_, i) => { const t = drape(outlineTriangles(streets.carriageway(i))); return [flatGeometry(t, ROAD, { lift: base }), flatGeometry(t, ROAD - .04, { lift: base })]; });
    const merged = mergeGeometries(parts, false)!; parts.forEach(part => part.dispose()); return merged;
  }), options.tarmac);

  // The land, cut into bands along the kerb line: carriageway, the kerb stones, and the rest. Worked out only when
  // the geometry has not been kept from an earlier build.
  let cutLand: { road: FlatTriangles; stones: FlatTriangles; rest: FlatTriangles; kerbLine: number[] } | undefined;
  const land = () => cutLand ?? takeAllSteps(landSteps());
  function* landSteps() {
    const cut = yield* cutBandSteps(outlineTriangles(options.land), field, [0, KERB_STONE], { maxEdge: CUT, fine });
    // The kerb line, joined into straight runs, the carriageway on the right walking each; kept fine at crossings,
    // and everywhere on a slope, so the kerb's face follows the ground.
    const keep = base ? () => true : (x: number, z: number) => !!streets.crossingAt(x, z, .5);
    return cutLand = { road: cut.bands[0].triangles, stones: cut.bands[1].triangles, rest: cut.bands[2].triangles, kerbLine: joinCuts(cut.cuts[0], .01, keep) };
  }
  yield 'tarmac';
  if (!saved.has(`${key}:kerbs`)) yield* landSteps();
  yield 'street land';
  const approach = (x: number, z: number) => crossings.some(c => { const f = crossingFrame(c, x, z); return Math.abs(f.along) < CROSSING.half + 13 && Math.abs(f.across) < c.half + 1; });

  // A district paved wall to wall: plain concrete. Its depth bias is nil; it marks it as laid ground, which the surface
  // ownership pass leaves to the ground cover, as it does the paving laid on it.
  if (options.pavement) {
    const { greens = [], wall } = options.pavement;
    add(yield* rememberedSteps('concrete', function* () {
      const parts: THREE.BufferGeometry[] = [];
      if (wall) {
        const shape = new THREE.Shape(); options.land.forEach(([x, z], i) => i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)); shape.closePath();
        const extruded = new THREE.ExtrudeGeometry(shape, { depth: -PAVE + wall, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -wall, 0);
        const sides = extruded.groups.find(g => g.materialIndex === 1)!, edge = new THREE.BufferGeometry();
        for (const name of ['position', 'normal'] as const) edge.setAttribute(name, new THREE.BufferAttribute((extruded.getAttribute(name).array as Float32Array).slice(sides.start * 3, (sides.start + sides.count) * 3), 3));
        extruded.dispose(); parts.push(edge);
      }
      const open = greens.length ? (yield* cutBandSteps(land().rest, createRoadField(greens), [0], { maxEdge: CUT, fine })).bands[1].triangles : land().rest;
      parts.unshift(yield* flatGeometrySteps(drape(open), PAVE, { lift }));
      const merged = parts.length > 1 ? mergeGeometries(parts, false)! : parts[0];
      if (parts.length > 1) parts.forEach(part => part.dispose());
      return merged;
    }), offset(material(new THREE.MeshStandardMaterial({ color: '#b6b5af', roughness: .88 })), 0));
  }

  // Footways along the streets, out past the verge where there is one; the verge's soil under a hedge, and paving in
  // its place at a crossing. A strip belongs to its own street: where it runs on past a junction into another's, that
  // street's is kept. Concrete footways are laid only where the district is not concrete already.
  const paving: FlatTriangles = [], soil: FlatTriangles = [], concrete: FlatTriangles = [];
  /** A triangle split along the edges of the crossing it meets (the dropped kerb's reach, as `crossingAt` reads it with
   * half a metre to spare): each piece, and whether it lies on the crossing. */
  const atCrossings = (t: number[]): [number[], boolean][] => {
    const x = (t[0] + t[2] + t[4]) / 3, z = (t[1] + t[3] + t[5]) / 3, c = streets.crossingAt(x, z, 4);
    if (!c) return [[t, false]];
    const reach = CROSSING.half + CROSSING.flare + .5, frame = (px: number, pz: number) => crossingFrame(c, px, pz).along;
    // Clip a polygon to one side of the line along = at.
    const clipAlong = (polygon: number[][], at: number, keepBelow: boolean) => {
      const out: number[][] = [], keeps = (p: number[]) => keepBelow ? frame(p[0], p[1]) <= at : frame(p[0], p[1]) >= at;
      polygon.forEach((a, i) => {
        const b = polygon[(i + 1) % polygon.length];
        if (keeps(a)) out.push(a);
        if (keeps(a) !== keeps(b)) { const fa = frame(a[0], a[1]) - at, fb = frame(b[0], b[1]) - at, f = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
      });
      return out;
    };
    const fan = (polygon: number[][]) => { const out: number[] = []; for (let i = 1; i + 1 < polygon.length; i++) out.push(...polygon[0], ...polygon[i], ...polygon[i + 1]); return out; };
    const corners = [[t[0], t[1]], [t[2], t[3]], [t[4], t[5]]];
    const pieces: [number[], boolean][] = [];
    const inside = clipAlong(clipAlong(corners, reach, true), -reach, false), before = clipAlong(corners, -reach, true), after = clipAlong(corners, reach, false);
    if (inside.length >= 3) pieces.push([fan(inside), true]);
    for (const outside of [before, after]) if (outside.length >= 3) pieces.push([fan(outside), false]);
    return pieces;
  };
  // Both that are laid from it: a build given up between the two left only the first behind.
  if (!saved.has(`${key}:pavers`) || !options.pavement && !saved.has(`${key}:footways`)) for (const [index, road] of list.entries()) {
    yield 'footway';
    const line = road.line, half = (p: PlanPoint) => halfWidth(road, p[0], p[1]), verge = vergeOf(index), footway = footwayOf(index);
    const own = (triangles: FlatTriangles, into: (t: number[]) => void) => {
      for (let o = 0; o < triangles.length; o += 6) {
        const t = triangles.slice(o, o + 6), x = (t[0] + t[2] + t[4]) / 3, z = (t[1] + t[3] + t[5]) / 3, near = street(x, z);
        if (near === -1 || near === index) into(t);
      }
    };
    const strips = function* (inner: number, outer: number) { return (yield* cutBandSteps(besideLine(line, half, inner, outer), field, [KERB_STONE], { maxEdge: CUT, fine })).bands[1].triangles; };
    const footways = road.footway === 'pavers' ? paving : options.pavement ? undefined : concrete;
    if (verge) {
      // At a crossing the verge gives way to paving, cut along the crossing's own edges so the two meet in a
      // straight line.
      own(yield* strips(KERB_STONE, KERB_STONE + verge), t => {
        for (const [piece, crossed] of atCrossings(t)) {
          const x = (piece[0] + piece[2] + piece[4]) / 3, z = (piece[1] + piece[3] + piece[5]) / 3;
          if (crossed || options.water?.(x, z)) (footways ?? paving).push(...piece); else if (road.verge === 'hedge') soil.push(...piece);
        }
      });
      if (footways) own(yield* strips(KERB_STONE + verge, KERB_STONE + verge + footway), t => footways.push(...t));
    } else if (footways) own(yield* strips(KERB_STONE, KERB_STONE + footway), t => footways.push(...t));
  }
  yield 'footways';

  // Kerb stones, their face down to the road and the verges' soil: one piece, painted black and white in metre
  // blocks along the streets that have it (a texture of two texels), grey elsewhere.
  {
    const painted = (x: number, z: number) => { const s = street(x, z); return s >= 0 && list[s].kerb === 'painted' ? s : -1; };
    const uv = (x: number, z: number) => { const s = painted(x, z); return s >= 0 ? [along(s, x, z) / 2, .5] as const : [.75, .5] as const; };
    const color = (_t: number, x: number, z: number) => painted(x, z) >= 0 ? [1, 1, 1] as const : COLORS.kerb;
    const m = offset(material(new THREE.MeshStandardMaterial({ vertexColors: true, map: texture(kerbPaint()), roughness: .82, side: THREE.FrontSide })), 3);
    add(yield* rememberedSteps('kerbs', function* () {
      const top = yield* flatGeometrySteps(drape(land().stones), PAVE, { lift, uv, color });
      const face = yield* kerbFaceSteps(land().kerbLine, (x, z) => PAVE + lift(x, z), base ? (x, z) => ROAD + base(x, z) : ROAD, { uv, color });
      const bed = yield* flatGeometrySteps(drape(soil), PAVE, { lift, uv: () => [.75, .5], color: () => COLORS.soil });
      // A district with no hedged verge has no soil, and an empty piece has no colours to merge with the rest.
      const merged = mergeGeometries(soil.length ? [top, face, bed] : [top, face], false)!; top.dispose(); face.dispose(); bed.dispose(); return merged;
    }), m);
  }

  yield 'kerbs';
  // Paint on the road: double yellow lines (left off on a crossing's approach), the centre line, zebras, zigzags,
  // tactile tiles on the crossings' landings, and gully gratings at the kerb. One piece, coloured by the corner.
  const roadPaint = yield* rememberedSteps('paint', function* () {
    const paint: { triangles: number[]; color: readonly [number, number, number] }[] = [];
    {
      // The double yellow lines follow the kerb line out onto the road; a crossing's approach has zigzags instead.
      const yellow: number[] = [];
      const kerbLine = land().kerbLine;
      for (let o = 0; o < kerbLine.length; o += 4) {
        const [ax, az, bx, bz] = kerbLine.slice(o, o + 4), l = Math.hypot(bx - ax, bz - az), rx = (bz - az) / l, rz = -(bx - ax) / l;
        const mx = (ax + bx) / 2 + rx * .6, mz = (az + bz) / 2 + rz * .6;
        if (approach(mx, mz) || !field.inside(mx, mz)) continue;
        for (const [near, far] of YELLOW) yellow.push(ax + rx * near, az + rz * near, bx + rx * near, bz + rz * near, bx + rx * far, bz + rz * far, ax + rx * near, az + rz * near, bx + rx * far, bz + rz * far, ax + rx * far, az + rz * far);
      }
      paint.push({ triangles: yellow, color: COLORS.yellow });
    }
    {
      const dashes: number[] = [];
      for (const road of list) if (road.centre ?? road.width >= 7) for (const p of centreDashes(road)) {
        if (approach(p.x, p.z) && crossings.some(c => Math.hypot(c.x - p.x, c.z - p.z) < CROSSING.half + 2)) continue;
        quad(dashes, p.x, p.z, Math.cos(p.yaw), -Math.sin(p.yaw), 1.7, .08);
      }
      paint.push({ triangles: dashes, color: COLORS.white });
    }
    yield 'road lines';
    const zebras: number[] = [], zigzags: number[] = [], tactile: number[] = [];
    for (const c of crossings) {
      const line = list.find(s => s.id === c.road)!.line;
      const nx = -c.tz, nz = c.tx, at = (u: number, v: number) => [c.x + c.tx * u + nx * v, c.z + c.tz * u + nz * v] as const;
      for (let v = -c.half + .7; v < c.half - .4; v += 1) { const [x, z] = at(0, v + .25); quad(zebras, x, z, c.tx, c.tz, CROSSING.half, .25); }
      for (const side of [-1, 1]) {
        const [x, z] = at(0, side * (c.half + CROSSING.landing / 2)); quad(tactile, x, z, c.tx, c.tz, CROSSING.half, CROSSING.landing / 2);
        // The zigzags follow the street's own line, which can bend over their length.
        for (const dir of [-1, 1]) for (let i = 0; i < 9; i++) {
          const [ax, az] = onStreet(line, c, dir * (CROSSING.half + 1 + i * 1.2), side * (c.half - (i % 2 ? .75 : .35)));
          const [bx, bz] = onStreet(line, c, dir * (CROSSING.half + 1 + (i + 1) * 1.2), side * (c.half - (i % 2 ? .35 : .75))), l = Math.hypot(bx - ax, bz - az);
          if (l < 1e-6) continue;
          quad(zigzags, (ax + bx) / 2, (az + bz) / 2, (bx - ax) / l, (bz - az) / l, l / 2 + .05, .05);
        }
      }
    }
    paint.push({ triangles: zebras, color: COLORS.white }, { triangles: zigzags, color: COLORS.yellow }, { triangles: tactile, color: COLORS.tactile });
    for (const m of options.markings ?? []) paint.push({ triangles: [...m.triangles], color: COLORS[m.color] });
    {
      const gratings: number[] = [];
      list.forEach((road, index) => {
        for (const p of stations(road.line, GRATING_STEP, 6)) for (const side of [-1, 1]) {
          const tx = Math.cos(p.yaw), tz = -Math.sin(p.yaw), edge = halfWidth(road, p.x, p.z) - .22, x = p.x - tz * side * edge, z = p.z + tx * side * edge;
          // Only along a straight run of its own kerb: not in a junction, not on a crossing's approach.
          if (street(x, z) !== index || Math.abs(field.signed(x, z) + .22) > .06 || approach(x, z)) continue;
          quad(gratings, x, z, tx, tz, .45, .2);
        }
      });
      paint.push({ triangles: gratings, color: COLORS.iron });
    }
    yield 'road signs';
    const parts: THREE.BufferGeometry[] = [];
    for (const p of paint) if (p.triangles.length) parts.push(yield* flatGeometrySteps(drape(p.triangles), ROAD + .002, { color: () => p.color, lift: base }));
    const merged = mergeGeometries(parts, false)!; parts.forEach(part => part.dispose()); return merged;
  });
  // Paint lies on the tarmac, which a shot finds; it is not looked for itself.
  add(roadPaint, offset(material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 })), 7), true, kit.scene, false);

  // Hedges along the hedged verges: a low clipped hedge of shrubs, lumpy on top, broken at crossings and junctions,
  // with a tree in it every so often; grass verges get the trees alone. Under a group of their own, so the ground
  // cover does not take them for paving. The land's bed rides in the same piece (below).
  const placed = placedBy.get(key);
  const trees: StreetTree[] = placed?.trees ?? [], bollards: { x: number; z: number }[] = placed?.bollards ?? [];
  yield 'road paint';
  const hedges = yield* rememberedSteps('hedges', function* () {
    const positions: number[] = [], colors: number[] = [];
    for (const [index, road] of list.entries()) {
      if (road.verge === 'none') continue;
      const verge = vergeOf(index), mid = KERB_STONE + verge / 2;
      for (const side of [-1, 1]) {
        let run: HedgeStation[] = [];
        const flush = () => {
          for (let i = 1; i < run.length; i++) hedge(positions, colors, run[i - 1], run[i], i === 1, i === run.length - 1, PAVE, verge);
          run = [];
        };
        for (const p of stations(road.line, 1)) {
          const tx = Math.cos(p.yaw), tz = -Math.sin(p.yaw), off = halfWidth(road, p.x, p.z) + mid, x = p.x - tz * side * off, z = p.z + tx * side * off;
          const ok = street(x, z) === index && Math.abs(field.signed(x, z) - mid) < .2 && !streets.crossingAt(x, z, 1) && !options.water?.(x, z)
            && (options.within?.(x, z) ?? true);
          if (!ok) { flush(); continue; }
          if (road.verge === 'hedge') run.push({ x, z, tx, tz, h: .45 + hash(x, z) * .2, y: ground(x, z) });
          if (Math.round(p.at) % TREE_STEP === 6) trees.push({ x, z, species: Math.floor(hash(z, x) * 3) });
        }
        flush(); yield 'hedge';
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    // The land's bed a little under the road, in the same piece: a hairline where a surface is cut round paint or
    // kerb stones then shows the pavement's colour and not the sky. It is here because the ground cover does not read
    // this piece; laid in with the paving it would count as paving under every lawn. On a slope it lies only under the
    // carriageway and the kerbs, following the ground; flat, under all the land.
    const bed = base
      ? yield* flatGeometrySteps(drape([...land().road, ...land().stones]), ROAD - .08, { color: () => COLORS.concrete, lift: base })
      : flatGeometry(outlineTriangles(options.land, options.openings), ROAD - .08, { color: () => COLORS.concrete });
    const merged = mergeGeometries([geometry, bed], false)!;
    geometry.dispose(); bed.dispose(); return merged;
  });
  {
    const group = new THREE.Group(); group.name = 'Verge hedges'; kit.scene.add(group);
    // A shot goes through a hedge, as it does through grass.
    const mesh = add(hedges, material(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide })), false, group, false); mesh.castShadow = true;
    // Nor does it close the air above it, or count as cover: no bounds for the flight and cover passes, which
    // would otherwise take its district-wide box for one solid block.
    mesh.userData.flightBounds = [];
  }
  // Two bollards either side of each crossing, on the footway by the kerb.
  if (!placed) for (const c of crossings) for (const side of [-1, 1]) for (const dir of [-1, 1]) {
    const u = dir * (CROSSING.half + CROSSING.flare + .5), v = side * (c.half + .6);
    bollards.push({ x: c.x + c.tx * u - c.tz * v, z: c.z + c.tz * u + c.tx * v });
  }
  // With the hedges, which are kept from here on: a build given up later must not leave them without their trees.
  placedBy.set(key, { trees, bollards });

  function* offRoadSteps(name: string, geometry: THREE.BufferGeometry, drapeIt = true) {
    const cut = yield* rememberedSteps(name, function* () {
      const { triangles, heights } = meshTriangles(geometry), cut = (yield* cutBandSteps(triangles, field, [0], { maxEdge: GROUND_CUT, fine, tags: heights })).bands[1];
      // Each piece keeps its own height; only the dropped kerbs lower it, and the cut is already fine there.
      if (!drapeIt) return yield* flatGeometrySteps(cut.triangles, t => cut.tags[t]);
      return yield* flatGeometrySteps(cut.triangles, t => cut.tags[t], { lift: streets.kerbDrop });
    });
    // Laid ground: the surface ownership pass leaves it to the ground cover, as it does the street ground's own.
    cut.userData.laidGround = true;
    geometry.dispose(); return cut;
  }
  return {
    /** The pavement's level and the carriageway's. */
    pave: PAVE, road: ROAD,
    /** Height off the pavement's level at a point (dropped kerbs, and the ground's own slope), for draping. */
    lift,
    /** Paving laid on the pavement elsewhere (walks, courts, aprons): pavers too, cut back to the kerb. */
    addPaving(geometry: THREE.BufferGeometry) { if (!saved.has(`${key}:pavers`)) paving.push(...cutBands(meshTriangles(geometry).triangles, field, [0], { maxEdge: CUT, fine }).bands[1].triangles); geometry.dispose(); },
    /**
     * A flat piece of the district's own ground (lawns, squares, the base), cut back to the kerb. Each triangle keeps
     * the height it was laid at; with `drapeIt` it is also lowered with the dropped kerbs.
     */
    offRoad(name: string, geometry: THREE.BufferGeometry, drapeIt = true) { return takeAllSteps(offRoadSteps(name, geometry, drapeIt)); },
    offRoadSteps,
    finish() { return takeAllSteps(finishSteps()); },
    finishSteps,
  };
  function* finishSteps() {
    const pavers = paverTexture(); if (pavers) texture(pavers);
    const m = offset(material(new THREE.MeshStandardMaterial({ color: pavers ? '#ffffff' : '#a6a7a3', map: pavers, roughness: .85 })), 2);
    yield 'pavers';
    add(yield* rememberedSteps('pavers', () => flatGeometrySteps(drape(paving), PAVE, { lift, uv: world })), m);
    if (!options.pavement) add(yield* rememberedSteps('footways', () => flatGeometrySteps(drape(concrete), PAVE, { lift })), offset(material(new THREE.MeshStandardMaterial({ color: '#b6b5af', roughness: .88 })), 1));
    // Shots find the dense ground through a triangle broadphase, as the ground cover's own paving does: built the
    // first time a ray comes near, so a district that is only looked at does not pay for it.
    const undo = dense.filter(mesh => mesh.geometry.getAttribute('position').count > 300).map(mesh => {
      const own = mesh.raycast; let built: (() => void) | undefined;
      mesh.raycast = boundedRaycast((raycaster, hits) => { mesh.raycast = own; built = accelerateMeshRaycast(mesh); mesh.raycast(raycaster, hits); });
      return () => built?.();
    });
    return { trees, bollards, dispose: () => undo.forEach(u => u()) };
  }
}

interface HedgeStation { x: number; z: number; tx: number; tz: number; h: number; y: number }
/** One metre of hedge between two stations: a rounded mound in cross-section, capped at the ends of a run. */
function hedge(positions: number[], colors: number[], a: HedgeStation, b: HedgeStation, start: boolean, end: boolean, pave: number, verge: number) {
  const profile = [[-.6, 0], [-.52, .55], [-.3, 1], [.3, 1], [.52, .55], [.6, 0]] as const, wide = verge / 1.5;
  const ring = (p: HedgeStation) => profile.map(([w, h]) => [p.x - p.tz * w * wide * (1 + (p.h - .55)), p.y + pave + h * p.h, p.z + p.tx * w * wide * (1 + (p.h - .55))] as const);
  const ra = ring(a), rb = ring(b), color = COLORS.hedge[Math.floor(hash(a.x * .3, a.z * .3) * COLORS.hedge.length)];
  const tri = (p: readonly number[], q: readonly number[], r: readonly number[]) => { positions.push(...p, ...q, ...r); for (let i = 0; i < 3; i++) colors.push(...color); };
  for (let i = 0; i + 1 < profile.length; i++) { tri(ra[i], rb[i], rb[i + 1]); tri(ra[i], rb[i + 1], ra[i + 1]); }
  // Ends face out of the run; their winding follows the run's direction.
  if (start) for (let i = 1; i + 1 < profile.length; i++) tri(ra[0], ra[i + 1], ra[i]);
  if (end) for (let i = 1; i + 1 < profile.length; i++) tri(rb[0], rb[i], rb[i + 1]);
}
