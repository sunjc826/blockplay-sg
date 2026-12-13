import * as THREE from 'three';
import { expect, it } from 'vitest';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hasBoundedRaycast } from './ray-bounds-tree';
import { accelerateTriangleRaycast } from './triangle-raycast';

it('finds the same hits as three\'s own raycast on a merged mesh, from any direction, through a moved and turned mesh', () => {
  let seed = 3; const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const pieces = Array.from({ length: 160 }, (_, i) => { const g = i % 3 ? new THREE.BoxGeometry(.5 + random() * 2, .5 + random() * 3, .5 + random() * 2) : new THREE.CylinderGeometry(.6, .9, 2, 9); g.rotateY(random() * 3); g.translate(random() * 60 - 30, random() * 12, random() * 40 - 20); return g; });
  const make = () => { const mesh = new THREE.Mesh(mergeGeometries(pieces.map(p => p.clone()))!, new THREE.MeshBasicMaterial()); mesh.position.set(12, 3, -7); mesh.rotation.set(.2, 1.1, -.1); mesh.scale.set(1.2, .9, 1.1); mesh.updateMatrixWorld(true); return mesh; };
  const plain = make(), fast = make();
  expect(accelerateTriangleRaycast(fast)).toBe(true); expect(hasBoundedRaycast(fast)).toBe(true);
  expect(accelerateTriangleRaycast(fast)).toBe(false);
  const caster = new THREE.Raycaster(); let some = 0;
  for (let i = 0; i < 600; i++) {
    const origin = new THREE.Vector3(random() * 120 - 50, random() * 30 - 5, random() * 100 - 55), direction = new THREE.Vector3(random() - .5, (random() - .5) * .6, random() - .5).normalize();
    // Axis-aligned rays too: they lie in the planes of box faces.
    if (i % 10 === 0) direction.set(i % 20 ? 1 : 0, 0, i % 20 ? 0 : -1);
    caster.set(origin, direction); caster.near = i % 7 ? 0 : 5; caster.far = i % 5 ? Infinity : 40;
    const want = caster.intersectObject(plain).map(h => h.distance), got = caster.intersectObject(fast);
    expect(got.map(h => h.distance).length, `ray ${i}`).toBe(want.length);
    got.forEach((h, k) => { expect(h.distance).toBeCloseTo(want[k], 4); expect(h.object).toBe(fast); });
    if (want.length) some++;
  }
  expect(some).toBeGreaterThan(20);
});
