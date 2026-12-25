import { takeAllSteps, type Steps } from './district-standby';
import * as THREE from 'three';
import type { Direction } from './world-lighting';
import { answerFor, createMarks, districtOf, type StoredShade } from './baked-answers';
import { DAY_SKY_RAYS } from './district-look';
import { CELLAR_GLSL, cellarUniforms, type CellarLight } from './cellar-light';

/** Static geometry visibility, independent of the optional GPU shadow/AO passes. */
export const EXPOSURE_HEIGHTS = [-3.5, .5, 2.5, 5.5, 11.5, 23.5, 47.5, 95.5, 191.5] as const;
const CELL = 4, MAX_CELLS = 160, REACH = 260;
/** Metres of ground height the exposure field's A channel spans (8 bits: a quarter metre a step). */
export const GROUND_RANGE = 64;
/** Daytime ambient occlusion radius: farther buildings bounce sunlight back and do not read as shade. */
const DAY_REACH = 70;
const SKY_RAYS = [[0, 1, 0], [.707, .707, 0], [-.707, .707, 0], [0, .707, .707], [0, .707, -.707]].map(([x, y, z]) => ({ x, y, z }));
export interface NightBlocker {
  box: THREE.Box3; local: THREE.Box3; inverse: THREE.Matrix4; transmission: number;
  /** The surface's colour, linear RGB, for the light it bounces (`bounce-volume`). */
  albedo?: readonly [number, number, number];
}
const vertexTints = new WeakMap<THREE.BufferGeometry, readonly [number, number, number]>();
/** A mesh's colour as light meets it: its first opaque material's, times the mean vertex colour where it uses them, times an instance's own. */
function surfaceAlbedo(object: THREE.Mesh, material: THREE.Material, instance = -1): readonly [number, number, number] {
  const c = (material as THREE.MeshStandardMaterial).color, out: [number, number, number] = [c.r, c.g, c.b];
  const colors = material.vertexColors ? object.geometry.getAttribute('color') : null;
  if (colors) {
    let tint = vertexTints.get(object.geometry);
    if (!tint) {
      const sum = [0, 0, 0], step = Math.max(1, Math.floor(colors.count / 512)); let n = 0;
      for (let i = 0; i < colors.count; i += step) { sum[0] += colors.getX(i); sum[1] += colors.getY(i); sum[2] += colors.getZ(i); n++; }
      tint = [sum[0] / n, sum[1] / n, sum[2] / n]; vertexTints.set(object.geometry, tint);
    }
    out[0] *= tint[0]; out[1] *= tint[1]; out[2] *= tint[2];
  }
  if (instance >= 0 && object instanceof THREE.InstancedMesh && object.instanceColor) for (let a = 0; a < 3; a++) out[a] *= object.instanceColor.array[instance * 3 + a];
  return out;
}

/**
 * Share of a mesh's surface area facing up (world normal y above 0.5). A closed solid faces up with at most
 * half its area; a terrain, graded paving or a lawn draped over a hill is nearly all up-facing: a sheet, which its enclosing box cannot stand
 * for. As a box it would fill the whole hill and blacken every street on it.
 */
export function upFacingShare(geometry: THREE.BufferGeometry, matrixWorld: THREE.Matrix4) {
  const position = geometry.getAttribute('position'), index = geometry.index;
  if (!position) return 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const count = index ? index.count : position.count;
  let up = 0, total = 0;
  for (let i = 0; i + 2 < count; i += 3) {
    const ia = index ? index.getX(i) : i, ib = index ? index.getX(i + 1) : i + 1, ic = index ? index.getX(i + 2) : i + 2;
    a.fromBufferAttribute(position, ia).applyMatrix4(matrixWorld); b.fromBufferAttribute(position, ib).applyMatrix4(matrixWorld); c.fromBufferAttribute(position, ic).applyMatrix4(matrixWorld);
    b.sub(a); c.sub(a); b.cross(c);
    const area = b.length(); if (area <= 0) continue;
    total += area; if (b.y / area > .5) up += area;
  }
  return total > 0 ? up / total : 0;
}
interface Node { box: THREE.Box3; items?: NightBlocker[]; left?: Node; right?: Node }

/**
 * The connected pieces of a merged geometry, as local boxes, when they fill under a quarter of the
 * geometry's own box: one hull round furniture scattered across an estate would roof the whole of it. Null for anything
 * that is one piece or fills its box (a building, a primitive), which keeps its single box.
 */
