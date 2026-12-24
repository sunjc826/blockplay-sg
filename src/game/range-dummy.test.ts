import { expect, it } from 'vitest';
import * as THREE from 'three';
import { cloneRangeDummy, createRangeDummyModel, RANGE_DUMMY_HIPS } from './range-dummy';

it('is one target all over: head, trunk, arms and legs', () => {
  const dummy = cloneRangeDummy(createRangeDummyModel(), 6);
  dummy.model.position.set(3, 0, -5); dummy.model.rotation.y = .6; dummy.model.updateMatrixWorld(true);
  // Straight at the front of the model, at a point given in its own frame.
  const at = (x: number, y: number) => {
    const from = dummy.model.localToWorld(new THREE.Vector3(x, y, 4)), to = dummy.model.localToWorld(new THREE.Vector3(x, y, 0));
    return new THREE.Raycaster(from, to.sub(from).normalize()).intersectObject(dummy.model, true)[0]?.object;
  };
  expect(at(0, 1.69)).toBe(dummy.head); expect(at(0, 1.3)).toBe(dummy.chest);
  for (const [x, y] of [[0, 1.69], [0, 1.3], [0, RANGE_DUMMY_HIPS.y], ...[-1, 1].flatMap(side => [[side * .27, 1.33], [side * .3, 1.1], [side * .1, .69], [side * .124, .33]])])
    expect(at(x, y)?.userData.fpsTarget, `${x}, ${y}`).toBe(6);
  expect(at(.6, 1.3)).toBeUndefined();
});
