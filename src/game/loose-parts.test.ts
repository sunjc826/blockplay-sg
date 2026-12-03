import * as THREE from 'three';
import { expect, it } from 'vitest';
import { buildServiceWeapon } from './service-weapon-models';
import { createWeaponHandling } from './fps-viewmodel';
import { FPS_WEAPONS } from './fps-rules';
import { disposeModel } from './armory-visuals';
import { fitWeaponAccessories } from './weapon-accessory-models';
import { boltStroke, LOOSE_PARTS, stepHinge } from './loose-parts';

const dt = 1 / 60, family = (id: string) => FPS_WEAPONS.findIndex(spec => spec.id === id);
function held(id: string, fit?: (model: THREE.Group) => void) {
  const index = family(id), spec = FPS_WEAPONS[index], model = buildServiceWeapon(id)!; fit?.(model);
  const handling = createWeaponHandling(model, index);
  let shot = 0;
  const frame = (fire = false, time = dt) => { if (fire) shot++; handling.update(null, false, undefined, undefined, undefined, { rounds: spec.capacity, capacity: spec.capacity, dt: time, shot }); };
  return { model, spec, handling, frame, done: () => { handling.dispose(); disposeModel(model); } };
}

it('a hinge on a stop only lifts, lands with a bounce and comes to rest at exactly zero', () => {
  const hinge = { angle: 0, speed: 2 }, spec = LOOSE_PARTS.handle; let peak = 0, low = 0;
  for (let i = 0; i < 240; i++) { stepHinge(hinge, dt, spec); peak = Math.max(peak, hinge.angle); low = Math.min(low, hinge.angle); }
  expect(peak).toBeGreaterThan(.01); expect(peak).toBeLessThanOrEqual(spec.limit); expect(low).toBe(0);
  expect(hinge).toEqual({ angle: 0, speed: 0 });
  // A free one swings both ways.
  const free = { angle: 0, speed: 1 }; let most = 0, least = 0;
  for (let i = 0; i < 120; i++) { stepHinge(free, dt, LOOSE_PARTS.sling); most = Math.max(most, free.angle); least = Math.min(least, free.angle); }
  expect(most).toBeGreaterThan(.05); expect(least).toBeLessThan(-.03);
});

for (const id of ['mag-inspired', 'mg4-inspired']) it(`${id}: the folded carrying handle and bipod legs rattle with each shot and settle`, () => {
  const f = held(id), handle = f.model.getObjectByName(`${id}__carry-handle`)!, legs = ['left', 'right'].map(side => f.model.getObjectByName(`${id}__bipod-${side}-fold`)).filter(leg => !!leg);
  expect(handle).toBeDefined(); expect(legs.length).toBe(id === 'mag-inspired' ? 2 : 0);
  const restHandle = handle.rotation.z, restLegs = legs.map(leg => leg.rotation.x);
  for (let i = 0; i < 10; i++) f.frame();
  expect(f.handling.looseParts).toEqual({ handle: 0, legs: [0, 0], sling: null, cover: null });
  let handlePeak = 0; const legPeaks = [0, 0];
  for (let shot = 0; shot < 4; shot++) for (let i = 0; i < 6; i++) {
    f.frame(i === 0);
    handlePeak = Math.max(handlePeak, handle.rotation.z - restHandle);
    legs.forEach((leg, n) => { legPeaks[n] = Math.max(legPeaks[n], leg.rotation.x - restLegs[n]); expect(leg.rotation.x).toBeGreaterThanOrEqual(restLegs[n] - 1e-12); });
    expect(handle.rotation.z).toBeGreaterThanOrEqual(restHandle);
  }
  expect(handlePeak).toBeGreaterThan(.02); expect(handlePeak).toBeLessThanOrEqual(LOOSE_PARTS.handle.limit + 1e-9);
  legs.forEach((_, n) => { const peak = legPeaks[n]; expect(peak).toBeGreaterThan(.008); expect(peak).toBeLessThanOrEqual(LOOSE_PARTS.leg.limit + 1e-9); });
  if (legs.length) expect(legPeaks[0]).not.toBeCloseTo(legPeaks[1], 4);
  for (let i = 0; i < 300; i++) f.frame();
  expect(handle.rotation.z).toBe(restHandle); legs.forEach((leg, n) => expect(leg.rotation.x).toBeCloseTo(restLegs[n], 12));
  expect(f.handling.looseParts).toEqual({ handle: 0, legs: [0, 0], sling: null, cover: null });
  // Mid-rattle, a frame without time (the gun put away) lays everything back.
  f.frame(true); f.frame(); expect(f.handling.looseParts.handle).toBeGreaterThan(0);
  f.frame(false, 0);
  expect(handle.rotation.z).toBe(restHandle); legs.forEach((leg, n) => expect(leg.rotation.x).toBeCloseTo(restLegs[n], 12));
  f.done();
});

