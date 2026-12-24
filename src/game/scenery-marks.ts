import type * as THREE from 'three';

/** Scenery past a district's edge: seen, and no part of cover or of what a shot meets. */
export function boundaryScenery<T extends THREE.Object3D>(object: T): T {
  object.userData.coverMetricIgnore = object.userData.boundaryScenery = true; object.raycast = () => {};
  return object;
}
