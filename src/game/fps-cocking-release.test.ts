import * as THREE from 'three';
import { expect, it } from 'vitest';
import { FPS_WEAPONS, reloadLength } from './fps-rules';
import { readyEnergy } from './fps-reload-energy';
import { createWeaponHandling } from './fps-viewmodel';
import { handleSide, LOCKS_OPEN, READY_BEATS, READY_SECONDS, readyBeats, readyMotion, slapRack } from './fps-weapon-motion';
import { buildServiceWeapon } from './service-weapon-models';
import { disposeModel } from './armory-visuals';

// An action left open by the last round is let go by its catch: fps-pistol-reload.test.ts.
for (const [index, spec] of FPS_WEAPONS.entries()) if (!LOCKS_OPEN.has(spec.id)) {
  const machineGun = spec.feed === 'belt' || spec.feed === 'drum';
  it(`${spec.name}: ${machineGun ? 'retains MG handling' : 'releases rearward, flicks clear and returns independently'}`, () => {
    const model = buildServiceWeapon(spec.id) ?? new THREE.Group();
    const handling = createWeaponHandling(model, index);
    const right = spec.feed === 'belt' || spec.action === 'bolt';
    const hand = model.getObjectByName(right ? 'reload-hand-right' : 'reload-hand-left')!;
    const handle = model.getObjectByName(`${spec.id}__charging-handle`)!;
    handling.update(null, false);
    const home = hand.position.clone(), handleZ = handle.position.z;
    const at = (time: number) => { handling.update(time / reloadLength(true), true); return hand.position.clone(); };
    at(1.15); const held = hand.position.clone();
    at(1.19);
    expect(handle.position.z).toBeCloseTo(handleZ, 10);
    if (machineGun) {
      expect(hand.position.distanceTo(held)).toBeLessThan(1e-9);
    } else {
      expect(Math.abs(hand.position.x - handle.position.x)).toBeGreaterThan(.11);
      expect(hand.position.z - handle.position.z).toBeGreaterThan(.085);
      const clear = at(1.20).clone();
      expect(clear.z - held.z).toBeCloseTo(handleSide(spec.id) === 'top' ? .13 : .045, 8);
      // Past straight: the palm is thrown open.
      expect(hand.getObjectByName('grip-finger-0')!.rotation.x).toBeLessThan(0);
      expect(at(1.23).distanceTo(clear)).toBeLessThan(1e-9);
      // The deployment-ready action uses the same release, while shot bolt
      // cycles and tactical reloads never enter this gesture. The MP5's is slapped home instead.
      if (readyBeats(spec.id) === READY_BEATS) {
        handling.update(null, false, undefined, .9 / READY_SECONDS);
        expect(hand.position.distanceTo(clear)).toBeLessThan(1e-9);
      }
      let previous = at(1.149);
      for (let step = 1150; step <= 1421; step++) {
        const current = at(step / 1000);
        expect(current.distanceTo(previous)).toBeLessThan(.017);
        expect(current.toArray().every(Number.isFinite)).toBe(true);
        previous = current;
      }
    }
    expect(at(1.5).distanceTo(home)).toBeLessThan(1e-9);
    at(1.21); handling.update(null, false);
    expect(hand.position.distanceTo(home)).toBeLessThan(1e-9);
    handling.update(1.2 / 1.5, false); // Tactical reload: no charging gesture.
    expect(handle.position.z).toBeCloseTo(handleZ, 10);
    handling.dispose(); disposeModel(model);
  });
}

for (const [index, spec] of FPS_WEAPONS.entries()) {
  if (spec.feed === 'belt' || spec.feed === 'drum') continue;
  it(`${spec.name}: the spawn rack holds still, then the hand jerks back and hangs there`, () => {
    const model = buildServiceWeapon(spec.id) ?? new THREE.Group(), rig = new THREE.Group(); rig.add(model);
    const handling = createWeaponHandling(model, index);
    const hand = model.getObjectByName(spec.action === 'bolt' ? 'reload-hand-right' : 'reload-hand-left')!;
    // Hands are children of the gun, so measure them as the player sees them: with the gun's own movement.
    const depth = (seconds: number) => {
      const p = seconds / READY_SECONDS, motion = readyMotion(p, handleSide(spec.id), readyBeats(spec.id)), energy = readyEnergy(p, spec);
      rig.position.set(motion.x + energy.x, motion.y + energy.y, motion.z + energy.z);
      rig.rotation.set(motion.pitch + energy.pitch, motion.yaw + energy.yaw, motion.roll + energy.roll);
      handling.update(null, false, undefined, p);
      rig.updateMatrixWorld(true);
      return hand.getWorldPosition(new THREE.Vector3()).z;
    };
    const { stop, release, returns } = readyBeats(spec.id), atStop = depth(stop);
    // Held: no push forward, and no more than a settling drift back.
    for (let seconds = stop; seconds <= release; seconds += .005) {
      expect(depth(seconds)).toBeGreaterThan(atStop - .002);
      expect(depth(seconds)).toBeLessThan(atStop + .03);
    }
    // Let go: most of the jerk back is over within 40 ms, and only the bolt's jolt
    // moves the hand forward, by millimetres, until it starts for the grip.
    const letGo = depth(release), jerked = depth(release + .04);
    // Side handles leave mostly sideways, so they only have to hold their depth.
    expect(jerked - letGo).toBeGreaterThan(handleSide(spec.id) === 'top' ? .09 : -.003);
    const floor = handleSide(spec.id) === 'top' ? jerked : letGo;
    for (let seconds = release + .04; seconds <= returns; seconds += .002) expect(depth(seconds)).toBeGreaterThan(floor - .006);
    handling.dispose(); disposeModel(model);
  });
}