export function sparseParts(geometry: THREE.BufferGeometry, matrixWorld = new THREE.Matrix4()) {
  const position = geometry.getAttribute('position');
  if (!position || position.count <= 24) return null;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const whole = geometry.boundingBox!.getSize(new THREE.Vector3()), world = geometry.boundingBox!.clone().applyMatrix4(matrixWorld).getSize(new THREE.Vector3());
  // Only a hull over a metre high and at least 40 m across both ways can roof open ground; smaller
  // sparse hulls (a facade's frames round its building) still stand for that building.
  if (world.y < 1 || Math.min(world.x, world.z) < 40) return null;
  // Union-find over vertices; unindexed corners that coincide are one vertex.
  const parent = new Int32Array(position.count).map((_, i) => i);
  const find = (i: number): number => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const join = (a: number, b: number) => { a = find(a); b = find(b); if (a !== b) parent[a] = b; };
  // By cells of 2 mm, and the next cell too for a corner near the side of its own: a stored map's corners are a fraction
  // of a millimetre off its code's, and a piece must not come apart in one of the two and not in the other.
  const seen = new Map<string, number>(), next = (at: number, cell: number) => { const off = at - cell; return off > .3 ? 1 : off < -.3 ? -1 : 0; };
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) * 500, y = position.getY(i) * 500, z = position.getZ(i) * 500, cx = Math.round(x), cy = Math.round(y), cz = Math.round(z);
    const own = `${cx},${cy},${cz}`, first = seen.get(own); if (first === undefined) seen.set(own, i); else join(i, first);
    const nx = next(x, cx), ny = next(y, cy), nz = next(z, cz);
    for (let k = 1; k < 8; k++) {
      if (k & 1 && !nx || k & 2 && !ny || k & 4 && !nz) continue;
      const beside = seen.get(`${k & 1 ? cx + nx : cx},${k & 2 ? cy + ny : cy},${k & 4 ? cz + nz : cz}`); if (beside !== undefined) join(i, beside);
    }
  }
  const index = geometry.index, count = index ? index.count : position.count;
  for (let i = 0; i + 2 < count; i += 3) {
    const a = index ? index.getX(i) : i;
    join(a, index ? index.getX(i + 1) : i + 1); join(a, index ? index.getX(i + 2) : i + 2);
  }
  const boxes = new Map<number, THREE.Box3>(), p = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    const root = find(i); let box = boxes.get(root);
    if (!box) { box = new THREE.Box3(); boxes.set(root, box); }
    box.expandByPoint(p.fromBufferAttribute(position, i));
  }
  if (boxes.size < 2) return null;
  const volume = (s: THREE.Vector3) => Math.max(s.x, .1) * Math.max(s.y, .1) * Math.max(s.z, .1);
  let filled = 0; for (const box of boxes.values()) filled += volume(box.getSize(p));
  return filled < volume(whole) * .25 ? [...boxes.values()] : null;
}

/** Green is leaves, which let some light through. A green sign is not: its colour is in its picture, or plain where there is no browser to paint it. */
const leafy = (m: THREE.Material) => { const c = (m as THREE.MeshStandardMaterial).color; return !m.userData.sign && c.g > c.r * 1.15 && c.g > c.b * 1.08; };
/** Excludes movable effects and small trim. Oriented boxes retain rotated walls and open gaps. */
export function collectNightBlockers(scene: THREE.Object3D) { return takeAllSteps(nightBlockerSteps(scene)); }
function* nightBlockerSteps(scene: THREE.Object3D): Steps<NightBlocker[]> {
  const blockers: NightBlocker[] = [], transform = new THREE.Matrix4(), instance = new THREE.Matrix4();
  scene.updateMatrixWorld(true);
  function visit(object: THREE.Object3D) {
    if (!object.visible || object.userData.fpsEffect || object.userData.farShore) return;
    if (object instanceof THREE.Mesh) {
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      const opaque = materials.filter(m => m.visible && m.colorWrite && !m.transparent && !m.userData.fpsWater && (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshLambertMaterial || m instanceof THREE.MeshPhongMaterial));
      if (opaque.length) {
        if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
        const local = object.geometry.boundingBox!;
        // A draped sheet (terrain, graded paving) rising a metre or more is not a box: leave it out.
        const sheet = !(object instanceof THREE.InstancedMesh) && local.clone().applyMatrix4(object.matrixWorld).getSize(new THREE.Vector3()).y >= 1
          && upFacingShare(object.geometry, object.matrixWorld) >= .9;
        if (sheet) { for (const child of object.children) visit(child); return; }
        // Merged geometry of scattered pieces (benches, planters across a park) blocks as its pieces, not as one hull.
        const parts = object instanceof THREE.InstancedMesh ? null : sparseParts(object.geometry, object.matrixWorld);
        if (parts) {
          const green = opaque.every(leafy);
          const inverse = object.matrixWorld.clone().invert();
          for (const part of parts) {
            const box = part.clone().applyMatrix4(object.matrixWorld), size = box.getSize(new THREE.Vector3());
            if (size.x < 1 || size.z < 1 || (size.y < .12 && Math.min(size.x, size.z) < 3)) continue;
            blockers.push({ box, local: part, inverse, transmission: green ? .35 : 0, albedo: surfaceAlbedo(object, opaque[0]) });
          }
          for (const child of object.children) visit(child);
          return;
        }
        let clipLocal = local, shear: THREE.Matrix4 | null = null;
        const positions = object.geometry.getAttribute('position');
        // Authored route decks use eight corners: four on the top plane, four below.
        // Shear a sloped top flat before clipping, so its enclosing box cannot shadow the walking surface itself.
        if (positions?.count === 8 && object.geometry.index?.count === 36) {
          const points = Array.from({ length: 8 }, (_, i) => new THREE.Vector3().fromBufferAttribute(positions, i));
          const n = points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0]));
          if (Math.abs(n.y) > 1e-6) {
            const a = -n.x/n.y, b = -n.z/n.y, c = points[0].y-a*points[0].x-b*points[0].z;
            if (points.slice(0,4).every(p => Math.abs(p.y-a*p.x-b*p.z-c)<1e-4) && points.slice(4).every(p => p.y-a*p.x-b*p.z<c)) {
              shear = new THREE.Matrix4(); shear.elements[1] = -a; shear.elements[9] = -b;
              clipLocal = new THREE.Box3().setFromPoints(points.map(p => p.applyMatrix4(shear!)));
            }
          }
        }
        for (let i = 0; i < (object instanceof THREE.InstancedMesh ? object.count : 1); i++) {
          transform.copy(object.matrixWorld);
          if (object instanceof THREE.InstancedMesh) { object.getMatrixAt(i, instance); transform.multiply(instance); }
          const box = local.clone().applyMatrix4(transform), size = box.getSize(new THREE.Vector3());
          if (size.x < 1 || size.z < 1 || (size.y < .12 && Math.min(size.x, size.z) < 3)) continue;
          const green = opaque.every(leafy);
          const inverse = transform.clone().invert(); if (shear) inverse.premultiply(shear);
          blockers.push({ box, local: clipLocal.clone(), inverse, transmission: green ? .35 : 0, albedo: surfaceAlbedo(object, opaque[0], object instanceof THREE.InstancedMesh ? i : -1) });
        }
      }
    }
    for (const child of object.children) visit(child);
  }
  // The scene's own children one after another, with places to stop.
  if (scene instanceof THREE.Mesh || !scene.visible || scene.userData.fpsEffect) visit(scene);
  else for (const [i, child] of [...scene.children].entries()) { if (i % 40 === 39) yield 'night blockers'; visit(child); }
  return blockers;
}