it('deployed bipod legs stand still under fire', () => {
  const id = 'mag-inspired', f = held(id), index = family(id), spec = f.spec;
  const prone = { prone: true, grounded: true, speed: 0, eyeHeight: .4, dt: .1 };
  for (let i = 0; i < 80; i++) f.handling.update(null, false, prone, undefined, undefined, { rounds: spec.capacity, capacity: spec.capacity, dt: .1, shot: 0 });
  expect(f.handling.bipodDeployment).toBe(1); expect(index).toBe(3);
  const leg = f.model.getObjectByName(`${id}__bipod-left-fold`)!, stood = leg.rotation.x;
  for (let shot = 1; shot < 5; shot++) for (let i = 0; i < 4; i++) {
    f.handling.update(null, false, { ...prone, dt }, undefined, undefined, { rounds: spec.capacity, capacity: spec.capacity, dt, shot });
    expect(leg.rotation.x).toBe(stood);
  }
  f.done();
});

for (const id of ['m16-inspired']) it(`${id}: a fitted canvas sling swings on its swivels and hangs still again`, () => {
  let undress = () => {};
  const f = held(id, model => { undress = fitWeaponAccessories(model, { id, accessories: { sling: true } } as never); });
  const strap = f.model.getObjectByName(`${id.split('-')[0]}-canvas-sling`) as THREE.Mesh, buckle = f.model.getObjectByName(`${strap.name}-buckle`)!;
  const home = strap.position.clone(), turn = strap.quaternion.clone(), buckleHome = buckle.position.clone();
  // The two ends stay on the gun however it swings: only the belly moves.
  strap.geometry.computeBoundingBox(); const box = strap.geometry.boundingBox!;
  const end = (z: number) => new THREE.Vector3(0, 0, 0).set((box.min.x + box.max.x) / 2, 0, z);
  const ends = (() => {
    const at = strap.geometry.attributes.position, found: THREE.Vector3[] = [];
    for (const z of [box.min.z, box.max.z]) { let y = 0, n = 0; for (let i = 0; i < at.count; i++) if (Math.abs(at.getZ(i) - z) < .004) { y += at.getY(i); n++; } found.push(end(z).setY(y / n)); }
    return found;
  })();
  const onGun = () => ends.map(point => strap.localToWorld(point.clone()));
  f.model.updateMatrixWorld(true); const pinned = onGun();
  for (let i = 0; i < 5; i++) f.frame();
  expect(f.handling.looseParts.sling).toBe(0);
  let widest = 0, moved = 0;
  for (let shot = 0; shot < 6; shot++) for (let i = 0; i < 8; i++) {
    f.frame(i === 0); widest = Math.max(widest, Math.abs(f.handling.looseParts.sling!)); moved = Math.max(moved, buckle.position.distanceTo(buckleHome));
    f.model.updateMatrixWorld(true); onGun().forEach((point, n) => expect(point.distanceTo(pinned[n])).toBeLessThan(.004));
  }
  expect(widest).toBeGreaterThan(.02); expect(widest).toBeLessThanOrEqual(LOOSE_PARTS.sling.limit); expect(moved).toBeGreaterThan(.0015);
  // Swinging the gun sideways swings it without a shot.
  for (let i = 0; i < 2000; i++) f.frame();
  expect(f.handling.looseParts.sling).toBe(0); expect(strap.position.distanceTo(home)).toBe(0); expect(strap.quaternion.angleTo(turn)).toBe(0);
  for (let i = 0; i < 6; i++) { f.model.position.x = i % 2 ? .02 : 0; f.model.updateMatrixWorld(true); f.frame(); }
  expect(Math.abs(f.handling.looseParts.sling!)).toBeGreaterThan(.005);
  f.done(); undress();
});

