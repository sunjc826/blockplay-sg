import * as THREE from 'three';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { rangeArmoryPlan } from './range-armory';
import { createRangeArmory } from './range-armory-visuals';

// The wall's face is painted on a canvas, which nothing here looks at.
const ctx: object = new Proxy({}, { get: (_, name) => () => ({ width: 10, name }), set: () => true });
beforeEach(() => vi.stubGlobal('document', { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => ctx }) }));
afterEach(() => vi.unstubAllGlobals());

const field = () => [0, 1].map(() => new THREE.Group().add(new THREE.Mesh(new THREE.BoxGeometry(.1, .1, .6), new THREE.MeshStandardMaterial()))) as [THREE.Group, THREE.Group];
const wall = () => { const made = createRangeArmory(new THREE.Scene(), { x: 0, z: 0, yaw: 0 } as never, rangeArmoryPlan(0), 0, []); made.fill(field()); return made; };
const meshes = (root: THREE.Object3D) => { const found: THREE.Mesh[] = []; root.traverse(node => { if (node instanceof THREE.Mesh && node.userData.fpsEffect && node.geometry.type === 'BufferGeometry') found.push(node); }); return found; };

it('hangs the same guns on the next range without modelling them again, as things of its own', () => {
  const first = wall(), second = wall(), a = meshes(first.root), b = meshes(second.root);
  expect(first.entries.length).toBeGreaterThan(10); expect(second.entries.map(entry => entry.id)).toEqual(first.entries.map(entry => entry.id));
  expect(a.length).toBeGreaterThan(10); expect(b).toHaveLength(a.length);
  let gone = 0; b.forEach(mesh => { mesh.geometry.addEventListener('dispose', () => gone++); (mesh.material as THREE.Material).addEventListener('dispose', () => gone++); });
  a.forEach((mesh, i) => {
    expect(b[i].geometry).not.toBe(mesh.geometry); expect(b[i].material).not.toBe(mesh.material);
    expect(b[i].geometry.getAttribute('position').array).toBe(mesh.geometry.getAttribute('position').array);
  });
  // The range left behind goes; the one being stood in keeps its guns.
  first.dispose(); expect(gone).toBe(0);
});
