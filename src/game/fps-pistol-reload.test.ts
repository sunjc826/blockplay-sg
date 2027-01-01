import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildServiceWeapon } from './service-weapon-models';
import { createWeaponHandling } from './fps-viewmodel';
import { disposeModel, dressWeapon } from './armory-visuals';
import { createProfile, resolveLoadout } from './armory-state';
import { FPS_WEAPONS, reloadLength } from './fps-rules';
import { catchPress, PISTOL_FLICK, READY_SECONDS, readyClock, reloadMotion, reloadSoundContact, reloadStage, weaponReloadMotion } from './fps-weapon-motion';
import { reloadEnergy } from './fps-reload-energy';
import { pouchWeaponOffset } from './fps-pouch-reload';

function fixture() {
  const model = buildServiceWeapon('p30-inspired')!, handling = createWeaponHandling(model, 2);
  const hand = model.getObjectByName('reload-hand-left')!, right = model.getObjectByName('reload-hand-right')!;
  const slide = model.getObjectByName('p30-inspired__slide')!, anchor = model.getObjectByName('p30-inspired__charging-handle')!;
  handling.update(null, false);
  return { model, handling, hand, right, slide, anchor,
    /** The spawn rack, the one time a hand works the slide, at a moment on the empty reload's clock. */
    at(time: number) {
      let low = 0, high = 1; for (let i = 0; i < 40; i++) { const mid = (low + high) / 2; if (readyClock(mid) < time) low = mid; else high = mid; }
      handling.update(null, false, undefined, high); model.updateWorldMatrix(true, true);
    },
    done() { handling.dispose(); disposeModel(model); } };
}

it('clasps the slide from above with fingers and thumb on opposite sides', () => {
  const f = fixture(), rightHome = f.right.position.clone();
  for (const time of [.94, .98, 1.015, 1.10, 1.15]) {
    f.at(time);
    const slide = new THREE.Box3().setFromObject(f.slide);
    const palm = new THREE.Box3().setFromObject(f.hand.children[0]);
    expect(palm.min.y).toBeCloseTo(slide.max.y, 5);
    expect(palm.min.x).toBeLessThan(slide.min.x);
    expect(palm.max.x).toBeGreaterThan(slide.max.x);
    expect(new THREE.Vector3(0, 0, -1).applyQuaternion(f.hand.quaternion).y).toBeCloseTo(-1);
    for (let i = 0; i < 4; i++) {
      const finger = f.hand.getObjectByName(`grip-finger-${i}`)!;
      const box = new THREE.Box3().setFromObject(finger.children[0]);
      expect(box.min.x).toBeGreaterThanOrEqual(slide.max.x);
      expect(box.min.y).toBeLessThan(slide.max.y);
    }
    const thumb = new THREE.Box3().setFromObject(f.hand.getObjectByName('grip-thumb')!);
    expect(thumb.max.x).toBeLessThan(slide.min.x);
    expect(thumb.min.y).toBeLessThan(slide.max.y);
    expect(f.right.position.distanceTo(rightHome)).toBe(0);
  }
  expect(f.anchor.visible).toBe(false);
  f.done();
});

it('pulls the real slide and its sights together, then lets them snap home below the released hand', () => {
  const f = fixture();
  const parts = f.model.children.filter(part => /__(slide|slide-serration|front-sight|rear-sight|sight-dot)$/.test(part.name));
  const homes = parts.map(part => part.position.z);
  const frame = f.model.getObjectByName('p30-inspired__frame')!, frameHome = frame.position.clone();
  f.at(.94); const palmStart = f.hand.position.z;
  f.at(1.10);
  parts.forEach((part, i) => expect(part.position.z - homes[i]).toBeCloseTo(.035));
  expect(f.hand.position.z - palmStart).toBeCloseTo(.035);
  expect(frame.position.distanceTo(frameHome)).toBe(0);
  f.at(1.19);
  parts.forEach((part, i) => expect(part.position.z).toBeCloseTo(homes[i]));
  expect(f.hand.position.y).toBeGreaterThan(.27);
  expect(f.hand.position.x).toBeLessThan(-.13);
  f.at(1.10); f.handling.update(null, false);
  parts.forEach((part, i) => expect(part.position.z).toBeCloseTo(homes[i]));
  f.at(1.10); f.handling.dispose();
  parts.forEach((part, i) => expect(part.position.z).toBeCloseTo(homes[i]));
  disposeModel(f.model);
});

