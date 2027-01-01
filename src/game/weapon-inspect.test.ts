import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FPS_WEAPONS } from './fps-rules';
import { fpsControlKey, fpsInspectLook } from './fps-keybindings';
import { createWeaponHandling } from './fps-viewmodel';
import { LOCKS_OPEN } from './fps-weapon-motion';
import { fitMagazineAmmo } from './magazine-ammo';
import { poseMP5Pair } from './mp5-model';
import { buildServiceWeapon } from './service-weapon-models';
import { gunHold } from './weapon-hold';
import { canInspect, chamberBeats, inspectLook, magazineBeats, type InspectLook } from './weapon-inspect';

const GUNS = ['p30-inspired', 'm16-inspired', 'ff-scar-l', 'ff-scar-h', 'ff-longwatch', 'g36-inspired', 'xm8-inspired', 'mp5-inspired'];
const SOLID = GUNS.filter(id => id !== 'g36-inspired' && id !== 'xm8-inspired');
const AXES = ['x', 'y', 'z', 'pitch', 'yaw', 'roll'] as const;
function held(id: string) {
  const index = FPS_WEAPONS.findIndex(w => w.id === id), model = buildServiceWeapon(id)!, remove = fitMagazineAmmo(model, id, FPS_WEAPONS[index].capacity);
  const rig = new THREE.Group(); rig.add(model); const hands = createWeaponHandling(model, index), capacity = FPS_WEAPONS[index].capacity;
  const at = (look: InspectLook | undefined, progress = 0, { rounds = capacity, open = false, share = 1, reload = null as number | null } = {}) => {
    const hold = gunHold(id, { inspect: look ? progress : null, look }); rig.position.set(hold.x, hold.y, hold.z); rig.rotation.set(hold.pitch, hold.yaw, hold.roll); rig.updateMatrixWorld(true);
    hands.update(reload, false, undefined, undefined, undefined, { rounds, capacity, open, dt: .016, shot: 0 }, 'improved', look && { look, progress, share }); rig.updateMatrixWorld(true);
  };
  return { id, model, rig, at, magazine: model.getObjectByName(`${id}__magazine`)!, left: model.getObjectByName('reload-hand-left')!, dispose() { hands.dispose(); remove(); } };
}
const places = (gun: ReturnType<typeof held>) => [gun.magazine, gun.left, ...['bolt', 'slide', 'charging-handle'].map(name => gun.model.getObjectByName(`${gun.id}__${name}`)).filter(part => !!part)]
  .flatMap(part => [...part!.position.toArray(), ...part!.quaternion.toArray()]);

it('asks for the three looks with K, Shift and K, and Alt and K, and leaves the rest of Alt to the browser', () => {
  const event = (code: string, altKey = false, metaKey = false) => ({ code, key: '', altKey, metaKey });
  expect(fpsControlKey(event('KeyK', true))).toBe('k'); expect(fpsControlKey(event('KeyR', true))).toBeNull(); expect(fpsControlKey(event('KeyK', false, true))).toBeNull();
  expect(fpsInspectLook({ shiftKey: false, altKey: false })).toBe('over'); expect(fpsInspectLook({ shiftKey: true, altKey: false })).toBe('magazine'); expect(fpsInspectLook({ shiftKey: false, altKey: true })).toBe('chamber');
});

it('offers the two closer looks on the guns drawn for them, and the plain one on every gun', () => {
  for (const { id } of FPS_WEAPONS) { expect(canInspect(id, 'over')).toBe(true); for (const look of ['magazine', 'chamber'] as const) expect(canInspect(id, look), `${id} ${look}`).toBe(GUNS.includes(id)); }
});

