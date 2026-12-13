import * as THREE from 'three';
import { boundedRaycast } from './ray-bounds-tree';

/**
 * A big static mesh made by merging many small pieces (a row of shopfronts, say) is one object to the scene's ray
 * index, so every shot and every bot's line of sight near it tests each of its thousands of triangles. This sorts the
 * mesh's triangles into a tree of boxes once, and from then on a ray tests only the triangles in the boxes it passes
 * through. Hits are found by three's own `Mesh.raycast` on a slice of the same geometry, so they are the same hits.
 *
 * The mesh's index buffer is reordered (and created if it had none); nothing else about it changes. Only for a mesh
 * whose geometry never changes afterwards, with one material and no groups.
 */
const LEAF = 24;
const sphere = new THREE.Sphere(), inverse = new THREE.Matrix4(), local = new THREE.Ray(), end = new THREE.Vector3(), found: THREE.Intersection[] = [];
let stack = new Int32Array(64);

export function accelerateTriangleRaycast(mesh: THREE.Mesh) {
  const geometry = mesh.geometry, position = geometry.getAttribute('position') as THREE.BufferAttribute;
  if (!position || Array.isArray(mesh.material) || geometry.groups.length || mesh.raycast !== THREE.Mesh.prototype.raycast) return false;
  if (!geometry.index) geometry.setIndex(Array.from({ length: position.count }, (_, i) => i));
  const index = geometry.index!, count = Math.floor(index.count / 3);
  if (count <= LEAF * 2) return false;
  // Each triangle's box and centre, in the mesh's own space.
  const low = new Float32Array(count * 3), high = new Float32Array(count * 3), centres = new Float32Array(count * 3);
  for (let t = 0; t < count; t++) for (let axis = 0; axis < 3; axis++) {
    let lo = Infinity, hi = -Infinity;
    for (let corner = 0; corner < 3; corner++) { const v = position.getComponent(index.getX(t * 3 + corner), axis); lo = Math.min(lo, v); hi = Math.max(hi, v); }
    low[t * 3 + axis] = lo; high[t * 3 + axis] = hi; centres[t * 3 + axis] = (lo + hi) / 2;
  }
  const order = new Uint32Array(count).map((_, i) => i), nodes = 2 * Math.ceil(count / (LEAF / 2)) + 1;
  const bounds = new Float32Array(nodes * 6), first = new Int32Array(nodes), size = new Int32Array(nodes);
  let used = 0;
  // Depth-first: a branch's left child is the next node, and `size` holds its right child. A leaf holds `size` triangles from `first`.
  const build = (start: number, stop: number): number => {
    const node = used++, b = node * 6;
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], spread = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = start; i < stop; i++) for (let axis = 0; axis < 3; axis++) {
      const t = order[i] * 3 + axis;
      box[axis] = Math.min(box[axis], low[t]); box[axis + 3] = Math.max(box[axis + 3], high[t]);
      spread[axis] = Math.min(spread[axis], centres[t]); spread[axis + 3] = Math.max(spread[axis + 3], centres[t]);
    }
    // A hair of padding, so a ray lying in a flat face's plane still counts as touching its box.
    for (let axis = 0; axis < 3; axis++) { bounds[b + axis] = box[axis] - 1e-4; bounds[b + axis + 3] = box[axis + 3] + 1e-4; }
    if (stop - start <= LEAF) { first[node] = start; size[node] = stop - start; return node; }
    const widths = [spread[3] - spread[0], spread[4] - spread[1], spread[5] - spread[2]], axis = widths.indexOf(Math.max(...widths));
    order.subarray(start, stop).sort((a, c) => centres[a * 3 + axis] - centres[c * 3 + axis]);
    const middle = (start + stop) >> 1;
    build(start, middle);
    first[node] = -1; size[node] = build(middle, stop);
    return node;
  };
  build(0, count);
  // Lay the triangles out in tree order, so a leaf is one run of the index buffer.
  const sorted = new (index.array.constructor as Uint32ArrayConstructor)(count * 3);
  for (let i = 0; i < count; i++) for (let corner = 0; corner < 3; corner++) sorted[i * 3 + corner] = index.getX(order[i] * 3 + corner);
  (index.array as Uint32Array).set(sorted); index.needsUpdate = true;
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  // The same vertices and index, seen through a draw range: three's own raycast then tests one leaf at a time.
  const slice = new THREE.BufferGeometry();
  for (const name of Object.keys(geometry.attributes)) slice.setAttribute(name, geometry.attributes[name]);
  slice.setIndex(index); slice.boundingSphere = geometry.boundingSphere;
  const probe = new THREE.Mesh(slice, mesh.material);
  mesh.raycast = boundedRaycast(function (this: THREE.Mesh, raycaster: THREE.Raycaster, intersects: THREE.Intersection[]) {
    if (this.material === undefined) return;
    sphere.copy(geometry.boundingSphere!).applyMatrix4(this.matrixWorld);
    if (!raycaster.ray.intersectsSphere(sphere)) return;
    inverse.copy(this.matrixWorld).invert(); local.copy(raycaster.ray).applyMatrix4(inverse);
    const along = (distance: number) => Number.isFinite(distance) ? end.copy(raycaster.ray.direction).multiplyScalar(distance).add(raycaster.ray.origin).applyMatrix4(inverse).distanceTo(local.origin) : Infinity;
    const near = along(raycaster.near), far = along(raycaster.far);
    const ox = local.origin.x, oy = local.origin.y, oz = local.origin.z, ix = 1 / local.direction.x, iy = 1 / local.direction.y, iz = 1 / local.direction.z;
    probe.material = this.material as THREE.Material; probe.matrixWorld = this.matrixWorld;
    let top = 0; stack[top++] = 0;
    while (top) {
      const node = stack[--top], b = node * 6;
      // Slab test; NaN from 0 × Infinity (a ray lying in a face) counts as touching.
      let t0 = (bounds[b] - ox) * ix, t1 = (bounds[b + 3] - ox) * ix;
      let lo = Math.min(t0, t1), hi = Math.max(t0, t1);
      t0 = (bounds[b + 1] - oy) * iy; t1 = (bounds[b + 4] - oy) * iy;
      lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1));
      t0 = (bounds[b + 2] - oz) * iz; t1 = (bounds[b + 5] - oz) * iz;
      lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1));
      if (hi < lo || hi < near || lo > far) continue;
      if (first[node] < 0) {
        if (top + 2 > stack.length) { const grown = new Int32Array(stack.length * 2); grown.set(stack); stack = grown; }
        stack[top++] = size[node]; stack[top++] = node + 1;
        continue;
      }
      slice.setDrawRange(first[node] * 3, size[node] * 3);
      THREE.Mesh.prototype.raycast.call(probe, raycaster, found);
      for (const hit of found) { hit.object = this; intersects.push(hit); }
      found.length = 0;
    }
  });
  return true;
}
