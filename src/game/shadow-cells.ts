import * as THREE from 'three';
import { SHADOW_PROXY, shadowSideOf } from './shadow-proxy';

/**
 * A district's walls, decks and trim are a few hundred instanced batches, one per shape and colour, and the sun
 * shadow pass drew each of them again every frame although a shadow has no colour. This folds the batches that
 * stand still into one shadow-only mesh per square of the map (and per face drawn), so the pass draws the squares
 * its frustum touches instead of every batch.
 *
 * A batch joins once it has been seen unchanged on two looks running: same place, same instances, still shown.
 * Anything that later moves, hides, changes its instances or leaves the scene is taken back out, casts for itself
 * again and is not tried a second time. So a turning wheel or a lift never joins, and a prop that is knocked over
 * after a minute stops being part of the merged shadow at the next look.
 *
 * Like the vehicles' stand-ins (shadow-proxy), a square draws no triangles outside the shadow pass. It is also kept
 * out of every other pass's list, so it is not even an empty draw there: three builds a render's list of things to
 * draw before it draws that render's shadows, and calls `update` on any LOD it meets while building it. Two empty
 * LODs stand either side of the squares. The first hides them as the list reaches them; the second shows them again
 * if this render is about to draw shadows, in time for the shadow pass's own walk of the scene. Should three stop
 * calling them, the squares stay shown and cost an empty draw each, nothing worse.
 */
export const SHADOW_CELL = 48;
/** A batch with more corners than this stays as it is: one draw for that much is already a fair trade. */
const LARGEST_BATCH = 150_000;

interface Look { world: number[]; version: number; count: number }
interface Square { key: string; mesh: THREE.Mesh; sources: Set<THREE.InstancedMesh> }

function shown(object: THREE.Object3D, scene: THREE.Object3D) {
  for (let node: THREE.Object3D | null = object; node; node = node.parent) {
    if (!node.visible) return false;
    if (node === scene) return true;
  }
  return false;
}
const look = (mesh: THREE.InstancedMesh): Look => ({ world: mesh.matrixWorld.toArray(), version: mesh.instanceMatrix.version, count: mesh.count });
const same = (a: Look, b: Look) => a.version === b.version && a.count === b.count && a.world.every((v, i) => v === b.world[i]);

/** Whether a batch is the plain, fixed kind whose shadow is its shape and nothing else. */
function plain(mesh: THREE.InstancedMesh) {
  const geometry = mesh.geometry, position = geometry.getAttribute('position');
  if (!position || geometry.drawRange.start !== 0 || geometry.drawRange.count !== Infinity || geometry.morphAttributes.position) return false;
  if (Array.isArray(mesh.material) || mesh.instanceMatrix.usage !== THREE.StaticDrawUsage) return false;
  if (mesh.onBeforeShadow !== THREE.Object3D.prototype.onBeforeShadow || mesh.onAfterShadow !== THREE.Object3D.prototype.onAfterShadow) return false;
  return mesh.count > 0 && mesh.count * position.count <= LARGEST_BATCH;
}

