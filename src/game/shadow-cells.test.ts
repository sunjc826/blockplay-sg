import { expect, it } from 'vitest';
import * as THREE from 'three';
import { createShadowCells, SHADOW_CELL } from './shadow-cells';
import { throwsSunShadow } from './viewmodel-sun-shade';

const unit = new THREE.BoxGeometry(1, 1, 1);
function batch(scene: THREE.Object3D, places: [number, number][], material: THREE.Material = new THREE.MeshStandardMaterial()) {
  const mesh = new THREE.InstancedMesh(unit, material, places.length), at = new THREE.Matrix4();
  places.forEach(([x, z], i) => mesh.setMatrixAt(i, at.makeTranslation(x, .5, z)));
  mesh.castShadow = true; scene.add(mesh); scene.updateMatrixWorld(true);
  return mesh;
}
const squares = (scene: THREE.Scene) => { const found: THREE.Mesh[] = []; scene.traverse(o => { if (o.userData.shadowProxy) found.push(o as THREE.Mesh); }); return found; };

it('folds batches that have kept still into one shadow-only mesh per map square', () => {
  const scene = new THREE.Scene(), cells = createShadowCells(scene);
  const walls = batch(scene, [[1, 1], [2, 2], [SHADOW_CELL + 1, 1]]), posts = batch(scene, [[3, 3]]);
  cells.update();
  expect(cells.merged).toBe(0); expect(walls.castShadow).toBe(true); // One look is not enough to call it still.
  cells.update();
  expect(cells.merged).toBe(2); expect(cells.squares).toBe(2);
  expect(walls.castShadow).toBe(false); expect(posts.castShadow).toBe(false);
  expect(throwsSunShadow(walls)).toBe(true); // The gun's shade still counts the wall as a caster.
  const found = squares(scene), corners = found.map(m => m.geometry.getAttribute('position').count).sort((a, b) => a - b);
  expect(corners).toEqual([24, 72]); // One box in the far square, three in the near one.
  for (const mesh of found) {
    expect(mesh.castShadow).toBe(true); expect(mesh.geometry.drawRange.count).toBe(0);
    mesh.onBeforeShadow(null!, null!, null!, null!, null!, null!, null!); expect(mesh.geometry.drawRange.count).toBe(Infinity);
    mesh.onAfterShadow(null!, null!, null!, null!, null!, null!, null!); expect(mesh.geometry.drawRange.count).toBe(0);
    expect(new THREE.Raycaster(new THREE.Vector3(1, 9, 1), new THREE.Vector3(0, -1, 0)).intersectObject(mesh)).toEqual([]);
  }
  cells.dispose();
  expect(walls.castShadow).toBe(true); expect(walls.userData.shadowCell).toBeUndefined(); expect(squares(scene)).toEqual([]);
});

it('never takes in what moves, sways or is drawn in pieces', () => {
  const scene = new THREE.Scene(), cells = createShadowCells(scene);
  const lift = batch(scene, [[0, 0]]), tree = batch(scene, [[5, 5]]), live = batch(scene, [[9, 9]]);
  tree.customDepthMaterial = new THREE.MeshDepthMaterial(); live.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (let i = 0; i < 4; i++) { lift.position.y += 1; scene.updateMatrixWorld(true); cells.update(); }
  expect(cells.merged).toBe(0); expect([lift, tree, live].every(m => m.castShadow)).toBe(true);
});

it('hands a batch its own shadow back when it later moves, hides or changes, and redraws the square without it', () => {
  const scene = new THREE.Scene(), cells = createShadowCells(scene);
  const walls = batch(scene, [[1, 1]]), prop = batch(scene, [[2, 2]]), gate = batch(scene, [[3, 3]]);
  cells.update(); cells.update();
  expect(cells.merged).toBe(3); expect(cells.squares).toBe(1);
  prop.setMatrixAt(0, new THREE.Matrix4().makeScale(0, 0, 0)); prop.instanceMatrix.needsUpdate = true; // Knocked over and put away.
  cells.update();
  expect(prop.castShadow).toBe(true); expect(cells.merged).toBe(2);
  expect(squares(scene).map(m => m.geometry.getAttribute('position').count)).toEqual([48]);
  gate.visible = false; cells.update();
  expect(gate.castShadow).toBe(true); expect(squares(scene).map(m => m.geometry.getAttribute('position').count)).toEqual([24]);
  prop.updateMatrixWorld(); cells.update(); cells.update();
  expect(prop.castShadow).toBe(true); // Not tried a second time.
  scene.remove(walls); cells.update();
  expect(cells.merged).toBe(0); expect(squares(scene)).toEqual([]);
});

it('keeps the squares out of every list of things to draw except the shadow pass', () => {
  const scene = new THREE.Scene(); let shadowsDue = false;
  const cells = createShadowCells(scene, () => shadowsDue);
  batch(scene, [[1, 1]]); cells.update(); cells.update();
  const root = scene.getObjectByName('shadow-cells')!, [before, holder, after] = root.children as [THREE.LOD, THREE.Group, THREE.LOD];
  const camera = new THREE.PerspectiveCamera();
  // three calls an LOD's update as its list reaches it, in child order, and draws shadows after the list is built.
  before.update(camera); expect(holder.visible).toBe(false); after.update(camera); expect(holder.visible).toBe(false);
  shadowsDue = true;
  before.update(camera); expect(holder.visible).toBe(false); after.update(camera); expect(holder.visible).toBe(true);
  expect(before.isLOD && before.autoUpdate && after.isLOD && after.autoUpdate).toBe(true);
});