function tree(items: NightBlocker[]): Node {
  const box = new THREE.Box3(); for (const item of items) box.union(item.box);
  if (items.length <= 8) return { box, items };
  const size = box.getSize(new THREE.Vector3()), axis = size.x > size.z ? 'x' : 'z';
  items.sort((a, b) => a.box.min[axis] + a.box.max[axis] - b.box.min[axis] - b.box.max[axis]);
  const mid = items.length >> 1; return { box, left: tree(items.slice(0, mid)), right: tree(items.slice(mid)) };
}

/** Ray/box clipping without allocating vectors in the bake's inner loop. Direction need not be normalised. */
function hit(box: THREE.Box3, x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number) {
  let near = .08;
  if (Math.abs(dx) < 1e-8) { if (x < box.min.x || x > box.max.x) return false; }
  else { const a = (box.min.x - x) / dx, b = (box.max.x - x) / dx; near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b)); }
  if (Math.abs(dy) < 1e-8) { if (y < box.min.y || y > box.max.y) return false; }
  else { const a = (box.min.y - y) / dy, b = (box.max.y - y) / dy; near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b)); }
  if (Math.abs(dz) < 1e-8) { if (z < box.min.z || z > box.max.z) return false; }
  else { const a = (box.min.z - z) / dz, b = (box.max.z - z) / dz; near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b)); }
  return far >= near;
}

