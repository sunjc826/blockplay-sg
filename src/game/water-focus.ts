import * as THREE from 'three';
import { waterSurfaceLevel, type WaterMaterial } from './water';

/**
 * Which water the player is at. A district has a sea and a pond, or a strait
 * and a canal, but there is one mirror, one wave simulation and one set of
 * caustics, and each belongs to one surface. They go to the water in view that
 * fills most of the picture, and move with the player from one to the next.
 */
export interface WaterBody {
  material: WaterMaterial;
  height: number;
  area: number;
  meshes: THREE.Mesh[];
  /** minX, minZ, maxX, maxZ of the surface. */
  bounds: THREE.Vector4;
  /** World x,z triangles of each mesh's upward faces. */
  faces: Float32Array[];
}
export const WATER_FOCUS = {
  /** Square metres: a basin smaller than this is never worth a mirror. */
  smallest: 12,
  /** From this area on, water keeps its mirror at any distance. A smaller pool loses it `reach` times its own width away. */
  open: 400, reach: 6,
  /** How much better another water must be before the effects move to it, so that they do not flicker between two. */
  hold: 1.3,
  /** Metres walked before the distances are measured again. */
  step: .5,
};

interface Candidate extends WaterBody { distance: number }

const shown = (object: THREE.Object3D | null) => { for (; object; object = object.parent) if (!object.visible) return false; return true; };

/** Metres over the ground from a point to the nearest of these x,z triangles; zero inside one. */
export function distanceToFaces(faces: Float32Array, x: number, z: number) {
  let best = Infinity;
  for (let i = 0; i < faces.length; i += 6) {
    let left = false, right = false;
    for (let e = 0; e < 6; e += 2) {
      const ax = faces[i + e], az = faces[i + e + 1], dx = faces[i + (e + 2) % 6] - ax, dz = faces[i + (e + 3) % 6] - az;
      const side = dx * (z - az) - dz * (x - ax); if (side > 0) left = true; else if (side < 0) right = true;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2);
    }
    if (!(left && right)) return 0;
  }
  return Math.sqrt(best);
}

export function createWaterFocus(scene: THREE.Scene, camera: THREE.Camera) {
  const bodies: Candidate[] = [];
  scene.traverse(object => {
    if (!(object instanceof THREE.Mesh) || Array.isArray(object.material) || object.userData.fpsEffect) return;
    const material = object.material as WaterMaterial;
    // Falling water has no level surface to mirror anything in.
    if (typeof material.userData.setLighting !== 'function' || !material.uniforms?.uReflectionReady || material.uniforms.uFalls.value) return;
    const level = waterSurfaceLevel(object); if (!level.area) return;
    // A district's slabs are one lake in several meshes. A water with a mesh of its own keeps its own bounds: its waves turn back at them.
    const joined = material.userData.slabs && bodies.find(body => body.material === material && Math.abs(body.height - level.height) < .02);
    if (joined) {
      joined.area += level.area; joined.meshes.push(object); joined.faces.push(level.faces);
      const a = joined.bounds, b = level.bounds; a.set(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.max(a.z, b.z), Math.max(a.w, b.w));
    } else bodies.push({ material, height: level.height, area: level.area, meshes: [object], bounds: level.bounds.clone(), faces: [level.faces], distance: Infinity });
  });
  for (let i = bodies.length - 1; i >= 0; i--) if (bodies[i].area < WATER_FOCUS.smallest) bodies.splice(i, 1);
  const eye = new THREE.Vector3(), measured = new THREE.Vector3(Infinity, 0, 0), frustum = new THREE.Frustum(), matrix = new THREE.Matrix4();
  let current: Candidate | undefined;
  const score = (body: Candidate) => {
    if (eye.y <= body.height + .05) return 0;
    const distance = Math.hypot(body.distance, eye.y - body.height), area = Math.min(body.area, WATER_FOCUS.open);
    if (body.area < WATER_FOCUS.open && distance > Math.sqrt(area) * WATER_FOCUS.reach) return 0;
    return body.meshes.some(mesh => shown(mesh) && frustum.intersectsObject(mesh)) ? area / (distance + 4) ** 2 : 0;
  };
  return {
    bodies: bodies as readonly WaterBody[],
    /** The water that has the effects this frame; none when no water is in view or the eye is below it. */
    get current(): WaterBody | undefined { return current; },
    /** Once a frame, before the water's passes. */
    update() {
      if (!bodies.length) return;
      camera.getWorldPosition(eye);
      if (eye.distanceToSquared(measured) > WATER_FOCUS.step ** 2) {
        measured.copy(eye);
        for (const body of bodies) body.distance = Math.min(...body.faces.map(faces => distanceToFaces(faces, eye.x, eye.z)));
      }
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      let best: Candidate | undefined, most = 0;
      for (const body of bodies) { const value = score(body) * (body === current ? WATER_FOCUS.hold : 1); if (value > most) { most = value; best = body; } }
      current = best;
    },
  };
}
export type WaterFocus = ReturnType<typeof createWaterFocus>;
