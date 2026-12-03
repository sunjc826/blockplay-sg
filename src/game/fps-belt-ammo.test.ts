import * as THREE from 'three';
import { expect, it } from 'vitest';
import { buildServiceWeapon } from './service-weapon-models';
import { createWeaponHandling } from './fps-viewmodel';
import { advanceWeapon, beginReload, fireWeapon, FPS_WEAPONS, interruptReload, magazineRounds, type WeaponState } from './fps-rules';
import { disposeModel } from './armory-visuals';
import { BELT_SWAY } from './fps-belt-reload';

for (const family of [3, 4, 7]) {
  const spec = FPS_WEAPONS[family];
  function fixture() {
    const model = buildServiceWeapon(spec.id)!, handling = createWeaponHandling(model, family);
    const rounds = model.getObjectsByProperty('name', `${spec.id}__belt-round`);
    return { model, handling, rounds, done: () => { handling.dispose(); disposeModel(model); } };
  }
  it(`${spec.name}: drains every tail cartridge and its links, leaving the last round at the feed tray`, () => {
    const f = fixture(), homes = f.rounds.map(round => round.position.clone()), n = f.rounds.length;
    expect(n).toBe(family === 7 ? 6 : 8);
    const port = f.model.getObjectByName(`${spec.id}__feed-mouth`) ?? f.model.getObjectByName(`${spec.id}__feed-port`)!;
    const lastCase = f.rounds[n - 1].getObjectByName(`${spec.id}__belt-case`)!;
    f.model.updateMatrixWorld(true);
    expect(new THREE.Box3().setFromObject(lastCase).max.x).toBeLessThan(new THREE.Box3().setFromObject(port).min.x + .001);
    const render = (remaining: number) => f.handling.update(null, false, undefined, undefined, undefined, { rounds: remaining, capacity: spec.capacity });
    render(spec.capacity); expect(f.handling.beltAmmo).toEqual({ total: n, remaining: n, visible: n });
    render(n); expect(f.rounds.every(round => round.visible)).toBe(true);
    for (let remaining = n - 1; remaining >= 0; remaining--) {
      render(remaining);
      expect(f.handling.beltAmmo?.visible).toBe(remaining);
      f.rounds.forEach((round, i) => {
        expect(round.visible).toBe(i >= n - remaining);
        expect(round.position.distanceTo(homes[i])).toBeLessThan(1e-9);
        // Cartridge case, projectile and link inherit the same visibility.
        let drawn = 0; round.traverseVisible(node => { if (node instanceof THREE.Mesh) drawn++; });
        expect(drawn).toBe(round.visible ? 3 : 0);
      });
    }
    render(spec.capacity); expect(f.rounds.every(round => round.visible)).toBe(true);
    render(0); f.handling.dispose(); expect(f.rounds.every(round => round.visible)).toBe(true);
    disposeModel(f.model);
  });

  it(`${spec.name}: a shot pulls the belt one round toward the feed, then it lies still`, () => {
    const f = fixture(), homes = f.rounds.map(round => round.position.clone()), n = f.rounds.length;
    const render = (remaining: number, cycle?: number) => f.handling.update(null, false, undefined, undefined, undefined, { rounds: remaining, capacity: spec.capacity, cycle });
    const feedEnd = homes[n - 1], gap = (i: number) => f.rounds[i].position.distanceTo(feedEnd);
    // At the shot every round is where the one ahead of it was, and a new one is at the box.
    render(spec.capacity - 1, 0); expect(f.handling.beltFeed).toBe(0);
    for (let i = 1; i < n; i++) expect(f.rounds[i].position.distanceTo(homes[i - 1])).toBeLessThan(1e-9);
    expect(f.rounds[0].position.distanceTo(homes[0])).toBeCloseTo(homes[1].distanceTo(homes[0]), 9);
    expect(f.rounds.every(round => round.visible)).toBe(true);
    // It only ever moves toward the feed, and has arrived before the next shot.
    let last = f.rounds.map((_, i) => gap(i));
    for (let cycle = .05; cycle <= 1.0001; cycle += .05) {
      render(spec.capacity - 1, cycle);
      f.rounds.forEach((_, i) => { expect(gap(i)).toBeLessThanOrEqual(last[i] + .0035); });
      last = f.rounds.map((_, i) => gap(i));
    }
    expect(f.handling.beltFeed).toBe(1);
    f.rounds.forEach((round, i) => expect(round.position.distanceTo(homes[i])).toBeLessThan(1e-9));
    // The tail follows: with three left, they start from the places of the last four's first three.
    render(3, 0);
    f.rounds.forEach((round, i) => {
      expect(round.visible).toBe(i >= n - 3);
      if (round.visible) expect(round.position.distanceTo(homes[i - 1])).toBeLessThan(1e-9);
    });
    // A reload owns the belt: no feed motion under it.
    f.handling.update(.1, false, undefined, undefined, { magazineOut: false, pending: false, capacity: spec.capacity, saved: 0 }, { rounds: 3, capacity: spec.capacity, cycle: 0 });
    expect(f.handling.beltFeed).toBe(1);
    f.done();
  });

  it(`${spec.name}: a shot shakes the rounds on the belt, each its own way, and they settle`, () => {
    const f = fixture(), homes = f.rounds.map(round => round.position.clone()), turns = f.rounds.map(round => round.quaternion.clone()), n = f.rounds.length;
    const dt = 1 / 60, interval = spec.interval;
    const frame = (cooldown: number, rounds = spec.capacity - 1) => f.handling.update(null, false, undefined, undefined, undefined,
      { rounds, capacity: spec.capacity, dt, ...(cooldown > 0 ? { cycle: 1 - cooldown / interval } : {}) });
    // Nothing moves until the gun fires.
    for (let i = 0; i < 10; i++) frame(0);
    expect(f.handling.beltSway).toBe(0);
    f.rounds.forEach((round, i) => expect(round.position.distanceTo(homes[i])).toBe(0));
    // A burst: the belt has fed again by the end of each shot, so what is left is the shake.
    let peak = 0; const tilts = f.rounds.map(() => 0);
    for (let shot = 0; shot < 5; shot++) for (let cooldown = interval; cooldown > -dt; cooldown -= dt) {
      frame(Math.max(0, cooldown)); peak = Math.max(peak, f.handling.beltSway!);
      f.rounds.forEach((round, i) => { tilts[i] = Math.max(tilts[i], round.quaternion.angleTo(turns[i])); });
    }
    expect(peak).toBeGreaterThan(.0015); expect(peak).toBeLessThanOrEqual(BELT_SWAY.limit + 1e-9);
    const shaken = f.rounds.map((round, i) => round.position.clone().sub(homes[i]));
    expect(tilts.filter(tilt => tilt > .02).length).toBeGreaterThan(n / 2); expect(Math.max(...tilts)).toBeLessThanOrEqual(.3 + 1e-9);
    // The round in the tray is held; the loose ones move more, and not in step.
    const loose = Math.max(...shaken.slice(0, n - 2).map(offset => offset.length()));
    expect(shaken[n - 1].length()).toBeLessThan(loose * .5);
    const distinct = new Set(shaken.slice(0, n - 1).map(offset => offset.length().toFixed(5)));
    expect(distinct.size).toBeGreaterThan(n / 2);
    // Left alone it dies away to exactly where it was authored.
    for (let i = 0; i < 240; i++) frame(0);
    expect(f.handling.beltSway).toBe(0);
    f.rounds.forEach((round, i) => { expect(round.position.distanceTo(homes[i])).toBe(0); expect(round.quaternion.angleTo(turns[i])).toBe(0); });
    // Throwing the gun about swings the belt without a shot; a reload stills it.
    for (let i = 0; i < 6; i++) { f.model.position.x = i % 2 ? .03 : 0; f.model.updateMatrixWorld(true); frame(0); }
    expect(f.handling.beltSway).toBeGreaterThan(.0005);
    f.handling.update(.1, false, undefined, undefined, { magazineOut: false, pending: false, capacity: spec.capacity, saved: 0 }, { rounds: 3, capacity: spec.capacity, dt });
    expect(f.handling.beltSway).toBe(0);
    f.done();
  });

  it(`${spec.name}: hides an extracted belt, threads fresh rounds before seating, and resumes interrupted reloads`, () => {
    const f = fixture(), state: WeaponState = { magazine: 3, reserve: spec.capacity * 2, chambered: true, cooldown: 0, reloadRemaining: 0 };
    const render = (progress: number | null, pending = false) => f.handling.update(progress, false, undefined, undefined,
      { magazineOut: state.magazineOut === true, pending, capacity: spec.capacity, saved: state.reloadSaved ?? 0 },
      { rounds: magazineRounds(state, spec), capacity: spec.capacity });
    expect(fireWeapon(state, family)).toBe(true); render(null);
    expect(f.handling.beltAmmo?.visible).toBe(2); // Open bolt: every remaining round is in the belt.
    beginReload(state, family); advanceWeapon(state, family, spec.reload * .4); render(.4);
    expect(state.magazineOut).toBe(true); expect(f.handling.beltAmmo?.visible).toBe(0);
    interruptReload(state, family); render(null); expect(f.handling.beltAmmo?.visible).toBe(0);
    // A fresh box can be held/threaded even though its ammo is not yet seated.
    render(.6, true); expect(state.magazine).toBe(0);
    expect(f.handling.beltAmmo?.visible).toBe(f.rounds.length);
    expect(f.rounds[0].position.distanceTo(f.rounds[f.rounds.length - 1].position)).toBeGreaterThan(.01);
    beginReload(state, family); advanceWeapon(state, family, spec.reload); render(null);
    expect(state.magazine).toBe(spec.capacity); expect(f.handling.beltAmmo?.visible).toBe(f.rounds.length);
    // Ready/charging animation and a switch away/back retain the actual tail.
    state.magazine = 1; render(null); f.model.visible = false;
    f.handling.update(null, false, undefined, .5, undefined, { rounds: 1, capacity: spec.capacity });
    f.model.visible = true; expect(f.handling.beltAmmo?.visible).toBe(1);
    expect(f.rounds[f.rounds.length - 1].visible).toBe(true);
    f.done();
  });
}