export function createExposureQuery(blockers: NightBlocker[]) {
  const root = tree([...blockers]);
  function ray(node: Node, p: Direction, d: Direction, reach = REACH): number {
    if (!hit(node.box, p.x, p.y, p.z, d.x, d.y, d.z, reach)) return 1;
    if (!node.items) { const a = ray(node.left!, p, d, reach); return a === 0 ? 0 : Math.min(a, ray(node.right!, p, d, reach)); }
    let transmission = 1;
    for (const item of node.items) {
      if (!hit(item.box, p.x, p.y, p.z, d.x, d.y, d.z, reach)) continue;
      const e = item.inverse.elements;
      if (hit(item.local, e[0]*p.x+e[4]*p.y+e[8]*p.z+e[12], e[1]*p.x+e[5]*p.y+e[9]*p.z+e[13], e[2]*p.x+e[6]*p.y+e[10]*p.z+e[14],
        e[0]*d.x+e[4]*d.y+e[8]*d.z, e[1]*d.x+e[5]*d.y+e[9]*d.z, e[2]*d.x+e[6]*d.y+e[10]*d.z, reach)) transmission = Math.min(transmission, item.transmission);
      if (transmission === 0) return 0;
    }
    return transmission;
  }
  function contains(node: Node, p: Direction): boolean {
    const b = node.box;
    if (p.x < b.min.x || p.x > b.max.x || p.y < b.min.y || p.y > b.max.y || p.z < b.min.z || p.z > b.max.z) return false;
    if (!node.items) return contains(node.left!, p) || contains(node.right!, p);
    return node.items.some(item => {
      if (item.transmission > 0 || !item.box.containsPoint(p as THREE.Vector3)) return false;
      const e = item.inverse.elements, l = item.local, x = e[0]*p.x+e[4]*p.y+e[8]*p.z+e[12], y = e[1]*p.x+e[5]*p.y+e[9]*p.z+e[13], z = e[2]*p.x+e[6]*p.y+e[10]*p.z+e[14];
      return x >= l.min.x && x <= l.max.x && y >= l.min.y && y <= l.max.y && z >= l.min.z && z <= l.max.z;
    });
  }
  return {
    /** Whether a point is inside solid (non-foliage) geometry, where no visibility is meaningful. */
    inside: (point: Direction) => blockers.length > 0 && contains(root, point),
    /** Cosine-weighted open sky over the upper hemisphere within 70 m: what daytime ambient light reaches. */
    daySky: (point: Direction) => blockers.length ? DAY_SKY_RAYS.reduce((sum, direction) => sum + ray(root, point, direction, DAY_REACH), 0) / DAY_SKY_RAYS.length : 1,
    moon: (point: Direction, direction: Direction) => blockers.length ? ray(root, point, direction) : 1,
    sky(point: Direction) { return SKY_RAYS.reduce((sum, direction) => sum + (blockers.length ? ray(root, point, direction) : 1), 0) / SKY_RAYS.length; },
  };
}

const SKY_FLOOR = .2;
export function skyVisibility(amount: number) { return SKY_FLOOR + (1 - SKY_FLOOR) * amount ** 2.2; }

/**
 * Nine height slices preserve street, sheltered and elevated-space differences. RG = sky / moon visibility.
 * B, for districts with a look (`district-look`), is daytime sky visibility, baked on demand in bounded steps.
 */