it('the M16\'s ejection-port cover is shut until the first shot, flies open and shivers on later ones', () => {
  const id = 'm16-inspired', f = held(id), cover = f.model.getObjectByName(`${id}__dust-cover`)!, shut = cover.rotation.z;
  for (let i = 0; i < 20; i++) f.frame();
  expect(cover.rotation.z).toBe(shut); expect(f.handling.looseParts.cover).toEqual({ open: false, angle: 0 });
  f.frame(true); expect(f.handling.looseParts.cover!.open).toBe(true);
  const open = shut - LOOSE_PARTS.cover.open;
  for (let i = 0; i < 120; i++) { f.frame(); expect(cover.rotation.z).toBeGreaterThanOrEqual(open - 1e-12); expect(cover.rotation.z).toBeLessThanOrEqual(shut + 1e-12); }
  expect(cover.rotation.z).toBe(open);
  // It stays open; another shot only makes it shiver against its stop.
  let lift = 0; f.frame(true);
  for (let i = 0; i < 6; i++) { f.frame(); lift = Math.max(lift, cover.rotation.z - open); }
  expect(lift).toBeGreaterThan(.02); expect(lift).toBeLessThan(.5);
  for (let i = 0; i < 120; i++) f.frame();
  expect(cover.rotation.z).toBe(open);
  f.done(); expect(cover.rotation.z).toBe(shut);
});

it('a bolt is thrown back fast and runs home, once per shot', () => {
  expect(boltStroke(0)).toBe(0); expect(boltStroke(.021)).toBeCloseTo(1, 6); expect(boltStroke(.07)).toBe(0); expect(boltStroke(Infinity)).toBe(0); expect(boltStroke(-1)).toBe(0);
  for (let t = .001; t < .07; t += .003) { expect(boltStroke(t)).toBeGreaterThan(0); expect(boltStroke(t)).toBeLessThanOrEqual(1); }
});

for (const id of ['ff-scar-l', 'ff-scar-h', 'p30-inspired', 'm16-inspired']) it(`${id}: the charging handle ${id === 'm16-inspired' ? 'stays put' : 'travels with the bolt'} when it fires`, () => {
  const f = held(id), step = 1 / 240, moves = id !== 'm16-inspired';
  const slide = id === 'p30-inspired' ? f.model.getObjectByName(`${id}__slide`)! : undefined, slideHome = slide?.position.z ?? 0;
  for (let i = 0; i < 10; i++) f.frame(false, step);
  expect(f.handling.actionTravel).toBe(0);
  let back = 0, slideBack = 0; f.frame(true, step);
  for (let i = 0; i < 40; i++) { f.frame(false, step); back = Math.max(back, f.handling.actionTravel); if (slide) slideBack = Math.max(slideBack, slide.position.z - slideHome); }
  if (moves) { expect(back).toBeGreaterThan(.02); expect(back).toBeLessThan(.07); } else expect(back).toBe(0);
  if (slide) expect(slideBack).toBeCloseTo(back, 9);
  expect(f.handling.actionTravel).toBe(0); if (slide) expect(slide.position.z).toBe(slideHome);
  f.done();
});