/** `fixedShape` says whether a batch's shadow is its plain shape: false for one whose own depth material moves it (trees in wind). */
export function createShadowCells(scene: THREE.Scene, drawsShadows: () => boolean = () => true, fixedShape: (mesh: THREE.InstancedMesh) => boolean = mesh => !mesh.customDepthMaterial) {
  const root = new THREE.Group(), holder = new THREE.Group(), before = new THREE.LOD(), after = new THREE.LOD();
  root.name = 'shadow-cells'; root.matrixAutoUpdate = holder.matrixAutoUpdate = false;
  before.update = () => { holder.visible = false; }; after.update = () => { holder.visible = drawsShadows(); };
  before.layers.enableAll(); after.layers.enableAll();
  root.add(before, holder, after);
  const watched = new Map<THREE.InstancedMesh, Look>(), merged = new Map<THREE.InstancedMesh, Look>(), refused = new WeakSet<THREE.Object3D>();
  const squares = new Set<Square>();
  const instance = new THREE.Matrix4(), world = new THREE.Matrix4(), centre = new THREE.Vector3(), corner = new THREE.Vector3();

  function release(mesh: THREE.InstancedMesh) {
    merged.delete(mesh); mesh.castShadow = true; delete mesh.userData.shadowCell;
  }
  /** Draws squares for these batches; with `only`, just the named squares, from the pieces that stand in them. */
  function build(sources: Iterable<THREE.InstancedMesh>, only?: ReadonlySet<string>) {
    // First pass: which square each instance stands in, and how much room each square needs.
    const plans = new Map<string, { side: THREE.Side; parts: [THREE.InstancedMesh, number][]; corners: number; indices: number }>();
    for (const mesh of sources) {
      const geometry = mesh.geometry, position = geometry.getAttribute('position');
      if (!geometry.boundingSphere) geometry.computeBoundingSphere();
      const side = shadowSideOf(mesh.material as THREE.Material), indices = geometry.index ? geometry.index.count : position.count;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, instance); world.multiplyMatrices(mesh.matrixWorld, instance);
        if (world.determinant() === 0) continue; // An instance scaled to nothing is one that was put away.
        centre.copy(geometry.boundingSphere!.center).applyMatrix4(world);
        const key = `${Math.floor(centre.x / SHADOW_CELL)},${Math.floor(centre.z / SHADOW_CELL)},${side}`;
        if (only && !only.has(key)) continue;
        let plan = plans.get(key); if (!plan) plans.set(key, plan = { side, parts: [], corners: 0, indices: 0 });
        plan.parts.push([mesh, i]); plan.corners += position.count; plan.indices += indices;
      }
    }
    for (const [key, plan] of plans) {
      const positions = new Float32Array(plan.corners * 3), index = new Uint32Array(plan.indices), from = new Set<THREE.InstancedMesh>();
      let at = 0, slot = 0;
      for (const [mesh, i] of plan.parts) {
        const geometry = mesh.geometry, position = geometry.getAttribute('position'), source = geometry.index;
        mesh.getMatrixAt(i, instance); world.multiplyMatrices(mesh.matrixWorld, instance);
        // three turns the winding round for a mirrored object, not for a mirrored instance; a square is neither, so do the same here.
        const mirrored = mesh.matrixWorld.determinant() < 0, count = source ? source.count : position.count;
        for (let k = 0; k < count; k++) {
          const corner3 = mirrored ? k - k % 3 + (2 - k % 3) : k;
          index[slot++] = at + (source ? source.getX(corner3) : corner3);
        }
        for (let v = 0; v < position.count; v++, at++) {
          corner.fromBufferAttribute(position, v).applyMatrix4(world);
          positions[at * 3] = corner.x; positions[at * 3 + 1] = corner.y; positions[at * 3 + 2] = corner.z;
        }
        from.add(mesh);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3)); geometry.setIndex(new THREE.BufferAttribute(index, 1));
      geometry.computeBoundingSphere(); geometry.computeBoundingBox();
      const material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); material.shadowSide = plan.side;
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = SHADOW_PROXY; mesh.castShadow = true; mesh.receiveShadow = false; mesh.matrixAutoUpdate = false;
      mesh.userData.shadowProxy = true; mesh.raycast = THREE.Object3D.prototype.raycast;
      geometry.setDrawRange(0, 0);
      mesh.onBeforeShadow = () => { geometry.setDrawRange(0, Infinity); };
      mesh.onAfterShadow = () => { geometry.setDrawRange(0, 0); };
      holder.add(mesh); squares.add({ key, mesh, sources: from });
    }
  }
  function drop(square: Square) {
    holder.remove(square.mesh); square.mesh.geometry.dispose(); (square.mesh.material as THREE.Material).dispose(); squares.delete(square);
  }

  return {
    /** Squares standing in for batches now. */
    get squares() { return squares.size; },
    /** Batches whose shadow a square draws. */
    get merged() { return merged.size; },
    /** One look at the scene: takes back what changed, takes in what has kept still. Call about once a second. */
    update() {
      if (root.parent !== scene) scene.add(root);
      const present = new Set<THREE.InstancedMesh>(), ready: THREE.InstancedMesh[] = [];
      scene.traverse(object => {
        const mesh = object as THREE.InstancedMesh;
        if (!mesh.isInstancedMesh || refused.has(mesh)) return;
        if (merged.has(mesh)) { present.add(mesh); return; }
        if (!mesh.castShadow || !shown(mesh, scene)) { watched.delete(mesh); return; }
        if (!plain(mesh) || !fixedShape(mesh)) { refused.add(mesh); return; }
        present.add(mesh);
        const now = look(mesh), before = watched.get(mesh);
        if (before && same(before, now)) { ready.push(mesh); watched.delete(mesh); merged.set(mesh, now); }
        else watched.set(mesh, now);
      });
      for (const mesh of watched.keys()) if (!present.has(mesh)) watched.delete(mesh);
      // Anything merged that has since moved, hidden, changed or gone casts for itself again, and its square is redrawn without it.
      const changed = new Set<THREE.InstancedMesh>();
      for (const [mesh, before] of merged) {
        if (ready.includes(mesh)) continue;
        if (!present.has(mesh) || !shown(mesh, scene) || !same(before, look(mesh))) changed.add(mesh);
      }
      if (changed.size) {
        // Only the squares it stood in are redrawn, from the other batches that share them: a lift setting off must
        // not cost a redraw of the whole district.
        const keys = new Set<string>(), others = new Set<THREE.InstancedMesh>();
        for (const square of [...squares]) {
          if (![...square.sources].some(mesh => changed.has(mesh))) continue;
          keys.add(square.key); drop(square);
        }
        // A square's place may hold several meshes, added at different looks; all of that place is redrawn together.
        for (const square of [...squares]) if (keys.has(square.key)) drop(square);
        changed.forEach(mesh => { release(mesh); refused.add(mesh); });
        for (const mesh of merged.keys()) if (!ready.includes(mesh)) others.add(mesh);
        if (keys.size && others.size) build(others, keys);
      }
      if (!ready.length) return;
      for (const mesh of ready) { mesh.castShadow = false; mesh.userData.shadowCell = true; }
      build(ready);
    },
    /** Hands every batch its own shadow back. */
    dispose() {
      [...squares].forEach(drop); [...merged.keys()].forEach(release); watched.clear(); root.removeFromParent();
    },
  };
}