export function bakeNightExposure(...of: Parameters<typeof nightExposureBake>) { return takeAllSteps(nightExposureBake(...of)); }
/** `bakeNightExposure`, able to stop between rows of cells. */
export function* nightExposureBake(blockers: NightBlocker[], bounds: THREE.Box3, direction: Direction, ground?: (x: number, z: number) => number, stored?: StoredShade) {
  const query = createExposureQuery(blockers);
  const width = Math.max(2, Math.min(MAX_CELLS, Math.ceil((bounds.max.x - bounds.min.x) / CELL)));
  const depth = Math.max(2, Math.min(MAX_CELLS, Math.ceil((bounds.max.z - bounds.min.z) / CELL)));
  const data = new Uint8Array(width * depth * EXPOSURE_HEIGHTS.length * 4);
  const point = { x: 0, y: 0, z: 0 };
  function* fill(moonOnly: boolean, moon: Direction): Steps {
    if (!blockers.length) { for (let i = 0; i < data.length; i += 4) data[i] = data[i + 1] = data[i + 2] = 255; return; }
    for (let layer = 0; layer < EXPOSURE_HEIGHTS.length; layer++) for (let z = 0; z < depth; z++) { yield 'night light'; for (let x = 0; x < width; x++) {
      point.x = bounds.min.x + (x + .5) / width * (bounds.max.x - bounds.min.x);
      point.y = EXPOSURE_HEIGHTS[layer]; point.z = bounds.min.z + (z + .5) / depth * (bounds.max.z - bounds.min.z);
      const i = ((layer * depth + z) * width + x) * 4;
      if (!moonOnly) data[i] = Math.round(query.sky(point) * 255);
      data[i + 1] = Math.round(query.moon(point, moon) * 255);
    } }
  }
  const whole = stored?.width === width && stored.depth === depth && stored.field.length === data.length;
  if (whole) data.set(stored!.field); else yield* fill(false, direction);
  if (!whole) {
  // A: the ground's height under each cell (the same in every layer), so a look measures wall feet from the ground they stand on.
  for (let z = 0; z < depth; z++) for (let x = 0; x < width; x++) {
    const h = ground ? ground(bounds.min.x + (x + .5) / width * (bounds.max.x - bounds.min.x), bounds.min.z + (z + .5) / depth * (bounds.max.z - bounds.min.z)) : 0;
    const a = Math.round(THREE.MathUtils.clamp(h / GROUND_RANGE, 0, 1) * 255);
    for (let layer = 0; layer < EXPOSURE_HEIGHTS.length; layer++) data[((layer * depth + z) * width + x) * 4 + 3] = a;
  }
  } else if (!ground) for (let i = 3; i < data.length; i += 4) data[i] = 0;
  function sample(p: Direction) {
    const x = (p.x - bounds.min.x) / (bounds.max.x - bounds.min.x) * width - .5;
    const z = (p.z - bounds.min.z) / (bounds.max.z - bounds.min.z) * depth - .5;
    if (x < -.5 || z < -.5 || x > width - .5 || z > depth - .5 || p.y > EXPOSURE_HEIGHTS.at(-1)!) return { sky: 1, moon: 1, day: 1, ground: 0 };
    let lower = 0; while (lower < EXPOSURE_HEIGHTS.length - 2 && p.y > EXPOSURE_HEIGHTS[lower + 1]) lower++;
    const t = THREE.MathUtils.clamp((p.y - EXPOSURE_HEIGHTS[lower]) / (EXPOSURE_HEIGHTS[lower + 1] - EXPOSURE_HEIGHTS[lower]), 0, 1);
    function at(layer: number, channel: number) {
      let sum = 0;
      for (let dz = 0; dz < 2; dz++) for (let dx = 0; dx < 2; dx++) {
        const ix = THREE.MathUtils.clamp(Math.floor(x) + dx, 0, width - 1), iz = THREE.MathUtils.clamp(Math.floor(z) + dz, 0, depth - 1);
        sum += data[((layer * depth + iz) * width + ix) * 4 + channel] / 255 * (dx ? x - Math.floor(x) : 1 - x + Math.floor(x)) * (dz ? z - Math.floor(z) : 1 - z + Math.floor(z));
      }
      return sum;
    }
    return { sky: THREE.MathUtils.lerp(at(lower, 0), at(lower + 1, 0), t), moon: THREE.MathUtils.lerp(at(lower, 1), at(lower + 1, 1), t), day: THREE.MathUtils.lerp(at(lower, 2), at(lower + 1, 2), t), ground: at(0, 3) * GROUND_RANGE };
  }
  function prepareMoon(moon: Direction) {
    const next = new Uint8Array(data); let cursor = 0;
    return () => {
      const end = Math.min(cursor + 2048, width * depth * levels.length);
      for (; cursor < end; cursor++) {
        const layer = Math.floor(cursor / (width * depth)), cell = cursor % (width * depth);
        point.x = bounds.min.x + (cell % width + .5) / width * (bounds.max.x - bounds.min.x);
        point.y = EXPOSURE_HEIGHTS[layer]; point.z = bounds.min.z + (Math.floor(cell / width) + .5) / depth * (bounds.max.z - bounds.min.z);
        next[cursor * 4 + 1] = Math.round(query.moon(point, moon) * 255);
      }
      if (cursor < width * depth * levels.length) return false;
      // Only the moon channel: the daytime bake may have filled B meanwhile.
      for (let i = 1; i < data.length; i += 4) data[i] = next[i];
      return true;
    };
  }
  /**
   * Daytime sky visibility into B, in steps of at most `budget` ms, then solid
   * cells take their open neighbours' values: a wall or roof samples just
   * outside itself, and filtering must not pull in the dark inside.
   */
  function prepareDay() {
    const cells = width * depth * levels.length, solid = new Uint8Array(cells); let cursor = 0;
    return (budget: number) => {
      const stop = performance.now() + budget;
      for (; cursor < cells; cursor++) {
        if ((cursor & 63) === 0 && performance.now() > stop) return false;
        const layer = Math.floor(cursor / (width * depth)), cell = cursor % (width * depth);
        point.x = bounds.min.x + (cell % width + .5) / width * (bounds.max.x - bounds.min.x);
        point.y = EXPOSURE_HEIGHTS[layer]; point.z = bounds.min.z + (Math.floor(cell / width) + .5) / depth * (bounds.max.z - bounds.min.z);
        if (query.inside(point)) { solid[cursor] = 1; continue; }
        data[cursor * 4 + 2] = Math.round(query.daySky(point) * 255);
      }
      dilateDay(solid);
      return true;
    };
  }
  function dilateDay(solid: Uint8Array) {
    const plane = width * depth;
    // The top solid layer of a column (a roof) takes the open air above it.
    for (let layer = levels.length - 2; layer >= 0; layer--) for (let cell = 0; cell < plane; cell++) {
      const i = layer * plane + cell, above = i + plane;
      if (solid[i] && !solid[above]) { data[i * 4 + 2] = data[above * 4 + 2]; solid[i] = 2; }
    }
    // Other solid cells: a few rings of horizontal neighbours, so walls read the street beside them.
    for (let pass = 0; pass < 3; pass++) {
      const filled: number[] = [];
      for (let layer = 0; layer < levels.length; layer++) for (let z = 0; z < depth; z++) for (let x = 0; x < width; x++) {
        const i = layer * plane + z * width + x; if (solid[i] !== 1) continue;
        let sum = 0, count = 0;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, nz = z + dz; if ((!dx && !dz) || nx < 0 || nz < 0 || nx >= width || nz >= depth) continue;
          const j = layer * plane + nz * width + nx; if (solid[j] === 1) continue;
          sum += data[j * 4 + 2]; count++;
        }
        if (count) filled.push(i, Math.round(sum / count));
      }
      for (let k = 0; k < filled.length; k += 2) { data[filled[k] * 4 + 2] = filled[k + 1]; solid[filled[k]] = 3; }
      if (!filled.length) break;
    }
  }
  return { width, depth, data, whole, sample, prepareMoon, prepareDay, updateMoon: (moon: Direction) => takeAllSteps(fill(true, moon)) };
}