it('approaches over the slide without cutting the palm through it and skips the clasp on tactical reloads', () => {
  const f = fixture();
  for (let step = 841; step < 940; step++) {
    f.at(step / 1000);
    const palm = new THREE.Box3().setFromObject(f.hand.children[0]);
    const slide = new THREE.Box3().setFromObject(f.slide).expandByScalar(-.0001);
    expect(palm.intersectsBox(slide), `approach ${step}`).toBe(false);
  }
  const home = f.slide.position.z;
  for (let step = 0; step <= 100; step++) {
    f.handling.update(step / 100, false);
    expect(f.slide.position.z).toBe(home);
  }
  f.done();
});

describe('the slide on an empty magazine', () => {
  const part = (f: ReturnType<typeof fixture>, name: string) => f.model.getObjectByName(`p30-inspired__${name}`)!;
  const gun = (shot: number, open: boolean, dt = 1 / 240, trigger = false) => ({ rounds: open ? 0 : 5, capacity: 15, shot, open, dt, trigger });
  const play = (f: ReturnType<typeof fixture>, ammunition: ReturnType<typeof gun>, frames = 1) => { for (let i = 0; i < frames; i++) f.handling.update(null, false, undefined, undefined, undefined, ammunition); };

  it('stays back from the last shot, without first running home, through a stow and a stopped reload', () => {
    const f = fixture(), home = f.slide.position.z; play(f, gun(0, false), 5);
    play(f, gun(1, false), 60); expect(f.slide.position.z).toBe(home);
    play(f, gun(2, true)); let back = 0;
    for (let i = 0; i < 60; i++) { play(f, gun(2, true)); expect(f.slide.position.z - home).toBeGreaterThanOrEqual(back - 1e-9); back = f.slide.position.z - home; }
    expect(back).toBeCloseTo(.028);
    f.handling.update(null, true, undefined, undefined, undefined, { rounds: 0, capacity: 15, open: true }); expect(f.slide.position.z - home).toBeCloseTo(.028);
    f.handling.update(null, true, undefined, undefined, { magazineOut: true, pending: false, capacity: 15, saved: .3 }, gun(2, true)); expect(f.slide.position.z - home).toBeCloseTo(.028);
    f.done(); expect(f.slide.position.z).toBe(home);
  });

  it('opens the port on an empty chamber: the barrel stays, and its breech drops', () => {
    const f = fixture(), barrel = part(f, 'barrel'), hood = part(f, 'barrel-hood');
    const over = () => { f.model.updateMatrixWorld(true); return new THREE.Box3().setFromObject(hood); };
    const shut = over(); play(f, gun(0, true)); const open = over();
    expect(open.max.z).toBeCloseTo(shut.max.z, 2); expect(open.max.y).toBeLessThan(shut.max.y); expect(barrel.position.z).toBe(f.model.getObjectByName('p30-inspired__socket_muzzle')!.position.z);
    f.done();
  });

  it('is let go by the thumb: back until the release, home after it, with no hand on the slide and no sound of drawing it', () => {
    const f = fixture(), home = f.slide.position.z, at = (time: number, style: 'improved' | 'original') => f.handling.update(time / reloadLength(true), true, undefined, undefined, undefined, gun(0, time < 1.18), style);
    for (const style of ['improved', 'original'] as const) {
      for (let time = 0; time < 1.16; time += .02) { at(time, style); expect(f.slide.position.z - home, `${style} ${time}`).toBeCloseTo(.028); }
      at(1.19, style); expect(f.slide.position.z).toBeCloseTo(home);
      for (let time = .9; time < 1.5; time += .02) { at(time, style); expect(f.hand.position.y).toBeLessThan(.16); }
    }
    expect(catchPress(1.16)).toBe(1); expect(catchPress(.95)).toBe(0); expect(catchPress(1.35)).toBe(0);
    const heard: string[] = []; for (let t = 0; t < 1.5; t += .01) { const cue = reloadSoundContact(1 - t / 1.5, 1 - (t + .01) / 1.5, true, 'p30-inspired', false); if (cue) heard.push(cue); }
    expect(heard.filter(cue => cue !== 'READY')).toEqual(['MAG OUT', 'MAG IN', 'SEAT MAG', 'CHAMBER']);
    expect(reloadStage(1 - 1 / 1.5, true)).toBe('BOLT BACK');
    f.done();
  });

  it('cocks the hammer, which is down on a gun just drawn, and moves the trigger with the finger', () => {
    const f = fixture(), hammer = part(f, 'hammer'), trigger = part(f, 'trigger');
    play(f, gun(0, false), 3); expect(hammer.rotation.x).toBe(0); expect(trigger.rotation.x).toBeCloseTo(0);
    play(f, gun(1, false, 1 / 240, true)); expect(hammer.rotation.x).toBe(0); expect(trigger.rotation.x).toBeLessThan(-.25);
    play(f, gun(1, false), 60); const cocked = hammer.rotation.x; expect(cocked).toBeGreaterThan(.5);
    const rest = trigger.rotation.x; expect(rest).toBeLessThan(-.05); expect(rest).toBeGreaterThan(-.2);
    play(f, gun(2, false)); expect(hammer.rotation.x).toBe(0); play(f, gun(2, false), 60); expect(hammer.rotation.x).toBe(cocked);
    f.handling.update(null, false, undefined, undefined, undefined, { rounds: 5, capacity: 15 }); expect(hammer.rotation.x).toBe(0);
    for (let i = 0; i <= 84; i++) f.handling.update(null, false, undefined, i / 60 / READY_SECONDS, undefined, gun(2, false));
    play(f, gun(2, false)); expect(hammer.rotation.x).toBe(cocked);
    f.done();
  });

  it('carries a sight fitted to it', () => {
    const weapons = resolveLoadout(createProfile()).weapons, model = buildServiceWeapon('p30-inspired')!;
    const undress = dressWeapon(model, { ...weapons[2], accessories: { ...weapons[2].accessories, sight: 'mini-reflex' } }), handling = createWeaponHandling(model, 2);
    const optic = model.getObjectByName('fps-mini-reflex-optic')!, z = () => { model.updateMatrixWorld(true); return optic.getWorldPosition(new THREE.Vector3()); };
    handling.update(null, false); const home = z(); expect(home.length()).toBeCloseTo(0);
    handling.update(null, false, undefined, undefined, undefined, gun(0, true)); expect(z().z - home.z).toBeCloseTo(.028);
    handling.dispose(); undress(); disposeModel(model);
  });
});

