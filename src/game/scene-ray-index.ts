import * as THREE from 'three';
import { createRayBoundsTree, hasBoundedRaycast, padRayBounds } from './ray-bounds-tree';

type Position = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
const version = (attribute: Position) => !attribute ? -1 : attribute instanceof THREE.InterleavedBufferAttribute ? attribute.data.version : attribute.version;
const usage = (attribute: Position) => attribute instanceof THREE.InterleavedBufferAttribute ? attribute.data.usage : attribute.usage;
/** Each buffer's own bounds as last measured, for every index over the same scene. */
const measured = new WeakMap<Position, { version: number; box: THREE.Box3 }>();
function boundsOf(position: Position) {
  let known = measured.get(position);
  if (!known || known.version !== version(position)) measured.set(position, known = { version: version(position), box: new THREE.Box3().setFromBufferAttribute(position as THREE.BufferAttribute) });
  return known.box;
}
/** Measures a scene's buffers a few at a time, so that the first index over it does not measure them all at once. */
export function* measureSceneSteps(scene: THREE.Object3D) {
  const meshes: THREE.Mesh[] = []; let vertices = 0;
  scene.traverse(object => { if (object instanceof THREE.Mesh && object.geometry.getAttribute('position')) meshes.push(object); });
  for (const { geometry } of meshes) {
    const position = geometry.getAttribute('position'); if (measured.get(position)?.version === version(position)) continue;
    boundsOf(position); if ((vertices += position.count) > 40_000) { vertices = 0; yield 'bounds'; }
  }
}
interface Entry {
  mesh: THREE.Mesh; order: number; box: THREE.Box3; local: THREE.Box3; matrix: THREE.Matrix4;
  geometry: THREE.BufferGeometry; position: Position; positionVersion: number;
  instances?: THREE.InstancedBufferAttribute; instanceVersion?: number; count?: number;
  indexed: boolean; raycast: THREE.Mesh['raycast'];
}
function indexable(mesh: THREE.Mesh) {
  const position = mesh.geometry.getAttribute('position');
  return mesh.children.length === 0 && !(mesh as THREE.SkinnedMesh).isSkinnedMesh
    && !mesh.morphTargetInfluences?.length && !mesh.geometry.morphAttributes.position?.length
    && position && usage(position) === THREE.StaticDrawUsage && hasBoundedRaycast(mesh);
}

/** Index scene-cover meshes above their existing triangle/instance accelerators.
 * World matrices are read, never advanced here: rendering/scene refresh owns them.
 * Moving bounds are refitted for every query, never cached as a clear-path answer.
 */