const levels = EXPOSURE_HEIGHTS;
const DECLARATIONS = /* glsl */`
uniform sampler2D nightExposureMap;
uniform vec4 nightExposureBounds;
uniform vec2 nightExposureSize;
uniform float nightExposureAmount;
uniform float nightExposureDay;
uniform float nightExposureGroundRange;
vec3 nightExposureSlice(vec3 p, float layer) {
  vec2 uv = clamp((p.xz - nightExposureBounds.xy) * nightExposureBounds.zw, 0.0, 1.0);
  uv = clamp(uv, 0.5 / nightExposureSize, 1.0 - 0.5 / nightExposureSize);
  uv.y = (uv.y + layer) / ${levels.length.toFixed(1)};
  return texture2D(nightExposureMap, uv).rgb;
}
vec3 nightExposureAt(vec3 p) {
  if (nightExposureAmount < 0.001 && nightExposureDay < 0.001) return vec3(1.0);
  vec2 uv = (p.xz - nightExposureBounds.xy) * nightExposureBounds.zw;
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0))) || p.y > ${levels.at(-1)!.toFixed(1)}) return vec3(1.0);
  ${levels.slice(0, -1).map((h, i) => `if (p.y <= ${levels[i + 1].toFixed(1)}) return mix(nightExposureSlice(p, ${i.toFixed(1)}), nightExposureSlice(p, ${(i + 1).toFixed(1)}), clamp((p.y - ${h.toFixed(1)}) / ${(levels[i + 1] - h).toFixed(1)}, 0.0, 1.0));`).join('\n  ')}
  return vec3(1.0);
}
// The ground's height under p (A, layer 0): 0 outside the field and in districts without graded ground.
float nightExposureGround(vec3 p) {
  if (nightExposureGroundRange <= 0.0) return 0.0;
  vec2 uv = (p.xz - nightExposureBounds.xy) * nightExposureBounds.zw;
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return 0.0;
  uv = clamp(uv, 0.5 / nightExposureSize, 1.0 - 0.5 / nightExposureSize);
  uv.y /= ${levels.length.toFixed(1)};
  return texture2D(nightExposureMap, uv).a * nightExposureGroundRange;
}
float nightSkyFactor(float visibility) { return mix(1.0, ${SKY_FLOOR.toFixed(2)} + ${(1 - SKY_FLOOR).toFixed(2)} * pow(visibility, 2.2), nightExposureAmount); }
float nightMoonFactor(float visibility) { return mix(1.0, 0.025 + 0.975 * visibility, nightExposureAmount); }
`;

/** A district look's additions to the lit-material patch (see `district-look`). */
export interface ExposureExtension {
  uniforms: Record<string, THREE.IUniform>;
  declarations: string;
  /** Runs inside RE_IndirectDiffuse / RE_IndirectSpecular after the night factors; `naturalVisibility.b` is daytime sky. */
  indirect: string; specular: string;
  /** Replaces three's fog and runs before tone mapping. */
  fog: string;
  /** Surface variation: vertex declarations and code after project_vertex, then fragment code after color_fragment and roughnessmap_fragment. */
  vertexDeclarations?: string; vertex?: string; albedo?: string; roughness?: string; normal?: string;
  /** Declarations for people (materials with `userData.lookFigure`): the light and air, none of the surface variation. */
  figureDeclarations?: string;
}
function exposureBounds(blockers: readonly NightBlocker[]) {
  const bounds = new THREE.Box3(); for (const b of blockers) bounds.union(b.box);
  if (bounds.isEmpty()) bounds.set(new THREE.Vector3(-100, 0, -100), new THREE.Vector3(100, 100, 100));
  return bounds.expandByScalar(4);
}
/** What tells one set of walls from another (baked-answers.ts), in whatever order they come. */
export function shadeMarks(blockers: readonly NightBlocker[]) {
  const marks = createMarks(); for (const { box: { min, max }, transmission } of blockers) if (transmission) marks.count(); else marks.add(min.x, min.y, min.z, max.x, max.y, max.z);
  return marks.marks;
}
/** A scene's shade as a build stores it: night and day, as `createNightExposure` would come to have it. */
export function shadeToStore(scene: THREE.Scene, ground?: (x: number, z: number) => number): StoredShade {
  const blockers = collectNightBlockers(scene), field = bakeNightExposure(blockers, exposureBounds(blockers), { x: 0, y: 1, z: 0 }, ground), day = field.prepareDay();
  while (!day(1000)) { /* until it is done */ }
  return { marks: shadeMarks(blockers), width: field.width, depth: field.depth, field: field.data };
}

/** Steps of the daytime bake per update: it never holds up entering a district. */
export const DAY_BAKE_BUDGET_MS = 4;

/**
 * Patches natural light only. Emissive windows, lamp pools, torches and flashes keep their illumination.
 * With an extension (a district look), daytime sky visibility is baked into B after load and fades in.
 */
