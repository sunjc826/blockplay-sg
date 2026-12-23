import { takeAllSteps } from './district-standby';
import * as THREE from 'three';
import { isWaterObject } from './water';
import { navalWaterRouteClear, type NavalLandingSite } from './naval-landing-sites';
import type { RegionBounds } from './region-collision';
import type { createVerticalMovement } from './vertical-movement';

/** Validate authored lanes against the built scene, including its real water and dry support. */
export function validatedNavalSites(...of: Parameters<typeof navalSiteSteps>) { return takeAllSteps(navalSiteSteps(...of)); }
/** `validatedNavalSites`, able to stop between landings. */
export function* navalSiteSteps(scene: THREE.Scene, sites: readonly NavalLandingSite[], bounds: RegionBounds, movement: ReturnType<typeof createVerticalMovement>) {
  scene.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  const box = new THREE.Box3(), at = new THREE.Matrix4();
  const reached = (site: NavalLandingSite) => {
    // Only what stands over or under the lane can be met: the rays are many, and the rest of the district is not.
    const { entry, berth } = site, near = new THREE.Box3(
      new THREE.Vector3(Math.min(entry.x, berth.x) - 2, -Infinity, Math.min(entry.z, berth.z) - 4.5), new THREE.Vector3(Math.max(entry.x, berth.x) + 2, Infinity, Math.max(entry.z, berth.z) + 4.5));
    const lane: THREE.Object3D[] = [];
    scene.traverse(object => {
      if (!(object instanceof THREE.Mesh) || object.userData.fpsEffect) return;
      const { geometry } = object; if (!geometry.boundingBox) geometry.computeBoundingBox();
      if (!(object instanceof THREE.InstancedMesh)) { if (box.copy(geometry.boundingBox!).applyMatrix4(object.matrixWorld).intersectsBox(near)) lane.push(object); return; }
      // Of a row of palms, those over the lane, each as a mesh of its own.
      for (let i = 0; i < object.count; i++) {
        object.getMatrixAt(i, at); at.premultiply(object.matrixWorld);
        if (!box.copy(geometry.boundingBox!).applyMatrix4(at).intersectsBox(near)) continue;
        const one = new THREE.Mesh(geometry, object.material); one.matrixWorld.copy(at); one.userData = object.userData; one.name = object.name; lane.push(one);
      }
    });
    const wet = navalWaterRouteClear(site, (x, z, radius) => {
      for (const dx of [-radius, 0, radius]) for (const dz of [-4.1, 0, 4.1]) {
        ray.set(new THREE.Vector3(x + dx, 30, z + dz), down); ray.far = 35;
        const first = ray.intersectObjects(lane, false)[0];
        if (!first || !isWaterObject(first.object) || Math.abs(first.point.y - site.waterY) > .1) return true;
      }
      return false;
    });
    if (!wet) return false;
    for (let i = 0; i <= 44; i++) {
      const x = site.ramp.to.x + (site.rally.x - site.ramp.to.x) * i / 44, z = site.ramp.to.z + (site.rally.z - site.ramp.to.z) * i / 44;
      if (x - .5 < bounds.minX || x + .5 > bounds.maxX || z - .5 < bounds.minZ || z + .5 > bounds.maxZ) return false;
      const y = movement.supportHeight(x, z, .7, .4, 1.8);
      if (y === null || y > .35 || !movement.canOccupy(x, y, z, .5, 1.8)) return false;
    }
    return true;
  };
  const open: NavalLandingSite[] = [];
  for (const site of sites) { yield 'naval landing'; if (reached(site)) open.push(site); }
  return open;
}