export function createSceneRayIndex() {
  let entries: Entry[] = [], tree = createRayBoundsTree<Entry>([]);
  const selected: Entry[] = [], always: Entry[] = [], changed: Entry[] = [], result: THREE.Object3D[] = [];
  const instanceMatrix = new THREE.Matrix4(), instanceBox = new THREE.Box3();
  const bounds = (entry: Entry) => {
    const { mesh } = entry, position = mesh.geometry.getAttribute('position');
    entry.geometry = mesh.geometry; entry.position = position; entry.positionVersion = version(position);
    // Compute private bounds rather than modifying native raycast bounding boxes.
    entry.local.copy(boundsOf(position));
    const instanced = mesh as THREE.InstancedMesh;
    entry.instances = instanced.isInstancedMesh ? instanced.instanceMatrix : undefined;
    entry.instanceVersion = entry.instances?.version; entry.count = instanced.isInstancedMesh ? instanced.count : undefined;
    if (instanced.isInstancedMesh) {
      instanceBox.copy(entry.local); entry.local.makeEmpty();
      const transformed = new THREE.Box3();
      for (let i = 0; i < instanced.count; i++) {
        instanced.getMatrixAt(i, instanceMatrix);
        entry.local.union(transformed.copy(instanceBox).applyMatrix4(instanceMatrix));
      }
    }
    entry.matrix.copy(mesh.matrixWorld);
    padRayBounds(entry.box.copy(entry.local).applyMatrix4(entry.matrix));
  };
  /** Returns whether this entry's spatial bounds changed. */
  function refreshEntry(entry: Entry) {
    if (!entry.indexed) return false;
    const { mesh } = entry;
    const position = mesh.geometry.getAttribute('position'), instanced = mesh as THREE.InstancedMesh;
    const geometryChanged = entry.geometry !== mesh.geometry || entry.position !== position || entry.positionVersion !== version(position);
    // Revalidate custom accelerators when their source or callback changes.
    if (!position || mesh.children.length || mesh.morphTargetInfluences?.length || mesh.geometry.morphAttributes.position?.length
      || usage(position) !== THREE.StaticDrawUsage || ((geometryChanged || entry.raycast !== mesh.raycast) && !indexable(mesh))) {
      entry.indexed = false; entry.box.makeEmpty(); return true;
    }
    let moved = false;
    if (geometryChanged || entry.instances !== (instanced.isInstancedMesh ? instanced.instanceMatrix : undefined)
      || entry.instanceVersion !== entry.instances?.version || entry.count !== (instanced.isInstancedMesh ? instanced.count : undefined)) {
      bounds(entry); moved = true;
    } else if (!entry.matrix.equals(mesh.matrixWorld)) {
      entry.matrix.copy(mesh.matrixWorld);
      padRayBounds(entry.box.copy(entry.local).applyMatrix4(entry.matrix)); moved = true;
    }
    entry.raycast = mesh.raycast;
    return moved;
  }
  /** Re-checks every entry: eligibility, geometry, instances and world matrix. */
  function refresh() {
    always.length = 0; changed.length = 0;
    for (const entry of entries) {
      if (refreshEntry(entry)) changed.push(entry);
      if (!entry.indexed) always.push(entry);
    }
    tree.refitMany(changed);
  }
  function query(ray: THREE.Raycaster) {
    selected.length = 0; result.length = 0;
    for (const entry of always) selected.push(entry);
    tree.query(ray.ray, selected, ray.far);
    selected.sort((a, b) => a.order - b.order);
    for (const entry of selected) result.push(entry.mesh);
    return result;
  }
  /** Exact nearest eligible intersection, with the same scene-order ties as
   * intersectObjects(query(ray), true). Refresh ownership is unchanged.
   * Never shorten the caller's ray: custom/recursive raycasts retain their
   * original inputs, and only trusted spatial bounds may prune candidates. */
  function nearestHit(ray: THREE.Raycaster, acceptHit: (hit: THREE.Intersection) => boolean, includeObject?: (object: THREE.Object3D) => boolean) {
    let best: THREE.Intersection | undefined, bestOrder = Infinity;
    const hits: THREE.Intersection[] = [];
    const visit = (entry: Entry) => {
      if (!includeObject || includeObject(entry.mesh)) {
        hits.length = 0;
        ray.intersectObject(entry.mesh, true, hits);
        for (const hit of hits) {
          if (!acceptHit(hit)) continue;
          if (!best || hit.distance < best.distance || (hit.distance === best.distance && entry.order < bestOrder)) {
            best = hit; bestOrder = entry.order;
          }
          break;
        }
      }
      return best?.distance ?? ray.far;
    };
    // Unknown/custom/deformed objects cannot be discarded using geometry bounds.
    for (const entry of always) visit(entry);
    tree.visitNearest(ray.ray, visit, Math.min(ray.far, best?.distance ?? ray.far));
    return best;
  }
  return {
    /** Objects that cannot raycast outside their own geometry may be pruned;
     * anything else (a Points, Line or custom raycast) is always returned. */
    setObjects(objects: readonly THREE.Object3D[]) {
      if (objects.length === entries.length && objects.every((mesh, i) => mesh === entries[i].mesh)) return;
      // A target dying changes membership, not the vertices of every building.
      // Retain private bounds; still validate edits made alongside the membership change.
      const previous = new Map(entries.map(entry => [entry.mesh, entry]));
      entries = objects.map((object, order) => {
        const mesh = object as THREE.Mesh, isMesh = (object as THREE.Mesh).isMesh === true;
        const retained = previous.get(mesh);
        if (retained) {
          retained.order = order;
          if (!retained.indexed && isMesh && indexable(mesh)) {
            retained.indexed = true; retained.raycast = mesh.raycast; bounds(retained);
          } else refreshEntry(retained);
          return retained;
        }
        const entry: Entry = { mesh, order, box: new THREE.Box3(), local: new THREE.Box3(), matrix: new THREE.Matrix4(), geometry: mesh.geometry, position: isMesh ? mesh.geometry.getAttribute('position') : undefined!, positionVersion: -1, indexed: isMesh && !!indexable(mesh), raycast: mesh.raycast };
        if (entry.indexed) bounds(entry);
        return entry;
      });
      tree = createRayBoundsTree(entries.filter(entry => entry.indexed));
      always.length = 0; for (const entry of entries) if (!entry.indexed) always.push(entry);
    },
    /** Validates every entry, then queries. Reuses the result array; consume it before the next query. */
    candidates(ray: THREE.Raycaster) { refresh(); return query(ray); },
    /** For many rays against an unchanged scene: call `refresh` once after the
     * scene's world matrices are current, then `query` per ray. A query never
     * notices changes made after the last refresh. */
    refresh,
    /** Reuses the result array; consume it before the next query. */
    query,
    nearestHit,
  };
}