it('MP5: the spawn rack hooks the handle up in its notch, and an open hand slaps it down out of it', () => {
  const index = FPS_WEAPONS.findIndex(spec => spec.id === 'mp5-inspired'), beats = readyBeats('mp5-inspired'), model = buildServiceWeapon('mp5-inspired')!;
  const handling = createWeaponHandling(model, index), hand = model.getObjectByName('reload-hand-left')!, handle = model.getObjectByName('mp5-inspired__charging-handle')!, bolt = model.getObjectByName('mp5-inspired__bolt')!;
  const at = (seconds: number) => { handling.update(null, false, undefined, seconds / READY_SECONDS); return hand.position.clone().sub(handle.position); };
  const finger = () => hand.getObjectByName('grip-finger-0')!.rotation.x;
  handling.update(null, false); const shut = handle.position.z, upright = handle.rotation.z, home = hand.position.clone();
  at(beats.pull); expect(handle.position.z).toBeCloseTo(shut, 6); expect(finger()).toBeGreaterThan(.3);
  at(beats.stop); expect(handle.position.z - shut).toBeCloseTo(.058, 4); expect(handle.rotation.z).toBeLessThan(upright - .5);
  // The bolt stops at the back of its port, short of the notch.
  expect(bolt.position.z).toBeCloseTo(.046, 6);
  // It stays hooked with nobody holding it, while the hand goes up and comes down open.
  const above = at(.68); expect(handle.position.z - shut).toBeCloseTo(.058, 4); expect(above.y).toBeGreaterThan(.06); expect(finger()).toBeLessThan(0);
  const landed = at(beats.release - .001); expect(landed.y).toBeLessThan(above.y - .04); expect(landed.length()).toBeLessThan(.06);
  at(beats.home + .01); expect(handle.position.z).toBeCloseTo(shut, 6); expect(handle.rotation.z).toBeCloseTo(upright, 6); expect(bolt.position.z).toBeCloseTo(0, 6);
  let previous = at(0).add(handle.position);
  for (let seconds = .002; seconds <= READY_SECONDS; seconds += .002) { const now = at(seconds).add(handle.position); expect(now.distanceTo(previous)).toBeLessThan(.012); previous = now; }
  at(READY_SECONDS); expect(hand.position.distanceTo(home)).toBeLessThan(1e-9);
  expect(slapRack(READY_SECONDS)).toMatchObject({ travel: 0, lift: 0, home: 1 });
  handling.dispose(); disposeModel(model);
});

it('MP5: a shot throws the bolt and leaves the handle where it is, and the empty reload draws both', () => {
  const index = FPS_WEAPONS.findIndex(spec => spec.id === 'mp5-inspired'), model = buildServiceWeapon('mp5-inspired')!, handling = createWeaponHandling(model, index);
  const handle = model.getObjectByName('mp5-inspired__charging-handle')!, bolt = model.getObjectByName('mp5-inspired__bolt')!, shut = handle.position.z;
  const ammo = { rounds: 20, capacity: 30, dt: .01 }; handling.update(null, false, undefined, undefined, undefined, { ...ammo, shot: 0 }); handling.update(null, false, undefined, undefined, undefined, { ...ammo, shot: 1 });
  let most = 0; for (let i = 0; i < 12; i++) { handling.update(null, false, undefined, undefined, undefined, { ...ammo, shot: 1 }); most = Math.max(most, bolt.position.z); expect(handle.position.z).toBe(shut); }
  expect(most).toBeGreaterThan(.03); expect(most).toBeLessThan(.0465); expect(bolt.position.z).toBeCloseTo(0, 6);
  // It closes on an empty chamber: nothing holds it back after the last round.
  handling.update(null, false, undefined, undefined, undefined, { ...ammo, rounds: 0, open: true }); expect(bolt.position.z).toBeCloseTo(0, 6);
  handling.update(1.1 / reloadLength(true), true); expect(handle.position.z - shut).toBeCloseTo(.058, 4); expect(bolt.position.z).toBeCloseTo(.046, 6); expect(handle.rotation.z).toBeCloseTo(0, 6);
  handling.dispose(); disposeModel(model);
});
