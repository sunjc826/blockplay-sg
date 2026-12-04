import { expect, it } from 'vitest';
import * as THREE from 'three';
import { cloneRangeDummy, createRangeDummyModel, RANGE_DUMMY_HIPS, rangeDummyZone } from './range-dummy';
import { hitDamage, FPS_WEAPONS, LIMB_DAMAGE } from './fps-rules';

it('reads a round on the mannequin as a limb or the trunk by where it lands', () => {
  const dummy = cloneRangeDummy(createRangeDummyModel(), 0);
  dummy.model.position.set(3, 0, -5); dummy.model.rotation.y = .6; dummy.model.updateMatrixWorld(true);
  // Straight at the front of the model, at a point given in its own frame.
  const zoneAt = (x: number, y: number) => {
    const from = dummy.model.localToWorld(new THREE.Vector3(x, y, 4)), to = dummy.model.localToWorld(new THREE.Vector3(x, y, 0));
    const hit = new THREE.Raycaster(from, to.sub(from).normalize()).intersectObject(dummy.model, true).find(h => typeof h.object.userData.fpsTarget === 'number');
    if (!hit) return 'miss';
    return hit.object.userData.fpsZone ?? rangeDummyZone(dummy.model.worldToLocal(hit.point.clone())) ?? 'trunk';
  };
  expect(zoneAt(0, 1.69)).toBe('head');
  expect(zoneAt(0, 1.3)).toBe('trunk');
  expect(zoneAt(.15, 1.2)).toBe('trunk');
  expect(zoneAt(0, RANGE_DUMMY_HIPS.y)).toBe('trunk');
  for (const side of [-1, 1]) {
    expect(zoneAt(side * .27, 1.33)).toBe('limb'); // upper arm
    expect(zoneAt(side * .3, 1.1)).toBe('limb'); // forearm
    expect(zoneAt(side * .1, .69)).toBe('limb'); // thigh
    expect(zoneAt(side * .124, .33)).toBe('limb'); // shin
  }
});

it('scales a limb on the range as a match does', () => {
  const rifle = FPS_WEAPONS[0];
  expect(hitDamage(rifle, 10, rangeDummyZone({ x: .1, y: .5 }))).toBe(Math.max(1, Math.round(hitDamage(rifle, 10) * LIMB_DAMAGE)));
  expect(hitDamage(rifle, 10, rangeDummyZone({ x: 0, y: 1.3 }))).toBe(hitDamage(rifle, 10));
});
