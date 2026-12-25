/**
 * The three.js half of what the HDB towns share at street level (heartland-streets.ts is the data half): their own
 * ground, cut back to the kerb, kept quick to build and to shoot at.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { flatGeometry, meshTriangles, subdivide } from './kerbed-ground';
import { CROSSING, type KerbedStreets } from './kerbed-streets';
import { accelerateMeshRaycast } from './mesh-raycast';
import { boundedRaycast } from './ray-bounds-tree';

/**
 * Rays find a mesh through a triangle broadphase built the first time one comes near, as the street ground's own
 * dense ground does: a district's grass or paving cut back to the kerb is tens of thousands of triangles, and a ray
 * tried against each of them in turn is what made a build slow. Gives the undo, for the world's dispose.
 */
export function lazyRaycast(mesh: THREE.Mesh, leaf?: number) {
  const own = mesh.raycast; let built: (() => void) | undefined;
  mesh.raycast = boundedRaycast((raycaster, hits) => { mesh.raycast = own; built = accelerateMeshRaycast(mesh, leaf); mesh.raycast(raycaster, hits); });
  return () => built?.();
}

/**
 * A flat piece of a district's own ground cut back to the kerb, for a district whose street ground is laid on its
 * own heights (`base`) while most of its flat ground lies off them: only what is near a crossing is draped, cut fine
 * and laid on the dropped kerbs; the rest is cut back to the kerb flat, as it was laid, and not cut into the small
 * pieces a slope would need.
 */
export function offRoadByCrossings(offRoad: (name: string, geometry: THREE.BufferGeometry, drape?: boolean) => THREE.BufferGeometry,
  streets: KerbedStreets, name: string, geometry: THREE.BufferGeometry) {
  const { triangles, heights } = meshTriangles(geometry); geometry.dispose();
  const boxes = streets.crossings.map(c => { const r = Math.hypot(CROSSING.half + CROSSING.flare, c.half + CROSSING.reach) + 2; return [c.x - r, c.z - r, c.x + r, c.z + r] as const; });
  const near: number[] = [], nearHeights: number[] = [], far: number[] = [], farHeights: number[] = [];
  for (let t = 0; t < heights.length; t++) {
    // A sheet's own triangles can span the district; in pieces of forty metres only those by a crossing are draped.
    const pieces = subdivide(triangles.slice(t * 6, t * 6 + 6), 40);
    for (let p = 0; p < pieces.length; p += 6) {
      const xs = [pieces[p], pieces[p + 2], pieces[p + 4]], zs = [pieces[p + 1], pieces[p + 3], pieces[p + 5]];
      const by = boxes.some(([x0, z0, x1, z1]) => Math.max(...xs) > x0 && Math.min(...xs) < x1 && Math.max(...zs) > z0 && Math.min(...zs) < z1);
      (by ? near : far).push(...pieces.slice(p, p + 6)); (by ? nearHeights : farHeights).push(heights[t]);
    }
  }
  const parts = [
    ...far.length ? [offRoad(`${name}-far`, flatGeometry(far, t => farHeights[t]), false)] : [],
    ...near.length ? [offRoad(`${name}-near`, flatGeometry(near, t => nearHeights[t]), true)] : [],
  ];
  if (parts.length === 1) return parts[0];
  const merged = mergeGeometries(parts, false)!; parts.forEach(part => part.dispose());
  return merged;
}
