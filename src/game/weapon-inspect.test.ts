import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { FPS_WEAPONS } from './fps-rules';
import { fpsControlKey, fpsInspectLook } from './fps-keybindings';
import { createWeaponHandling } from './fps-viewmodel';
import { LOCKS_OPEN } from './fps-weapon-motion';
import { fitMagazineAmmo } from './magazine-ammo';
import { poseMP5Pair } from './mp5-model';
import { buildServiceWeapon } from './service-weapon-models';
import { gunHold } from './weapon-hold';
import { openLoadedPort } from './weapon-action';
import { canInspect, chamberBeats, COVER_LIFT, inspectCues, inspectLook, lookFor, magazineBeats, type InspectLook } from './weapon-inspect';

const GUNS = ['p30-inspired', 'm16-inspired', 'ff-scar-l', 'ff-scar-h', 'ff-longwatch', 'g36-inspired', 'xm8-inspired', 'mp5-inspired', 'sar21-inspired', 'ultimax-inspired',
  'ff-oicw', 'ff-oicw-launcher', 'ff-intervention', 'cc-gatekeeper', 'cc-network', 'cc-qts11'];
const BELTS = ['mag-inspired', 'mg4-inspired', 'cis50-inspired'], QTS_LAUNCHER = 'cc-qts11-launcher';
/** The firing hand works its bolt; and the bolt that waits open, with nothing to draw while there is a round. */
const BY_HAND = 'ff-intervention', WAITS_OPEN = 'ultimax-inspired';
const SOLID = GUNS.filter(id => !['g36-inspired', 'xm8-inspired', 'sar21-inspired', WAITS_OPEN].includes(id));
const files = new Map<string, THREE.Group>();
for (const id of ['sar21-inspired', WAITS_OPEN]) {
  const bytes = readFileSync(`public/models/field-kit/${id}.glb`);
  files.set(id, openLoadedPort((await new GLTFLoader().register(parser => ({ name: 'no-textures', loadMaterial: async (index: number) => { const material = new THREE.MeshStandardMaterial(); material.name = parser.json.materials[index].name; return material; } })).parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, '')).scene, id));
}
const build = (id: string) => files.get(id)?.clone(true) ?? buildServiceWeapon(id)!;
const AXES = ['x', 'y', 'z', 'pitch', 'yaw', 'roll'] as const;
function held(id: string) {
  const index = FPS_WEAPONS.findIndex(w => w.id === id), model = build(id), remove = fitMagazineAmmo(model, id, FPS_WEAPONS[index].capacity);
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

it('offers all three looks on every gun, and a grenade with no magazine where its bolt is', () => {
  for (const { id } of FPS_WEAPONS) for (const look of ['over', 'magazine', 'chamber'] as const) expect(canInspect(id, lookFor(id, look)), `${id} ${look}`).toBe(true);
  expect([...GUNS, ...BELTS, QTS_LAUNCHER].sort()).toEqual(FPS_WEAPONS.map(w => w.id).sort());
  expect(lookFor(QTS_LAUNCHER, 'magazine')).toBe('chamber'); expect(lookFor('cc-qts11', 'magazine')).toBe('magazine');
});

it('sounds like what moves', () => {
  expect(inspectCues('ff-oicw', 'magazine', false).map(c => c[1])).toEqual(['MAG OUT', 'MAG IN']); expect(inspectCues('ff-oicw', 'chamber', false).map(c => c[1])).toEqual(['BOLT BACK', 'CHAMBER']);
  expect(inspectCues(WAITS_OPEN, 'chamber', true)).toEqual([]); expect(inspectCues('mag-inspired', 'magazine', false)).toEqual([]); expect(inspectCues('mag-inspired', 'chamber', true).map(c => c[1])).toEqual(['SEAT MAG']);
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
    gun.at('magazine', .45); new THREE.Box3().setFromObject(gun.magazine).getCenter(point);
    expect(point.z).toBeLessThan(-.15); expect(Math.abs(point.x)).toBeLessThan(.12); expect(Math.abs(point.y)).toBeLessThan(.17);
    expect(gun.left.position.distanceTo(gun.magazine.position)).toBeCloseTo(inspectLook(id, 'magazine')!.hand.at.length(), 5);
    gun.at('magazine', 1); gun.at(undefined); places(gun).forEach((v, i) => expect(v).toBeCloseTo(before[i], 6)); gun.dispose();
  });
  it('keeps the hand on the magazine for as long as it is out of the gun', () => {
    const gun = held(id); gun.at(undefined); const home = gun.magazine.position.clone(), grip = inspectLook(id, 'magazine')!.hand.at.length();
    for (let i = 0; i <= 200; i++) { gun.at('magazine', i / 200); if (gun.magazine.position.distanceTo(home) > .001) expect(gun.left.position.distanceTo(gun.magazine.position), `${i / 200}`).toBeCloseTo(grip, 3); }
    gun.dispose();
  });
  it.skipIf(id === BY_HAND || id === WAITS_OPEN)('shows a round in the chamber only if there is one, and draws nothing that already stands open', () => {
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

it('cuts a real port in the two guns that come as files, once', () => {
  for (const id of files.keys()) { const gun = held(id); expect(gun.model.getObjectByName(`${id}__bolt`)).toBeDefined(); const parts = gun.model.children.length; openLoadedPort(gun.model, id); expect(gun.model.children.length).toBe(parts); gun.dispose(); }
});

it('has the Ultimax wait with its bolt back while there is a round, and shut on an empty drum', () => {
  const gun = held(WAITS_OPEN), bolt = gun.model.getObjectByName(`${WAITS_OPEN}__bolt`)!, round = gun.model.getObjectByName(`${WAITS_OPEN}__port-round`)!; gun.at(undefined); const fore = gun.left.position.clone();
  expect(bolt.position.z).toBeCloseTo(.066, 6);
  gun.at('chamber', .5); expect(round.visible).toBe(true); expect(gun.left.position.distanceTo(fore)).toBeLessThan(1e-6);
  gun.at(undefined, 0, { rounds: 0, open: true }); expect(bolt.position.z).toBe(0);
  gun.at('chamber', .5, { rounds: 0, open: true }); expect(round.visible).toBe(false); expect(bolt.position.z).toBeGreaterThan(.02); expect(gun.left.position.distanceTo(fore)).toBeGreaterThan(.03); gun.dispose();
});

it('goes round the back of a drum with its holes', () => {
  const gun = held(WAITS_OPEN), capacity = FPS_WEAPONS.find(w => w.id === WAITS_OPEN)!.capacity, lit = () => (gun.model.getObjectByName('magazine-look-brass') as THREE.Mesh).geometry.drawRange.count / 48;
  gun.at('magazine', .45); expect(lit()).toBe(9); gun.at('magazine', .45, { rounds: capacity / 2 }); expect(lit()).toBe(4); gun.at('magazine', .45, { rounds: 0 }); expect(lit()).toBe(0); gun.dispose();
});

it.each([BY_HAND, QTS_LAUNCHER])('lifts and draws the bolt of the %s with the firing hand, which leaves it open to be seen', id => {
  const gun = held(id), right = gun.model.getObjectByName('reload-hand-right')!, handle = gun.model.getObjectByName(`${id}__charging-handle`)!, round = gun.model.getObjectByName(`${id}__chamber-round`)!;
  gun.at(undefined); const grip = right.position.clone(), fore = gun.left.position.clone(), home = handle.position.clone();
  for (let i = 0; i <= 200; i++) {
    gun.at('chamber', i / 200); const drawn = handle.position.z - home.z;
    // Up before it is back, and never pulled by nobody.
    if (drawn > 1e-4) expect(handle.rotation.z, `${i / 200}`).toBeCloseTo(.9, 3);
    if (drawn > 1e-4 && drawn < inspectLook(id, 'chamber')!.draw - 1e-4) expect(right.position.distanceTo(grip), `${i / 200}`).toBeGreaterThan(.06);
    expect(gun.left.position.distanceTo(fore)).toBeLessThan(1e-6);
  }
  gun.at('chamber', .48); expect(right.position.distanceTo(grip)).toBeLessThan(.02); expect(round.visible).toBe(true);
  gun.at('chamber', .48, { rounds: 0, open: true }); expect(round.visible).toBe(false);
  gun.at('chamber', 1); gun.at(undefined); expect(handle.position.distanceTo(home)).toBeLessThan(1e-9); expect(handle.rotation.z).toBeCloseTo(0, 9); expect(right.position.distanceTo(grip)).toBeLessThan(1e-9); gun.dispose();
});

it('opens the hatch over the Peace Offering launcher\'s port as its bolt is drawn', () => {
  const gun = held('ff-oicw-launcher'), hatch = gun.model.getObjectByName('ff-oicw-launcher__port-hatch')!; gun.at(undefined); expect(hatch.rotation.z).toBe(0);
  gun.at('chamber', .5); expect(hatch.rotation.z).toBeLessThan(-1.5); gun.at(undefined); expect(hatch.rotation.z).toBe(0); gun.dispose();
});

describe.each(BELTS)('%s looked at closely', id => {
  const shown = (gun: ReturnType<typeof held>, name: string) => { const all: THREE.Object3D[] = []; gun.model.traverse(o => { if (o.name === name && o.visible) all.push(o); }); return all.length; };
  it('shows the belt folded in its box, going down as it is fired, with the box where it hangs', () => {
    const gun = held(id), capacity = FPS_WEAPONS.find(w => w.id === id)!.capacity; gun.at(undefined); const home = gun.magazine.position.clone(); let last = Infinity;
    for (let rounds = capacity; rounds >= 0; rounds -= 5) { gun.at('magazine', .45, { rounds }); const now = shown(gun, 'box-window-fold'); expect(now).toBeLessThanOrEqual(last); if (rounds) expect(now).toBeGreaterThan(0); last = now; }
    expect(last).toBe(0); expect(gun.magazine.position.distanceTo(home)).toBeLessThan(1e-9);
    gun.at('magazine', .45); expect(shown(gun, 'box-window-fold')).toBe(7); const under = new THREE.Box3(); gun.magazine.traverse(o => { if (o instanceof THREE.Mesh) { let on = true; for (let p: THREE.Object3D | null = o; p && p !== gun.magazine; p = p.parent) on &&= p.visible; if (on) under.union(new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position as THREE.BufferAttribute).applyMatrix4(new THREE.Matrix4().multiplyMatrices(gun.magazine.matrixWorld.clone().invert(), o.matrixWorld))); } });
    const below = under.min.y - (gun.left.position.y - gun.magazine.position.y); expect(below).toBeGreaterThan(.01); expect(below).toBeLessThan(.03); gun.dispose();
  });
  it('lifts the cover to show the belt in the tray, or an empty one, and shuts it again', () => {
    const gun = held(id), cover = gun.model.getObjectByName(`${id}__feed-cover`)!, tray = `${id}__tray-round`; gun.at(undefined); const shut = cover.quaternion.clone();
    gun.at('chamber', .5); expect(cover.quaternion.angleTo(shut)).toBeCloseTo(COVER_LIFT, 5); expect(shown(gun, tray)).toBeGreaterThan(1);
    gun.at('chamber', .5, { rounds: 2 }); expect(shown(gun, tray)).toBe(2); gun.at('chamber', .5, { rounds: 0, open: true }); expect(cover.quaternion.angleTo(shut)).toBeCloseTo(COVER_LIFT, 5); expect(shown(gun, tray)).toBe(0);
    gun.at('chamber', 1); expect(cover.quaternion.angleTo(shut)).toBeLessThan(1e-6); gun.at(undefined); expect(shown(gun, tray)).toBe(0); gun.dispose();
  });
});