describe.each(GUNS)('%s looked at closely', id => {
  it('turns slowly and smoothly, out of its hold and back into it', () => {
    for (const look of ['magazine', 'chamber'] as const) {
      const rest = gunHold(id); expect(gunHold(id, { inspect: 0, look })).toEqual(rest);
      for (const axis of AXES) expect(gunHold(id, { inspect: 1, look })[axis]).toBeCloseTo(rest[axis], 8);
      for (let i = 1; i <= 200; i++) { const a = gunHold(id, { inspect: (i - 1) / 200, look }), b = gunHold(id, { inspect: i / 200, look }); for (const axis of AXES) expect(Math.abs(b[axis] - a[axis]), `${look} ${axis}`).toBeLessThan(.032); }
    }
  });
  it('holds the magazine up in front of the eye, in the hand, and puts everything back', () => {
    const gun = held(id), point = new THREE.Vector3(); gun.at(undefined); const before = places(gun);
    gun.at('magazine', .45); gun.magazine.getWorldPosition(point);
    expect(point.z).toBeLessThan(-.15); expect(Math.abs(point.x)).toBeLessThan(.12); expect(Math.abs(point.y)).toBeLessThan(.12);
    expect(gun.left.position.distanceTo(gun.magazine.position)).toBeCloseTo(inspectLook(id, 'magazine')!.hand.at.length(), 5);
    gun.at('magazine', 1); gun.at(undefined); places(gun).forEach((v, i) => expect(v).toBeCloseTo(before[i], 6)); gun.dispose();
  });
  it('keeps the hand on the magazine for as long as it is out of the gun', () => {
    const gun = held(id); gun.at(undefined); const home = gun.magazine.position.clone(), grip = inspectLook(id, 'magazine')!.hand.at.length();
    for (let i = 0; i <= 200; i++) { gun.at('magazine', i / 200); if (gun.magazine.position.distanceTo(home) > .001) expect(gun.left.position.distanceTo(gun.magazine.position), `${i / 200}`).toBeCloseTo(grip, 3); }
    gun.dispose();
  });
  it('shows a round in the chamber only if there is one, and draws nothing that already stands open', () => {
    const gun = held(id), round = gun.model.getObjectByName(`${id}__chamber-round`)!; gun.at(undefined); expect(round.visible).toBe(false);
    const fore = gun.left.position.clone();
    gun.at('chamber', .5); expect(round.visible).toBe(true); expect(gun.left.position.distanceTo(fore)).toBeGreaterThan(.03);
    gun.at('chamber', .5, { rounds: 0, open: true }); expect(round.visible).toBe(false);
    if (LOCKS_OPEN.has(id)) expect(gun.left.position.distanceTo(fore)).toBeLessThan(1e-6); else expect(gun.left.position.distanceTo(fore)).toBeGreaterThan(.03);
    gun.at('chamber', 1); expect(round.visible).toBe(false); gun.at(undefined); expect(round.visible).toBe(false); gun.dispose();
  });
  it('lets go in step when it is cut short', () => {
    const gun = held(id); gun.at(undefined); const home = gun.magazine.position.clone(); let last = Infinity;
    for (let share = 1; share >= 0; share -= .05) { gun.at('magazine', .45, { share: Math.max(0, share) }); const away = gun.magazine.position.distanceTo(home); expect(away).toBeLessThan(last + 1e-9); last = away; }
    gun.at('magazine', .45, { share: 0 }); expect(gun.magazine.position.distanceTo(home)).toBeLessThan(1e-9); gun.dispose();
  });
});

it.each(SOLID)('counts the rounds of the %s by the holes down its magazine, the lowest dark first', id => {
  const gun = held(id), lit = () => { const mesh = gun.model.getObjectByName('magazine-look-brass') as THREE.Mesh; return Math.min(mesh.geometry.drawRange.count, mesh.geometry.index!.count) / 48; };
  const capacity = FPS_WEAPONS.find(w => w.id === id)!.capacity; let last = Infinity;
  gun.at('magazine', .45); expect(lit()).toBe(5);
  for (let rounds = capacity; rounds >= 0; rounds--) { gun.at('magazine', .45, { rounds }); expect(lit()).toBeLessThanOrEqual(last); expect(lit()).toBe(Math.floor(rounds / capacity * 5 + 1e-6)); last = lit(); }
  expect(last).toBe(0); gun.dispose();
});

it('finds the magazine that is in the gun when two are clamped together', () => {
  const gun = held('mp5-inspired'); gun.model.getObjectByName('mp5-inspired__magazine-pair')!.visible = true; gun.at(undefined); const look = gun.model.getObjectByName('magazine-look')!;
  poseMP5Pair(gun.model, true); gun.at(undefined); expect(look.parent!.parent!.name).toContain('second');
  poseMP5Pair(gun.model, false); gun.at(undefined); expect(look.parent!.parent!.name).toContain('first'); gun.dispose();
});

it('takes the magazine down its well before lifting it, and seats it before letting go', () => {
  for (let i = 0; i <= 400; i++) {
    const beats = magazineBeats(i / 400); if (beats.lift > 0) expect(beats.strip).toBeGreaterThan(.3); if (beats.strip > 0) expect(beats.reach).toBeGreaterThan(.999);
    const chamber = chamberBeats(i / 400); if (chamber.draw > 0) expect(chamber.reach).toBeGreaterThan(.999); expect(chamberBeats(i / 400, true)).toMatchObject({ reach: 0, draw: 0 });
  }
});
