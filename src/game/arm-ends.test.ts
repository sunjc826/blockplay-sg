import * as THREE from 'three';
import { expect, it } from 'vitest';
import { disposeModel } from './armory-visuals';
import { FPS_WEAPONS, HIP_FOV } from './fps-rules';
import { reloadEnergy, readyEnergy } from './fps-reload-energy';
import { createWeaponHandling } from './fps-viewmodel';
import { handleSide, readyBeats, readyMotion, weaponReloadMotion } from './fps-weapon-motion';
import { buildServiceWeapon } from './service-weapon-models';
import { gunHold } from './weapon-hold';

// The forearm is modelled only as far as the elbow, where the sleeve is cut straight across.
const camera = new THREE.PerspectiveCamera(HIP_FOV, 16 / 9, .01, 20); camera.updateMatrixWorld(true);
for (const [index, spec] of FPS_WEAPONS.entries()) it(`${spec.id}: neither sleeve is seen to end, in a reload or in the rack at the start of a life`, () => {
  const model = buildServiceWeapon(spec.id) ?? new THREE.Group(), handling = createWeaponHandling(model, index), rig = new THREE.Group(), end = new THREE.Vector3(), seen: string[] = []; rig.add(model);
  for (const mode of ['empty', 'loaded', 'ready'] as const) for (let i = 0; i <= 150; i++) {
    const at = i / 150, empty = mode === 'empty', ready = mode === 'ready', own = gunHold(spec.id, ready ? { ready: at } : { reload: at, empty });
    const added = ready ? [readyMotion(at, handleSide(spec.id), readyBeats(spec.id)), readyEnergy(at, spec)] : [weaponReloadMotion(at, empty, spec), reloadEnergy(at, empty, spec)];
    const [x, y, z, pitch, yaw, roll] = (['x', 'y', 'z', 'pitch', 'yaw', 'roll'] as const).map(axis => own[axis] + added.reduce((sum, motion) => sum + motion[axis], 0));
    // The hands are posed for where the gun is in front of the eye, so it goes there first.
    rig.position.set(x, y, z); rig.rotation.set(pitch, yaw, roll); rig.updateMatrixWorld(true);
    handling.update(ready ? null : at, empty, undefined, ready ? at : undefined); rig.updateMatrixWorld(true);
    for (const side of ['left', 'right']) {
      const arm = model.getObjectByName(`reload-hand-${side}`)!.getObjectByName('hand-forearm-stub')!; if (!arm.visible) continue;
      const before = arm.localToWorld(end.set(0, -.62, 0)).z < -.01; end.project(camera);
      if (before && Math.abs(end.x) < 1 && Math.abs(end.y) < 1) seen.push(`${side} ${mode} ${at.toFixed(2)}`);
    }
  }
  expect(seen).toEqual([]);
  handling.dispose(); disposeModel(model);
});
