import * as THREE from 'three';

/**
 * three tests every triangle of a mesh whose box a ray passes through. A tree crown, a railing or a merged street front
 * has thousands, and a ray meets dozens of such things on its way, so one look down a street or one bird asking where it
 * may sit took milliseconds. Here any shape of more than `SMALLEST` triangles keeps them in halves of halves, and a ray
 * is tried only on those in the boxes it passes through.
 *
 * It stands under three's own `Mesh.raycast`, so everything that casts a ray gets it: meshes, each tree of an instanced
 * batch, the simulation's copy of a district. The tree belongs to the geometry, and so is shared by everything of that
 * shape. The triangles are still tried by three, in the order it would have tried them, so the hits are the same hits.
 *
 * A branch is divided when a ray first reaches it, so nothing is paid for what nobody looks at. A shape whose points
 * change is divided again; one that keeps changing is left to three, as are figures (their points move with their bones).
 */
export const SMALLEST = 64;
const LEAF = 12, MOST_CHANGES = 3;
type Position = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
interface Branch { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; start: number; end: number; left?: Branch; right?: Branch }
interface Shape { position: Position; version: number; index: THREE.BufferAttribute | null; indexVersion: number; order: Uint32Array; root: Branch; changes: number }
const shapes = new WeakMap<THREE.BufferGeometry, Shape>();
const version = (attribute: Position) => attribute instanceof THREE.InterleavedBufferAttribute ? attribute.data.version : attribute.version;

const vertex = (shape: Shape, triangle: number, corner: number) => shape.index ? shape.index.getX(triangle * 3 + corner) : triangle * 3 + corner;
function branch(shape: Shape, start: number, end: number): Branch {
  const { position, order } = shape; let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let i = start; i < end; i++) for (let corner = 0; corner < 3; corner++) {
    const v = vertex(shape, order[i], corner), x = position.getX(v), y = position.getY(v), z = position.getZ(v);
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
  }
  // A hair of room, so that a ray in the plane of a flat face, or through its very edge, still counts as touching its box.
  const room = 1e-6 * Math.max(1, Math.abs(x0), Math.abs(y0), Math.abs(z0), Math.abs(x1), Math.abs(y1), Math.abs(z1));
  return { x0: x0 - room, y0: y0 - room, z0: z0 - room, x1: x1 + room, y1: y1 + room, z1: z1 + room, start, end };
}
let keys = new Float64Array(1024);
/** Gives a branch its halves: which half a triangle belongs to matters, not the order within it. */
function divide(shape: Shape, at: Branch) {
  const { position, order } = shape, { start, end } = at, x = at.x1 - at.x0, y = at.y1 - at.y0, z = at.z1 - at.z0, axis = x >= y && x >= z ? 0 : y >= z ? 1 : 2, count = end - start;
  if (keys.length < count) keys = new Float64Array(count * 2);
  for (let i = 0; i < count; i++) {
    let least = Infinity, most = -Infinity;
    for (let corner = 0; corner < 3; corner++) { const v = position.getComponent(vertex(shape, order[start + i], corner), axis); if (v < least) least = v; if (v > most) most = v; }
    keys[i] = least + most;
  }
  const half = count >> 1;
  for (let low = 0, high = count - 1; low < high;) {
    const pivot = keys[(low + high) >> 1]; let i = low, j = high;
    while (i <= j) {
      while (keys[i] < pivot) i++; while (keys[j] > pivot) j--;
      if (i <= j) { const key = keys[i], triangle = order[start + i]; keys[i] = keys[j]; order[start + i] = order[start + j]; keys[j] = key; order[start + j] = triangle; i++; j--; }
    }
    if (half <= j) high = j; else if (half >= i) low = i; else break;
  }
  at.left = branch(shape, start, start + half); at.right = branch(shape, start + half, end);
}
/** The shape's tree, or nothing where three had better try every triangle itself. */
function shapeOf(geometry: THREE.BufferGeometry): Shape | undefined {
  const position = geometry.getAttribute('position') as Position | undefined, index = geometry.index; if (!position) return;
  const known = shapes.get(geometry), now = version(position), indexNow = index ? index.version : 0;
  if (known && known.position === position && known.version === now && known.index === index && known.indexVersion === indexNow) return known.changes > MOST_CHANGES ? undefined : known;
  const count = Math.floor((index ? index.count : position.count) / 3); if (count <= SMALLEST) return;
  const shape: Shape = { position, version: now, index, indexVersion: indexNow, order: new Uint32Array(0), root: undefined!, changes: known ? known.changes + 1 : 0 };
  shapes.set(geometry, shape); if (shape.changes > MOST_CHANGES) return;
  shape.order = new Uint32Array(count); for (let i = 0; i < count; i++) shape.order[i] = i;
  // A corner that is no number at all gives a box nothing can be found in, so such a shape is not divided.
  shape.root = branch(shape, 0, count); if (!Number.isFinite(shape.root.x1 - shape.root.x0 + shape.root.y1 - shape.root.y0 + shape.root.z1 - shape.root.z0)) { shape.changes = MOST_CHANGES + 1; return; }
  return shape;
}

