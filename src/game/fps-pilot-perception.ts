import * as THREE from 'three';
import type { PilotContact } from './fps-pilot';
import { updateVisibleMatrixWorld } from './visible-matrices';

/** Trusted sensor adapter. Private geometry ends here; controllers receive angles only. */
export interface PilotSubject { id: string; root: THREE.Object3D; points: THREE.Vector3[]; radius: number }
const belongsTo = (object: THREE.Object3D, root: THREE.Object3D) => {
  for (let node: THREE.Object3D | null = object; node; node = node.parent) if (node === root) return true;
  return false;
};
export function visiblePilotContacts(camera: THREE.PerspectiveCamera, scene: THREE.Scene, subjects: readonly PilotSubject[], screenBlocked: (point: THREE.Vector2) => boolean = () => false, covered?: PilotContact[]): PilotContact[] {
  const ray = new THREE.Raycaster(), projected = new THREE.Vector3(), local = new THREE.Vector3();
  const surfaces: THREE.Mesh[] = [];
  const collect = (node: THREE.Object3D) => {
    if (!node.visible || node.userData.fpsEffect) return;
    if (node instanceof THREE.Mesh) surfaces.push(node);
    node.children.forEach(collect);
  };
  // Only shown surfaces are tested, so only their matrices need be current.
  updateVisibleMatrixWorld(scene, true); camera.updateMatrixWorld(true); collect(scene);
  const contacts: PilotContact[] = [];
  for (const subject of subjects) {
    let behindCover: PilotContact | undefined;
    for (const point of subject.points) {
      projected.copy(point).project(camera);
      if (projected.z < -1 || projected.z > 1 || Math.abs(projected.x) > .97 || Math.abs(projected.y) > .97 || screenBlocked(new THREE.Vector2(projected.x, projected.y))) continue;
      local.copy(point).sub(camera.position); const distance = local.length();
      if (distance > 125 || distance < .1) continue;
      ray.set(camera.position, local.normalize()); ray.far = distance + subject.radius;
      const hit = ray.intersectObjects(surfaces, false)[0];
      if (!hit) continue;
      const visible = belongsTo(hit.object, subject.root);
      if (!visible && (!covered || behindCover || hit.distance >= distance)) continue;
      local.copy(point).applyMatrix4(camera.matrixWorldInverse);
      const contact = { id: subject.id, yawError: Math.atan2(-local.x, -local.z), pitchError: Math.atan2(local.y, Math.hypot(local.x, local.z)), angularRadius: Math.atan(subject.radius / distance), distance };
      if (!visible) { behindCover = contact; continue; }
      contacts.push(contact);
      behindCover = undefined;
      break;
    }
    if (behindCover) covered?.push(behindCover);
  }
  return contacts;
}
