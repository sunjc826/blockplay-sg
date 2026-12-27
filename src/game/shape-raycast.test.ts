import * as THREE from 'three';
import { expect, it } from 'vitest';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { accelerateInstancedRaycasts } from './instanced-raycast';
import { buildDistrictWorld } from './district-world';
import { withEveryTriangle } from './shape-raycast';

function dice(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
const told = (hits: THREE.Intersection[]) => hits.map(h => [h.object.id, h.instanceId, h.faceIndex, h.distance, h.point.toArray(), h.face?.normal.toArray(), h.uv?.toArray()]);
function pile(random: () => number, indexed = true) {
  const pieces = Array.from({ length: 60 }, (_, i) => { const g = i % 3 ? new THREE.BoxGeometry(.5 + random() * 2, .5 + random() * 3, .5 + random() * 2) : new THREE.CylinderGeometry(.6, .9, 2, 9); if (i % 4) g.rotateY(random() * 3); g.translate(random() * 40 - 20, random() * 12, random() * 40 - 20); return g; });
  const merged = mergeGeometries(pieces)!; return indexed ? merged : merged.toNonIndexed();
}
const cast = (caster: THREE.Raycaster, random: () => number, i: number) => {
  const direction = new THREE.Vector3(random() - .5, (random() - .5) * .8, random() - .5).normalize();
  if (i % 8 === 0) direction.set(i % 16 ? 1 : 0, i % 24 ? 0 : -1, 0).normalize(); if (!direction.lengthSq()) direction.set(0, 0, 1);
  caster.set(new THREE.Vector3(random() * 80 - 40, random() * 24 - 4, random() * 80 - 40), direction); caster.near = i % 7 ? 0 : 5; caster.far = i % 5 ? Infinity : 30;
};

it("finds exactly three's own hits, in its order, on meshes and instances, indexed or not, one-sided or two", () => {
  const random = dice(5), caster = new THREE.Raycaster(); let some = 0;
  for (const indexed of [true, false]) for (const side of [THREE.FrontSide, THREE.BackSide, THREE.DoubleSide]) {
    const shape = pile(random, indexed), material = new THREE.MeshBasicMaterial({ side });
    const mesh = new THREE.Mesh(shape, material); mesh.position.set(6, 3, -7); mesh.rotation.set(.2, 1.1, -.1); mesh.scale.set(1.6, .7, -1.1); mesh.updateMatrixWorld(true);
    const batch = new THREE.InstancedMesh(shape, material, 5);
    for (let i = 0; i < 5; i++) batch.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(random() * 60 - 30, 0, random() * 60 - 30), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, random() * 6, 0)), new THREE.Vector3(1, .5 + random(), .5 + random())));
    batch.updateMatrixWorld(true);
    for (let i = 0; i < 250; i++) {
      cast(caster, random, i); const got = told(caster.intersectObjects([mesh, batch])), want = withEveryTriangle(() => told(caster.intersectObjects([mesh, batch])));
      expect(got, `ray ${i}`).toEqual(want); some += want.length;
    }
    expect(shape.drawRange).toEqual({ start: 0, count: Infinity });
  }
  expect(some).toBeGreaterThan(300);
}, 60_000);

it('follows a shape whose points change, and leaves part-drawn, many-coloured and boned meshes to three', () => {
  const random = dice(9), shape = pile(random), mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material | THREE.Material[]>(shape, new THREE.MeshBasicMaterial()), caster = new THREE.Raycaster();
  const same = (n = 60) => { for (let i = 0; i < n; i++) { cast(caster, random, i); expect(told(caster.intersectObject(mesh))).toEqual(withEveryTriangle(() => told(caster.intersectObject(mesh)))); } };
  same();
  for (let change = 0; change < 6; change++) { shape.translate(3, 0, -2); shape.computeBoundingSphere(); shape.computeBoundingBox(); same(); }
  shape.setDrawRange(30, 600); same(); expect(shape.drawRange).toEqual({ start: 30, count: 600 }); shape.setDrawRange(0, Infinity);
  shape.addGroup(0, 900, 0); shape.addGroup(900, 600, 1); mesh.material = [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial({ side: THREE.BackSide })]; same();
});

it('gives a district the same hits, trying far fewer triangles', () => {
  const { scene } = buildDistrictWorld('bishan'); accelerateInstancedRaycasts(scene); scene.updateMatrixWorld(true);
  const random = dice(2), caster = new THREE.Raycaster(); let some = 0, mine = 0, every = 0;
  const intersect = THREE.Ray.prototype.intersectTriangle; let tried = 0;
  THREE.Ray.prototype.intersectTriangle = function (...a) { tried++; return intersect.apply(this, a); };
  try {
    for (let i = 0; i < 40; i++) {
      const down = i % 2; caster.set(new THREE.Vector3(random() * 160 - 80, down ? 300 : 1.7, random() * 160 - 80), down ? new THREE.Vector3(0, -1, 0) : new THREE.Vector3(random() - .5, .02, random() - .5).normalize()); caster.near = 0; caster.far = down ? 400 : 120;
      tried = 0; const got = told(caster.intersectObjects(scene.children)); if (i > 9) mine += tried;
      tried = 0; const want = withEveryTriangle(() => told(caster.intersectObjects(scene.children))); if (i > 9) every += tried;
      expect(got, `ray ${i}`).toEqual(want); some += want.length;
    }
  } finally { THREE.Ray.prototype.intersectTriangle = intersect; }
  expect(some).toBeGreaterThan(100); expect(mine).toBeLessThan(every / 5);
}, 120_000);