type Native = (this: THREE.Mesh, raycaster: THREE.Raycaster, intersects: THREE.Intersection[], local: THREE.Ray) => void;
const across = new THREE.Vector3(), stack: Branch[] = [];
let met = new Uint32Array(256);
function lookUp(this: THREE.Mesh, native: Native, raycaster: THREE.Raycaster, intersects: THREE.Intersection[], local: THREE.Ray) {
  const { geometry } = this, range = geometry.drawRange;
  const shape = Array.isArray(this.material) || (this as THREE.SkinnedMesh).isSkinnedMesh || this.morphTargetInfluences?.length || range.start !== 0 || range.count !== Infinity ? undefined : shapeOf(geometry);
  if (!shape) { native.call(this, raycaster, intersects, local); return; }
  // Metres in the world to one along the ray in the mesh's own space.
  const { origin, direction } = local, e = this.matrixWorld.elements;
  const metres = across.set(e[0] * direction.x + e[4] * direction.y + e[8] * direction.z, e[1] * direction.x + e[5] * direction.y + e[9] * direction.z, e[2] * direction.x + e[6] * direction.y + e[10] * direction.z).length();
  if (!(metres > 0)) { native.call(this, raycaster, intersects, local); return; }
  const near = raycaster.near / metres * (1 - 1e-6) - 1e-6, far = raycaster.far / metres * (1 + 1e-6) + 1e-6;
  const ox = origin.x, oy = origin.y, oz = origin.z, ix = 1 / direction.x, iy = 1 / direction.y, iz = 1 / direction.z;
  let count = 0; stack.length = 0; stack.push(shape.root);
  while (stack.length) {
    const at = stack.pop()!;
    // Slab test; what is no number, from 0 × Infinity (a ray lying in a face), counts as touching.
    let a = (at.x0 - ox) * ix, b = (at.x1 - ox) * ix, enter = Math.min(a, b), leave = Math.max(a, b);
    a = (at.y0 - oy) * iy; b = (at.y1 - oy) * iy; enter = Math.max(enter, Math.min(a, b)); leave = Math.min(leave, Math.max(a, b));
    a = (at.z0 - oz) * iz; b = (at.z1 - oz) * iz; enter = Math.max(enter, Math.min(a, b)); leave = Math.min(leave, Math.max(a, b));
    if (leave < enter || leave < near || enter > far) continue;
    const size = at.end - at.start;
    if (size > LEAF) { if (!at.left) divide(shape, at); stack.push(at.left!, at.right!); continue; }
    if (count + size > met.length) { const grown = new Uint32Array(met.length * 2); grown.set(met); met = grown; }
    for (let i = at.start; i < at.end; i++) met[count++] = shape.order[i];
  }
  if (!count) return;
  const triangles = met.subarray(0, count).sort();
  // three tries what the draw range shows it. Neighbours go together.
  try {
    for (let i = 0; i < count;) {
      let next = i + 1; while (next < count && triangles[next] === triangles[next - 1] + 1) next++;
      range.start = triangles[i] * 3; range.count = (next - i) * 3; native.call(this, raycaster, intersects, local); i = next;
    }
  } finally { range.start = 0; range.count = Infinity; }
}

const patched = Symbol.for('blockplay.shapeRaycast');
const proto = THREE.Mesh.prototype as unknown as { _computeIntersections?: Native; [patched]?: Native };
if (!proto[patched] && proto._computeIntersections) {
  const native = proto[patched] = proto._computeIntersections;
  proto._computeIntersections = function (raycaster, intersects, local) { lookUp.call(this, native, raycaster, intersects, local); };
}
/** For tests: three's own search, every triangle of it. */
export function withEveryTriangle<T>(run: () => T): T {
  const mine = proto._computeIntersections; proto._computeIntersections = proto[patched];
  try { return run(); } finally { proto._computeIntersections = mine; }
}