/** How many controllers have patched each material so far. */
const patchTurns = new WeakMap<THREE.Material, number>();
export function createNightExposure(...of: Parameters<typeof nightExposureSteps>) { return takeAllSteps(nightExposureSteps(...of)); }
export function* nightExposureSteps(scene: THREE.Scene, extension?: ExposureExtension, ground?: (x: number, z: number) => number) {
  const blockers = yield* nightBlockerSteps(scene), bounds = exposureBounds(blockers);
  yield 'night blockers';
  const stored = answerFor(districtOf(scene), 'shade', shadeMarks(blockers), 'its shade');
  const field = yield* nightExposureBake(blockers, bounds, { x: 0, y: 1, z: 0 }, ground, stored);
  const texture = new THREE.DataTexture(field.data, field.width, field.depth * levels.length);
  texture.minFilter = texture.magFilter = THREE.LinearFilter; texture.needsUpdate = true;
  const uniforms = { nightExposureMap: { value: texture }, nightExposureBounds: { value: new THREE.Vector4(bounds.min.x, bounds.min.z, 1/(bounds.max.x-bounds.min.x), 1/(bounds.max.z-bounds.min.z)) },
    nightExposureSize: { value: new THREE.Vector2(field.width, field.depth) }, nightExposureAmount: { value: 0 }, nightExposureDay: { value: 0 },
    nightExposureGroundRange: { value: ground ? GROUND_RANGE : 0 } };
  const cellar: CellarLight | undefined = scene.userData.cellarLight, cellarLight = cellar && cellarUniforms(cellar);
  const dayBake = extension && !field.whole ? field.prepareDay() : null;
  let dayReady = !dayBake, dayFade = field.whole ? 1 : 0, dayTarget = 0, dayBakeMs = 0;
  const patched = new Map<THREE.Material, { compile: THREE.Material['onBeforeCompile']; key: THREE.Material['customProgramCacheKey'] }>();
  let lastMoon: Direction | null = null, rescan = 0, pending: (() => boolean) | null = null, pendingMoon: Direction | null = null;
  function scan() {
    function visit(object: THREE.Object3D) {
      if (object.userData.fpsEffect) return;
      if (object instanceof THREE.Mesh) for (const m of Array.isArray(object.material) ? object.material : [object.material]) {
        if (patched.has(m)) continue;
        const water = !!m.userData.setLighting && !!m.userData.fpsWater;
        // People take the light, sky and air but none of the surface variation made for walls and ground.
        const figure = !water && !!m.userData.lookFigure;
        const surface = figure ? undefined : extension;
        if (!water && !(m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshLambertMaterial || m instanceof THREE.MeshPhongMaterial)) continue;
        const compile = m.onBeforeCompile, key = m.customProgramCacheKey; patched.set(m, { compile, key });
        m.onBeforeCompile = function(shader: Parameters<THREE.Material['onBeforeCompile']>[0], renderer: THREE.WebGLRenderer) {
          compile.call(this, shader, renderer); Object.assign(shader.uniforms, uniforms, extension?.uniforms, water ? undefined : cellarLight);
          shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${figure ? '#define LOOK_FIGURE\n' : ''}${DECLARATIONS}${cellar && !water ? CELLAR_GLSL : ''}${water ? '' : (figure ? extension?.figureDeclarations ?? extension?.declarations : extension?.declarations) ?? ''}`);
          if (water) {
            shader.fragmentShader = shader.fragmentShader.replace('vec3 colour = mix(body, sky, fresnel);', `
              vec3 naturalVisibility = nightExposureAt(vWorld + normal * 0.35);
              body *= mix(1.0, (nightSkyFactor(naturalVisibility.r) + nightMoonFactor(naturalVisibility.g)) * 0.5, nightExposureAmount);
              sky *= nightSkyFactor(naturalVisibility.r);
              vec3 colour = mix(body, sky, fresnel);`)
              .replace('glint * uGlintStrength;', 'glint * uGlintStrength * nightMoonFactor(naturalVisibility.g);');
          } else {
            shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vExposureWorld;\nvarying vec3 vExposureNormal;\n${surface?.vertexDeclarations ?? ''}`)
              .replace('#include <project_vertex>', `#include <project_vertex>
                vec4 exposureWorld = vec4(transformed, 1.0);
                #ifdef USE_INSTANCING
                  exposureWorld = instanceMatrix * exposureWorld;
                #endif
                vExposureWorld = (modelMatrix * exposureWorld).xyz;
                vExposureNormal = inverseTransformDirection(transformedNormal, viewMatrix);
                ${surface?.vertex ?? ''}`);
            if (surface?.albedo) shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${surface.albedo}`);
            if (surface?.normal) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${surface.normal}`);
            if (surface?.roughness) shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${surface.roughness}`);
            shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vExposureWorld;\nvarying vec3 vExposureNormal;')
              .replace('#include <lights_fragment_begin>', `vec3 naturalVisibility = nightExposureAt(vExposureWorld + normalize(vExposureNormal) * 0.35);\n${THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n directLight.color *= nightMoonFactor(naturalVisibility.g);' + (cellar ? '\n directLight.color *= cellarDaylight(vExposureWorld);' : ''))}`)
              .replace('#include <lights_fragment_end>', `
                #if defined(RE_IndirectDiffuse)
                  irradiance *= nightSkyFactor(naturalVisibility.r);
                  iblIrradiance *= nightSkyFactor(naturalVisibility.r);
                  ${extension?.indirect ?? ''}
                  ${cellar ? `// Underground the lamps take the sky's place, and under the well a little of the sky comes too.
                  float cellarHere = cellarShare(vExposureWorld);
                  irradiance = mix(irradiance, cellarLamps(vExposureWorld, normalize(vExposureNormal)) + irradiance * 0.5 * cellarDaylight(vExposureWorld), cellarHere) + cellarHallLamps(vExposureWorld, normalize(vExposureNormal)); iblIrradiance *= 1.0 - cellarHere;` : ''}
                #endif
                #if defined(RE_IndirectSpecular)
                  radiance *= nightSkyFactor(naturalVisibility.r); clearcoatRadiance *= nightSkyFactor(naturalVisibility.r);
                  ${extension?.specular ?? ''}
                  ${cellar ? `float cellarShine = cellarShare(vExposureWorld); vec3 cellarGlow = cellarLamps(vExposureWorld, vec3(0.0, 1.0, 0.0)) * 0.16;
                  radiance = mix(radiance, cellarGlow, cellarShine); clearcoatRadiance = mix(clearcoatRadiance, cellarGlow, cellarShine);` : ''}
                #endif
                #include <lights_fragment_end>`);
            if (extension) shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', '')
              .replace('#include <tonemapping_fragment>', `${extension.fog}\n#include <tonemapping_fragment>`);
          }
        };
        // A recreated controller must bind its own uniforms even if this material already cached an older program:
        // three only asks a material for its uniforms when the material meets a key it has not had before. So the
        // key counts how often this material has been patched. A district's materials are new with the district,
        // which leaves their key the same from one game to the next, and the program they link is found again.
        const turn = (patchTurns.get(m) ?? 0) + 1; patchTurns.set(m, turn);
        // A person's program differs from a wall's with the same parameters: the key says which it is.
        m.customProgramCacheKey = function() { return key.call(this) + '|natural-night-exposure:' + turn + (figure ? '|figure' : '') + (cellar ? '|cellar' : ''); }; m.needsUpdate = true;
      }
      object.children.forEach(visit);
    }
    visit(scene);
  }
  scan();
  return {
    field, blockers, bounds, blockerCount: blockers.length, scanMaterials: scan,
    /** Whether the daytime channel is baked, and the main-thread time its steps took in all. */
    get dayReady() { return dayReady; }, get dayBakeMs() { return dayBakeMs; },
    /** Completes the daytime bake at once (review pages and tests), with no fade. */
    finishDay() {
      if (dayReady || !dayBake) return; const start = performance.now();
      while (!dayBake(1000)) { /* bounded steps until done */ }
      dayBakeMs += performance.now() - start; dayReady = true; dayFade = 1; texture.needsUpdate = true;
      uniforms.nightExposureDay.value = dayTarget;
    },
    /** `day` is the look's daytime indirect strength; it applies once the bake is done, eased in over 1.5 s. */
    update(amount: number, moon: Direction, dt: number, day = 0) {
      uniforms.nightExposureAmount.value = amount;
      if (!dayReady && dayBake) {
        const start = performance.now(); dayReady = dayBake(DAY_BAKE_BUDGET_MS); dayBakeMs += performance.now() - start;
        if (dayReady) texture.needsUpdate = true;
      }
      if (dayReady) dayFade = Math.min(1, dayFade + Math.max(0, dt) / 1.5);
      dayTarget = day; uniforms.nightExposureDay.value = extension ? day * dayFade : 0;
      if (amount > 0 && !lastMoon) {
        field.updateMoon(moon); texture.needsUpdate = true; lastMoon = { ...moon };
      } else if (amount > 0 && lastMoon && !pending && moon.x*lastMoon.x+moon.y*lastMoon.y+moon.z*lastMoon.z < .996) {
        pendingMoon = { ...moon }; pending = field.prepareMoon(pendingMoon);
      }
      // Moving moonlight is rebuilt in bounded batches, then uploaded atomically; no periodic full-bake frame hitch.
      if (pending?.()) { texture.needsUpdate = true; pending = null; lastMoon = pendingMoon; }
      if ((rescan -= dt) <= 0) { rescan = .5; scan(); }
    },
    sample: field.sample,
    dispose() { for (const [m, original] of patched) { m.onBeforeCompile = original.compile; m.customProgramCacheKey = original.key; m.needsUpdate = true; } texture.dispose(); patched.clear(); },
  };
}
