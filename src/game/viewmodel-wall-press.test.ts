import { expect, it } from 'vitest';
import * as THREE from 'three';
import { WALL_PRESS, createViewmodelWallPress, wallPressAt } from './viewmodel-wall-press';

const EYE = new THREE.Vector3(0, 1.6, 0), AHEAD = new THREE.Vector3(0, 0, -1);
function fixture(distance?: number) {
  const scene = new THREE.Scene();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(4, 4, .2), new THREE.MeshBasicMaterial());
  if (distance !== undefined) { wall.position.set(0, 1.6, -distance - .1); scene.add(wall); }
  const press = createViewmodelWallPress({ refresh() { scene.updateMatrixWorld(true); }, query() { const found: THREE.Object3D[] = []; scene.traverse(o => { if ((o as THREE.Mesh).isMesh) found.push(o); }); return found; } });
  const settle = (fired = false, allow = 1) => { let value = 0; for (let i = 0; i < 60; i++) value = press.update(1 / 60, EYE, AHEAD, fired && i === 0, allow); return value; };
  return { press, wall, settle };
}

it('leaves the gun out in the open and draws it in against a wall, more the closer it is', () => {
  expect(fixture().settle()).toBe(0);
  expect(fixture(3).settle()).toBe(0);
  const near = fixture(.4).settle(), mid = fixture(.8).settle();
  expect(near).toBeGreaterThan(.98); expect(mid).toBeGreaterThan(.1); expect(mid).toBeLessThan(near);
  expect(wallPressAt(WALL_PRESS.reach)).toBe(0); expect(wallPressAt(WALL_PRESS.full)).toBe(1); expect(wallPressAt(0)).toBe(1);
});

it('eases in, and a shot puts the gun straight back out for a moment', () => {
  const f = fixture(.4);
  const first = f.press.update(1 / 60, EYE, AHEAD, false);
  expect(first).toBeGreaterThan(0); expect(first).toBeLessThan(.3);
  f.settle();
  expect(f.press.update(1 / 60, EYE, AHEAD, true)).toBe(0);
  // Held out while the hold lasts, then back in.
  for (let t = 0; t < WALL_PRESS.fireHold - .1; t += 1 / 60) expect(f.press.update(1 / 60, EYE, AHEAD, false)).toBe(0);
  expect(f.settle()).toBeGreaterThan(.9);
});

it('stays out while the gun is not free to move, and ignores what is hidden', () => {
  expect(fixture(.4).settle(false, 0)).toBe(0);
  const hidden = fixture(.4); hidden.wall.visible = false;
  expect(hidden.settle()).toBe(0);
});
