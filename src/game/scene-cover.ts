import * as THREE from 'three';
import { isVisibleHit } from './fps-raycast';
import { createSceneRayIndex } from './scene-ray-index';
import { matrixEpoch } from './matrix-epoch';
import { throughCover } from './round-through';

/** Shared rendered cover for authority, sight, blasts and map audits. Movement
 * guard volumes deliberately do not participate: rays can pass between bars. */
export function createSceneCover(scene: THREE.Scene, ignore?: (node: THREE.Object3D) => boolean) {
  const ray = new THREE.Raycaster(), index = createSceneRayIndex();
  const origin = new THREE.Vector3(), direction = new THREE.Vector3();
  const surfaces: THREE.Mesh[] = [];
  let refreshedAt = -Infinity, validated = false, validatedEpoch = -1;
  const expire = () => { validated = false; };
  // Detached meshes can remain in the short-lived cache; never let them block.
  const attachedAndVisible = (mesh: THREE.Object3D) => {
    for (let node: THREE.Object3D | null = mesh; node; node = node.parent) {
      if (!node.visible) return false;
      if (node === scene) return true;
    }
    return false;
  };
  /** Not cover, with everything under it: actors, effects, vehicles, facility markers, structures that say so,
   * and whatever the renderer adds for itself and marks `coverApart`. A simulation on another thread holds its own
   * copy of the district without the renderer's additions, so anything that is cover must be in the district as built. */
  const apart = (node: THREE.Object3D) => !!(node.userData.arenaActorId || node.userData.fpsEffect || node.userData.vehicleKind || node.userData.coverApart || node.userData.facilityId ||
    node.userData.structureCover === 'external' || node.userData.structureCover === 'none' || ignore?.(node));
  /** Physical trace includes glazing; bullet and sight distances below omit it. */
  function trace(from: { x: number; y: number; z: number }, heading: { x: number; y: number; z: number }, range: number, includeFoliage = false, includeGlass = true) {
    direction.set(heading.x, heading.y, heading.z);
    if (!Number.isFinite(range) || range < 0 || ![from.x, from.y, from.z, ...direction].every(Number.isFinite) || direction.lengthSq() < 1e-8) return undefined;
    ready();
    ray.set(origin.set(from.x, from.y, from.z), direction.normalize()); ray.near = 0; ray.far = range;
    return index.nearestHit(ray, hit => isVisibleHit(hit, includeFoliage, includeGlass), attachedAndVisible);
  }
  /** Brings the index up to date with the scene, as cheaply as the last query allows. */
  function ready() {
    const now = performance.now();
    if (now - refreshedAt > 250) {
      refreshedAt = now; surfaces.length = 0;
      scene.updateMatrixWorld(true);
      // Retain hidden static meshes too; visibility can change between cache
      // refreshes and is checked at query time.
      const collect = (node: THREE.Object3D) => {
        if (apart(node)) return;
        if (node instanceof THREE.Mesh) surfaces.push(node);
        node.children.forEach(collect);
      };
      scene.children.forEach(collect);
      index.setObjects(surfaces); validated = false;
    }
    // Validating every mesh is the expensive part of a query. A world matrix only changes in
    // three's matrix updates, which move the epoch, so validate after one of those, and at least
    // once per run of code (a simulation step, a frame) for geometry or instance edits.
    if (!validated || validatedEpoch !== matrixEpoch()) {
      index.refresh(); validatedEpoch = matrixEpoch();
      if (!validated) { validated = true; queueMicrotask(expire); }
    }
  }
  /** How deep the cover a round has just met is, or null when an armour-piercing round stops in it (round-through.ts). */
  function through(from: { x: number; y: number; z: number }, heading: { x: number; y: number; z: number }) {
    ready(); direction.set(heading.x, heading.y, heading.z).normalize();
    ray.set(origin.set(from.x, from.y, from.z).addScaledVector(direction, -.05), direction); ray.near = 0; ray.far = 2;
    return throughCover(index.query(ray).filter(attachedAndVisible), from, heading, hit => isVisibleHit(hit));
  }
  /** Development aid: sight and bullet distances for each ray, and what the sight ray struck. */
  function probe(rays: readonly { origin: { x: number; y: number; z: number }; direction: { x: number; y: number; z: number }; range: number }[]) {
    const struck = (node: THREE.Object3D | undefined) => {
      if (!node) return '';
      const parts: string[] = [];
      for (let n: THREE.Object3D | null = node; n && n !== scene && parts.length < 5; n = n.parent) parts.push([n.name || n.type, ...Object.keys(n.userData).slice(0, 4)].join(':'));
      const at = node.getWorldPosition(new THREE.Vector3());
      const material = (node as THREE.Mesh).material as THREE.Material | undefined;
      return `${parts.join(' < ')} [${(node as THREE.Mesh).geometry?.type ?? ''} ${material?.name || material?.type || ''}] @${Math.round(at.x)},${Math.round(at.y)},${Math.round(at.z)}`;
    };
    // What stands as cover, by the scene's top-level parts: [meshes, of which shown]. A part only one copy
    // of a district holds shows here wherever the rays happened to go.
    const census: Record<string, [number, number]> = {};
    const shown = (node: THREE.Object3D) => { for (let n: THREE.Object3D | null = node; n; n = n.parent) if (!n.visible) return false; return true; };
    for (const part of scene.children) {
      // A part with no name is told apart by what it carries and what it is made of.
      let made = ''; if (!part.name && !(part instanceof THREE.Mesh)) part.traverse(node => { if (!made && node instanceof THREE.Mesh) made = node.geometry.type; });
      const key = part.name || `(${[part.type, ...Object.keys(part.userData), made].join(' ')})`;
      const count = (node: THREE.Object3D) => {
        if (apart(node)) return;
        if (node instanceof THREE.Mesh) { const entry = census[key] ??= [0, 0]; entry[0]++; if (shown(node)) entry[1]++; }
        node.children.forEach(count);
      };
      count(part);
    }
    return { census, sight: rays.map(ray => trace(ray.origin, ray.direction, ray.range, true, false)?.distance ?? ray.range), bullet: rays.map(ray => trace(ray.origin, ray.direction, ray.range, false, false)?.distance ?? ray.range),
      struck: rays.map(ray => struck(trace(ray.origin, ray.direction, ray.range, true, false)?.object)) };
  }
  return { trace, probe, through,
    distance: Object.assign((from: { x: number; y: number; z: number }, heading: { x: number; y: number; z: number }, range: number) => trace(from, heading, range, false, false)?.distance ?? range, { through }),
    sightDistance: (from: { x: number; y: number; z: number }, heading: { x: number; y: number; z: number }, range: number) => trace(from, heading, range, true, false)?.distance ?? range,
  };
}
