import type { Object3D } from 'three';
import type { TraversalObstacle } from './vertical-routes';

/** Movement volume for a scene-root unit box, after the builder has snapped its size and set its yaw. */
export function walkableBox(mesh: Object3D, minY = 0): TraversalObstacle {
  const { x, y, z } = mesh.position;
  const halfX = mesh.scale.x / 2, halfZ = mesh.scale.z / 2;
  const top = { minY, maxY: y + mesh.scale.y / 2, supportsTop: true };
  if (!mesh.rotation.y) return { minX: x - halfX, maxX: x + halfX, minZ: z - halfZ, maxZ: z + halfZ, ...top };

  const c = Math.cos(mesh.rotation.y), s = Math.sin(mesh.rotation.y);
  const footprint = [[-halfX, -halfZ], [halfX, -halfZ], [halfX, halfZ], [-halfX, halfZ]].map(([dx, dz]) =>
    ({ x: x + c * dx + s * dz, z: z - s * dx + c * dz }));
  return { minX: Math.min(...footprint.map(p => p.x)), maxX: Math.max(...footprint.map(p => p.x)),
    minZ: Math.min(...footprint.map(p => p.z)), maxZ: Math.max(...footprint.map(p => p.z)), footprint, ...top };
}
