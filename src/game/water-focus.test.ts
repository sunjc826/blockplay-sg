import * as THREE from 'three';
import { expect, it } from 'vitest';
import { createDistrictWater, type WaterLook } from './water';
import { createWaterFocus, distanceToFaces, WATER_FOCUS } from './water-focus';

const sun = new THREE.Vector3(0, 1, 0);
function place() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(80, 1.6, .08, 900);
  const water = (color: WaterLook, x: number, z: number, width: number, depth: number, y = 0, falls = false) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, .2, depth), createDistrictWater(color, { sun, background: '#d7d9cb', falls }));
    mesh.position.set(x, y - .1, z); scene.add(mesh); mesh.updateMatrixWorld(true); return mesh;
  };
  const look = (eye: [number, number, number], at: [number, number, number]) => { camera.position.set(...eye); camera.lookAt(...at); camera.updateMatrixWorld(true); };
  return { scene, camera, water, look };
}

it('measures the ground to the nearest edge of the water, and nothing inside it', () => {
  const faces = new Float32Array([0, 0, 10, 0, 0, 10]);
  expect(distanceToFaces(faces, 2, 2)).toBe(0);
  expect(distanceToFaces(faces, -3, 5)).toBeCloseTo(3, 5);
  expect(distanceToFaces(faces, 13, -4)).toBeCloseTo(5, 5);
});

it('gives the effects to the water the player is at, not the largest on the map', () => {
  const { scene, camera, water, look } = place();
  const sea = water('#3f7e95', 0, -300, 400, 200), pond = water('#5aa7b5', 0, 0, 20, 20);
  const focus = createWaterFocus(scene, camera);
  expect(focus.bodies).toHaveLength(2);
  look([0, 1.7, 13], [0, 0, 0]); focus.update(); expect(focus.current?.material).toBe(pond.material);
  look([0, 1.7, -190], [0, 0, -300]); focus.update(); expect(focus.current?.material).toBe(sea.material);
  // Turned away from both, there is nothing to draw.
  look([0, 1.7, 18], [0, 1.7, 60]); focus.update(); expect(focus.current).toBeUndefined();
});

it('drops a small pool with distance, and any water that is hidden or above the eye', () => {
  const { scene, camera, water, look } = place(), pond = water('#5aa7b5', 0, 0, 10, 10), focus = createWaterFocus(scene, camera);
  look([0, 1.7, 5 + 10 * WATER_FOCUS.reach - 3], [0, 0, 0]); focus.update(); expect(focus.current).toBeDefined();
  look([0, 1.7, 5 + 10 * WATER_FOCUS.reach + 3], [0, 0, 0]); focus.update(); expect(focus.current).toBeUndefined();
  look([0, 1.7, 8], [0, 0, 0]); focus.update(); expect(focus.current).toBeDefined();
  pond.visible = false; focus.update(); expect(focus.current).toBeUndefined();
  pond.visible = true; look([0, -1, 8], [0, 0, 0]); focus.update(); expect(focus.current).toBeUndefined();
});

it('does not flicker between two waters of the same size', () => {
  const { scene, camera, water, look } = place(), left = water('#3f7e95', -20, 0, 20, 20), right = water('#5aa7b5', 20, 0, 20, 20), focus = createWaterFocus(scene, camera);
  look([-3, 3, 30], [0, 0, 0]); focus.update(); expect(focus.current?.material).toBe(left.material);
  look([1, 3, 30], [0, 0, 0]); focus.update(); expect(focus.current?.material).toBe(left.material);
  look([14, 3, 18], [10, 0, 0]); focus.update(); expect(focus.current?.material).toBe(right.material);
});

it('leaves out falls and basins too small for a mirror', () => {
  const { scene, camera, water } = place();
  water('#8fc7d4', 0, 0, 20, 20, 0, true); water('#5aa7b5', 40, 0, 3, 3);
  expect(createWaterFocus(scene, camera).bodies).toHaveLength(0);
});