describe('flicking the spent magazine out one-handed', () => {
  const spec = FPS_WEAPONS.find(weapon => weapon.id === 'p30-inspired')!;
  const { snap, stop, release, gone } = PISTOL_FLICK;
  /** The real hip pose through the real camera, as the engine composes them. */
  function viewed(style: 'improved' | 'original' = 'improved', empty = false) {
    const rig = new THREE.Group(), model = buildServiceWeapon(spec.id)!; rig.add(model);
    const handling = createWeaponHandling(model, FPS_WEAPONS.indexOf(spec)), magazine = model.getObjectByName(`${spec.id}__magazine`)!;
    const left = model.getObjectByName('reload-hand-left')!;
    const camera = new THREE.PerspectiveCamera(65, 16 / 9, .01, 20);
    camera.updateMatrixWorld(true); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    const at = (time: number) => {
      const progress = time / reloadLength(empty), pose = weaponReloadMotion(progress, empty, spec, style), energy = reloadEnergy(progress, empty, spec, style), pouch = pouchWeaponOffset(progress, empty);
      rig.position.set(.20 + pose.x + energy.x + pouch.x, -.32 + pose.y + energy.y + pouch.y, -.78 + pose.z + energy.z + pouch.z);
      rig.rotation.set(pose.pitch + energy.pitch, pose.yaw + energy.yaw + pouch.yaw, pose.roll + energy.roll + pouch.roll);
      rig.updateMatrixWorld(true);
      handling.update(progress, empty, undefined, undefined, undefined, { rounds: spec.capacity, capacity: spec.capacity }, style);
      rig.updateMatrixWorld(true);
      return new THREE.Box3().setFromObject(magazine).getCenter(new THREE.Vector3());
    };
    return { at, model, magazine, left, camera, handling, done() { handling.dispose(); disposeModel(model); } };
  }

  it('leaves for the lower right, in view on the way, and is off the bottom before the rules take it', () => {
    const f = viewed(), seated = f.at(snap).project(f.camera);
    const flight = Array.from({ length: 12 }, (_, step) => f.at(release + (gone - .001 - release) * step / 11).project(f.camera));
    flight.slice(1).forEach((point, i) => {
      expect(point.x, `x, step ${i}`).toBeGreaterThan(flight[i].x);
      expect(point.y, `y, step ${i}`).toBeLessThan(flight[i].y);
    });
    expect(flight[0].x).toBeGreaterThan(seated.x);
    expect(flight.filter(point => Math.abs(point.x) < 1 && Math.abs(point.y) < 1).length).toBeGreaterThanOrEqual(6);
    const last = flight[flight.length - 1];
    expect(last.y).toBeLessThan(-1.1);
    expect(last.x).toBeGreaterThan(seated.x + .25);
    f.done();
  });

  it('keeps the left hand off the gun and the magazine for the whole flick', () => {
    const f = viewed();
    for (let time = snap; time < gone; time += .005) {
      const magazine = f.at(time), palm = f.left.getWorldPosition(new THREE.Vector3());
      expect(palm.distanceTo(magazine), `at ${time}`).toBeGreaterThan(.3);
    }
    f.done();
  });

  it('works the catch with the firing thumb, whose fingers stay wrapped, before the wrist goes', () => {
    const f = viewed(), thumb = f.model.getObjectByName('reload-hand-right')!.getObjectByName('grip-thumb')!, home = thumb.position.x;
    f.at(snap);
    expect(thumb.position.x).toBeGreaterThan(home + .01);
    f.at(stop + .06);
    expect(thumb.position.x).toBeCloseTo(home);
    f.done();
  });

  it('snaps the butt from left to right and stops there, on both reloads alike', () => {
    for (const empty of [false, true]) {
      const roll = (time: number) => weaponReloadMotion(time / reloadLength(empty), empty, spec).roll;
      expect(roll(snap)).toBeLessThan(-.3);
      expect(roll(stop)).toBeGreaterThan(.25);
      expect(roll(stop) - roll(snap)).toBeGreaterThan(.6);
      expect(roll(.48)).toBeCloseTo(reloadMotion(.48 / reloadLength(empty), empty, 'right').roll);
    }
    expect(weaponReloadMotion(0, false, spec)).toEqual(reloadMotion(0, false, 'right'));
  });

  it('throws a whole magazine, hidden inside the grip while seated', () => {
    const f = viewed(); f.at(0);
    expect(new THREE.Box3().setFromObject(f.magazine).getSize(new THREE.Vector3()).y).toBeGreaterThan(.1);
    // Seen from the side, every corner of the body is behind the frame's or the grip's outline, or the base plate.
    const body = f.model.getObjectByName(`${spec.id}__magazine-body`) as THREE.Mesh, frame = f.model.getObjectByName(`${spec.id}__frame`) as THREE.Mesh, fixed = f.model.children.filter(part => part.name.includes('__parts-'));
    const slide = f.model.getObjectByName(`${spec.id}__slide`)!;
    f.model.updateMatrixWorld(true);
    const intoModel = f.model.matrixWorld.clone().invert(), toWorld = new THREE.Matrix3().setFromMatrix4(f.model.matrixWorld);
    frame.geometry.computeBoundingBox(); body.geometry.computeBoundingBox();
    const half = frame.geometry.boundingBox!.max.x, ray = new THREE.Raycaster(), surface = body.geometry.attributes.position;
    // The magazine's corners are rounded, so its own surface is checked rather than the box around it.
    const across = new THREE.Vector3(-1, 0, 0).applyMatrix3(toWorld).normalize(), checked = new Set<string>();
    for (let i = 0; i < surface.count; i++) {
      const { x, y, z } = new THREE.Vector3().fromBufferAttribute(surface, i), key = [x, y, z].map(value => value.toFixed(4)).join();
      if (checked.has(key)) continue; checked.add(key);
      const point = new THREE.Vector3(x, y, z).applyMatrix4(body.matrixWorld);
      expect(Math.abs(point.clone().applyMatrix4(intoModel).x)).toBeLessThan(half);
      ray.set(point.clone().addScaledVector(across, -1), across);
      expect(ray.intersectObjects([frame, slide, ...fixed, f.magazine], false).length, `point ${key}`).toBeGreaterThan(0);
    }
    expect(checked.size).toBeGreaterThan(50);
    f.done();
  });

  it('leaves the original reload as it was, with the magazine pulled straight down and no flick', () => {
    const f = viewed('original'), thumb = f.model.getObjectByName('reload-hand-right')!.getObjectByName('grip-thumb')!, thumbHome = thumb.position.x;
    for (const time of [.12, .205, .24, .30]) expect(weaponReloadMotion(time, false, spec, 'original')).toEqual(reloadMotion(time, false, 'right', 'original'));
    f.at(.1); const home = f.magazine.position.clone();
    f.at(.3);
    expect(f.magazine.position.x).toBe(home.x);
    expect(f.magazine.position.y).toBeCloseTo(home.y - reloadMotion(.3, false, 'right', 'original').magazineDrop);
    expect(thumb.position.x).toBe(thumbHome);
    expect(reloadEnergy(.25, false, spec, 'original').y).toBeLessThan(0);
    f.done();
  });
});
