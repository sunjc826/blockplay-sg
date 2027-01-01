import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { disposeModel } from './armory-visuals';
import { EMPTY_RELOAD, FPS_WEAPONS } from './fps-rules';
import { createWeaponHandling } from './fps-viewmodel';
import { LOCKS_OPEN, onlyLetGo, reloadSoundContact } from './fps-weapon-motion';
import { buildServiceWeapon } from './service-weapon-models';
import { cutAway, type RifleAction } from './weapon-action';

const RIFLES = ['m16-inspired', 'ff-scar-l', 'ff-scar-h', 'ff-longwatch', 'g36-inspired', 'xm8-inspired'];
const CHAMBERED = 1.19;
function held(id: string) {
  const index = FPS_WEAPONS.findIndex(spec => spec.id === id), capacity = FPS_WEAPONS[index].capacity, model = buildServiceWeapon(id)!;
  const handling = createWeaponHandling(model, index), part = (name: string) => model.getObjectByName(`${id}__${name}`)!, action = model.userData.action as RifleAction;
  let shot = 0;
  return { model, handling, part, action,
    /** One frame with the gun up: `fire` lets a shot go. */
    carry(rounds: number, open: boolean, fire = false, dt = 1 / 240) { if (fire) shot++; handling.update(null, false, undefined, undefined, undefined, { rounds, capacity, open, dt, shot }); },
    /** One moment of the reload from empty, on its own clock. */
    reload(time: number) { handling.update(time / EMPTY_RELOAD.length, true, undefined, undefined, undefined, { rounds: 0, capacity, open: true, dt: 1 / 60, shot }); },
    done() { handling.dispose(); disposeModel(model); } };
}

describe.each(RIFLES)('%s', id => {
  it('has a real port: the bolt fills it loaded, and an empty magazine shows behind it once the bolt is back', () => {
    const f = held(id), port = new THREE.Vector3(), from = (name: string) => f.part(name).getWorldPosition(new THREE.Vector3());
    const seen = (along: number) => {
      f.model.updateMatrixWorld(true); port.copy(from('follower')); port.y += .006; port.z += along;
      const shown = (o: THREE.Object3D | null): boolean => !o || (o.visible && shown(o.parent));
      return new THREE.Raycaster(new THREE.Vector3(.3, port.y, port.z), new THREE.Vector3(-1, 0, 0)).intersectObject(f.model, true)
        .filter(hit => shown(hit.object) && !hit.object.name.includes('cover'))[0]?.object;
    };
    const inBolt = (o?: THREE.Object3D) => { for (let n: THREE.Object3D | null | undefined = o; n; n = n.parent) if (n.name === `${id}__bolt`) return true; return false; };
    f.carry(5, false); expect(inBolt(seen(0))).toBe(true); expect(f.part('follower').visible).toBe(false);
    f.carry(0, true); expect(inBolt(seen(0))).toBe(false); expect(f.part('follower').visible).toBe(true); expect(f.part('port-round').visible).toBe(false);
    f.done();
  });

  it('is thrown back by the last round and stays there, where any other round lets it home', () => {
    const f = held(id);
    f.carry(2, false); f.carry(1, false, true); for (let i = 0; i < 40; i++) f.carry(1, false); expect(f.handling.boltTravel).toBe(0);
    f.carry(0, true, true); for (let i = 0; i < 40; i++) f.carry(0, true);
    expect(f.handling.boltTravel).toBeCloseTo(f.action.lock, 6);
    // A handle fixed to the bolt stands back with it; the M16's only hooks it, and stays forward.
    expect(f.handling.actionTravel).toBeCloseTo(f.action.handle ? f.action.lock : 0, 6);
    f.done();
  });

  it('stays back through the magazine change, and only runs home when it is let go', () => {
    const f = held(id); let most = 0;
    for (let t = .01; t < 1.155; t += .01) { f.reload(t); expect(f.handling.boltTravel, `at ${t}`).toBeGreaterThan(f.action.lock - 1e-6); most = Math.max(most, f.handling.boltTravel); }
    // A tug draws it the last of the way; a catch does not move it until it goes.
    expect(most).toBeCloseTo(LOCKS_OPEN.get(id) === 'tug' ? f.action.stroke : f.action.lock, 6);
    expect(f.part('port-round').visible).toBe(true); expect(f.part('follower').visible).toBe(false);
    f.reload(CHAMBERED + .01); expect(f.handling.boltTravel).toBe(0); expect(f.handling.actionTravel).toBe(0);
    f.done();
  });

  it('has the left hand at the catch, or on the handle, as it goes', () => {
    const f = held(id), hand = f.model.getObjectByName('reload-hand-left')!;
    f.reload(1.158); const target = f.action.catch ? new THREE.Vector3(...f.action.catch.at) : f.part('charging-handle').position;
    expect(hand.position.distanceTo(target)).toBeLessThan(f.action.catch ? .008 : .08);
    f.reload(1.5); const rest = hand.position.clone(); f.carry(5, false); expect(hand.position.distanceTo(rest)).toBeLessThan(.01);
    f.done();
  });

  it('draws the bolt with the handle in the rack at the start of a life', () => {
    const f = held(id); let most = 0;
    for (let p = 0; p <= 1; p += .01) { f.handling.update(null, false, undefined, p); expect(f.handling.boltTravel).toBeCloseTo(f.handling.actionTravel, 9); most = Math.max(most, f.handling.boltTravel); }
    expect(most).toBeCloseTo(f.action.stroke, 3); expect(f.handling.boltTravel).toBe(0);
    f.done();
  });

  it('sounds a pull only where a hand makes one', () => {
    const cues: string[] = []; for (let i = 1; i <= 600; i++) { const cue = reloadSoundContact(1 - (i - 1) / 600, 1 - i / 600, true, id, false); if (cue && cue !== 'READY' && cue !== 'RELOADING') cues.push(cue); }
    expect(cues).toEqual(['MAG OUT', 'MAG IN', 'SEAT MAG', ...(onlyLetGo(id) ? [] : ['BOLT BACK']), 'CHAMBER']);
  });
});

it('the M16\'s dust cover is never left shut over an open bolt', () => {
  const f = held('m16-inspired'), shut = f.part('dust-cover').rotation.z;
  f.carry(5, false); expect(f.part('dust-cover').rotation.z).toBe(shut);
  for (let i = 0; i < 400; i++) f.carry(0, true); expect(shut - f.part('dust-cover').rotation.z).toBeGreaterThan(2);
  f.done();
});

it('cuts a box out of a shape and leaves the rest of its surface as it was', () => {
  const area = (g: THREE.BufferGeometry) => { const p = g.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let sum = 0;
    for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); sum += b.cross(c).length() / 2; } return sum; };
  const cube = new THREE.BoxGeometry(2, 2, 2), still = new THREE.Matrix4();
  const cut = cutAway(cube, still, new THREE.Box3(new THREE.Vector3(.5, -.25, -.5), new THREE.Vector3(1.5, .25, .5)))!;
  expect(area(cut)).toBeCloseTo(24 - .5, 5); expect(Array.from(cut.attributes.position.array).every(Number.isFinite)).toBe(true);
  expect(cutAway(cube, still, new THREE.Box3(new THREE.Vector3(3, 3, 3), new THREE.Vector3(4, 4, 4)))).toBeNull();
});
