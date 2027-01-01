import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ARMORY_CATALOG, ITEM_TIERS, itemById, tierRank } from './armory-catalog';
import { createProfile, equip, resolveLoadout } from './armory-state';
import { resolveEffectStyle } from './fps-effect-styles';
import { gunfireReports } from './gunfire-reports';
import { gunshotTone } from './gunshot-audio';
import { accessorySpreadScale, hasLaser, hasLight, hipSpreadScale, muzzleSignature } from './weapon-accessories';
import { fitWeaponAccessories, LASER_EMITTER, LIGHT_EMITTER, muzzleSocket, MUZZLE_EXIT } from './weapon-accessory-models';
import { buildSightHousing } from './weapon-sight-housings';
import { fitWeaponOptic, getWeaponSight } from './weapon-optics';
import { buildServiceWeapon } from './service-weapon-models';
import { hardwareByPart } from './weapon-hardware';
import { railDeviceAim, railZero } from './weapon-rail-effects';
import { gunHold, wallHold } from './weapon-hold';
import { FPS_WEAPONS } from './fps-rules';

const resolved = (id: string) => {
  const item = itemById(id)!, base = createProfile();
  return resolveLoadout(equip({ ...base, owned: [...base.owned, id] }, id, item.family!)).weapons[item.family!];
};

describe('what an accessory does', () => {
  it('halves the hip cone with a laser and leaves aimed fire alone', () => {
    expect(hipSpreadScale({ rail: 'laser' })).toBe(.5);
    expect(hipSpreadScale({ rail: 'laser-light' })).toBe(.5);
    expect(hipSpreadScale({ rail: 'light' })).toBe(1);
    expect(hipSpreadScale({ brace: true })).toBe(.75);
    expect(hipSpreadScale({ rail: 'laser', brace: true })).toBeCloseTo(.375);
    expect(accessorySpreadScale({ rail: 'laser' }, 0)).toBe(.5);
    expect(accessorySpreadScale({ rail: 'laser' }, 1)).toBe(1);
    expect(accessorySpreadScale(undefined, 0)).toBe(1);
  });
  it('tells a laser from a light', () => {
    expect([hasLaser({ rail: 'laser' }), hasLight({ rail: 'laser' })]).toEqual([true, false]);
    expect([hasLaser({ rail: 'light' }), hasLight({ rail: 'light' })]).toEqual([false, true]);
    expect([hasLaser({ rail: 'laser-light' }), hasLight({ rail: 'laser-light' })]).toEqual([true, true]);
  });
  it('quietens and hides a suppressed shot, and makes a compensated one louder and brighter', () => {
    const bare = muzzleSignature(), can = muzzleSignature('suppressor'), comp = muzzleSignature('compensator');
    expect(can.flare).toBeLessThan(bare.flare * .2); expect(can.report).toBeLessThan(bare.report); expect(can.heat).toBeLessThan(bare.heat);
    expect(comp.flare).toBeGreaterThan(bare.flare); expect(comp.report).toBeGreaterThan(bare.report);
  });
});

describe('how a suppressed shot sounds', () => {
  it('is quieter at the ear and loses most of its crack and echo', () => {
    const bare = gunshotTone(9, 32, 0, true), can = gunshotTone(9, 32, 0, true, 'suppressor');
    expect(can.level).toBeLessThan(bare.level);
    expect(can.crack).toBeLessThan(bare.crack * .5);
    expect(can.tail).toBeLessThan(bare.tail * .5);
  });
  it('falls out of earshot far sooner than a bare muzzle', () => {
    expect(gunshotTone(5.56, 39, 250).level).toBeGreaterThan(0);
    expect(gunshotTone(5.56, 39, 250, false, 'suppressor').level).toBeLessThan(gunshotTone(5.56, 39, 250).level * .5);
  });
  it('is heard by other players as suppressed when the host says so', () => {
    const last = new Map<string, number>(), listener = { x: 0, y: 0, z: 0 };
    const shooter = { id: 'p2', x: 20, y: 0, z: 0, shots: 0, weapon: 0, muzzle: 'suppressor' as const };
    gunfireReports([shooter], last, 'p1', listener);
    const [report] = gunfireReports([{ ...shooter, shots: 1 }], last, 'p1', listener);
    expect(report.muzzle).toBe('suppressor');
  });
  it('draws a smaller flash from the effect style', () => {
    expect(resolveEffectStyle({ variant: 'p30-silent' }).flare.size).toBeLessThan(resolveEffectStyle({ variant: 'p30-issued' }).flare.size * .2);
    expect(resolveEffectStyle({ variant: 'p30-chiong' }).flare.size).toBeGreaterThan(resolveEffectStyle({ variant: 'p30-issued' }).flare.size);
  });
});

describe('the models', () => {
  it('fits the surplus M16 sling below its iron sight and removes it between previews', () => {
    const model = buildServiceWeapon('m16-inspired')!;
    const rifle = resolved('m16-ex-wife');
    expect(rifle.accessories).toEqual({ sling: true });
    expect(rifle.optic).toBe('iron');
    const remove = fitWeaponAccessories(model, rifle);
    expect(model.getObjectByName('m16-canvas-sling')).toBeDefined();
    expect(hardwareByPart('m16-ex-wife').get('fitted:handling')?.kind).toBe('sling');
    remove();
    expect(model.getObjectByName('m16-canvas-sling')).toBeUndefined();
  });
  it('moves the muzzle exit to the end of a can, past the authored socket', () => {
    const model = buildServiceWeapon('p30-inspired')!;
    const remove = fitWeaponAccessories(model, resolved('p30-silent'));
    const exit = model.getObjectByName(MUZZLE_EXIT)!, socket = model.getObjectByName('p30-inspired__socket_muzzle')!;
    expect(muzzleSocket(model, 'p30-inspired')).toBe(exit);
    expect(exit.position.z).toBeLessThan(socket.position.z - .12);
    remove();
    expect(model.getObjectByName(MUZZLE_EXIT)).toBeUndefined();
    expect(muzzleSocket(model, 'p30-inspired')).toBe(socket);
  });
  it('gives a laser-light both emitters, forward of the housing', () => {
    const model = buildServiceWeapon('p30-inspired')!;
    fitWeaponAccessories(model, resolved('p30-sotong'));
    model.updateMatrixWorld(true);
    for (const name of [LASER_EMITTER, LIGHT_EMITTER]) {
      const at = model.getObjectByName(name)!.getWorldPosition(new THREE.Vector3());
      // Under the dust cover and ahead of the trigger guard.
      expect(at.y).toBeLessThan(.17); expect(at.z).toBeLessThan(-.065);
    }
  });
  it('points the laser and the torch where the gun points, not where the eye does', () => {
    const model = buildServiceWeapon('p30-inspired')!;
    fitWeaponAccessories(model, resolved('p30-sotong'));
    // As the engine holds it: a rig in camera space, under a camera turned to face +X.
    const rig = new THREE.Group(); rig.position.set(.2, -.32, -.78); rig.add(model);
    const camera = new THREE.PerspectiveCamera(); camera.rotation.y = -Math.PI / 2; camera.updateMatrixWorld(true);
    const aim = new THREE.Vector3();
    for (const name of [LASER_EMITTER, LIGHT_EMITTER]) {
      const emitter = model.getObjectByName(name)!;
      rig.rotation.set(0, 0, 0); rig.updateMatrixWorld(true);
      railDeviceAim(emitter, camera, aim);
      expect(aim.x).toBeCloseTo(1); expect(aim.y).toBeCloseTo(0); expect(aim.z).toBeCloseTo(0);
      // Muzzle swung 30 degrees to the left of the view and tipped 20 degrees down.
      rig.rotation.set(-20 * Math.PI / 180, 30 * Math.PI / 180, 0, 'YXZ'); rig.updateMatrixWorld(true);
      railDeviceAim(emitter, camera, aim);
      expect(aim.y).toBeCloseTo(-Math.sin(20 * Math.PI / 180));
      expect(Math.atan2(-aim.z, aim.x)).toBeCloseTo(30 * Math.PI / 180);
    }
  });
  it('meets the crosshair with the gun as it is carried, and leaves it only as the gun swings', () => {
    const emitter = new THREE.Object3D(), rig = new THREE.Group(); rig.add(emitter);
    const camera = new THREE.PerspectiveCamera(); camera.rotation.set(.3, 1.1, 0, 'YXZ'); camera.updateMatrixWorld(true);
    const crosshair = camera.getWorldDirection(new THREE.Vector3()), aim = new THREE.Vector3(), zero = new THREE.Quaternion();
    const pose = (pitch: number, yaw: number, roll: number) => { rig.rotation.set(pitch, yaw, roll); rig.updateMatrixWorld(true); };
    for (const { id } of FPS_WEAPONS) {
      const hold = gunHold(id), wall = wallHold(id);
      // Halfway up to the eye, and rolled over onto an offset dot, as well as at rest.
      for (const out of [1, .5]) for (const cant of [0, -.27]) {
        pose(hold.pitch * out, hold.yaw * out, hold.roll * out + cant);
        expect(railDeviceAim(emitter, camera, aim, railZero(hold.pitch * out, hold.yaw * out, zero)).angleTo(crosshair), id).toBeLessThan(1e-5);
      }
      // Leaning away from a wall the beam goes with the gun, but a shot brings the gun back first.
      pose(hold.pitch + wall.pitch, hold.yaw + wall.yaw, hold.roll + wall.roll);
      expect(railDeviceAim(emitter, camera, aim, railZero(hold.pitch, hold.yaw, zero)).angleTo(crosshair), id).toBeGreaterThan(.3);
      expect(railDeviceAim(emitter, camera, aim, railZero(hold.pitch + wall.pitch, hold.yaw + wall.yaw, zero)).angleTo(crosshair), id).toBeLessThan(1e-5);
      // Recoil still lifts it, by what the recoil is.
      pose(hold.pitch + .05, hold.yaw, hold.roll);
      expect(railDeviceAim(emitter, camera, aim, railZero(hold.pitch, hold.yaw, zero)).angleTo(crosshair), id).toBeCloseTo(.05, 3);
    }
  });
  it('seats the canted dot on its own rail mount and keeps the window clear of the prism', () => {
    const group = new THREE.Group();
    const housing = buildSightHousing(group, 'sar21-inspired', 'prism', true)!;
    const dot = housing.offset!, bracket = group.getObjectByName('sight-offset-mount')!;
    const holder = bracket.getObjectByName('sight-offset-dot')!, prism = group.getObjectByName('sight-prism')!;
    expect(bracket.parent).toBe(prism.parent);
    group.updateMatrixWorld(true);
    const centre = holder.getWorldPosition(new THREE.Vector3());
    expect(dot.x).toBeCloseTo(centre.x);
    expect(dot.y).toBeCloseTo(centre.y);
    expect(dot.y).toBeLessThan(housing.main.y);
    expect(dot.roll).toBeCloseTo(Math.PI / 4);
    expect(holder.rotation.z + dot.roll).toBeCloseTo(0);
    const window = dot.window!, eye = new THREE.Vector3(dot.x, dot.y, -dot.aimDepth);
    expect(dot.x).toBeLessThan(.05);
    expect(window.width / (eye.z - dot.lensZ)).toBeGreaterThan(.12);
    // Check the opening from the seated eye, including the edge nearest the prism.
    for (const u of [-.4, 0, .4]) for (const v of [-.35, 0, .35]) {
      const pane = holder.localToWorld(new THREE.Vector3(u * window.width, v * window.height, dot.lensZ - centre.z));
      const ray = new THREE.Raycaster(eye, pane.sub(eye).normalize());
      expect(ray.intersectObject(group, true)).toHaveLength(0);
    }
    housing.dispose();
  });
  it('raises the Ultimax holographic sight so its window looks over the folded carry handle', () => {
    const housing = buildSightHousing(new THREE.Group(), 'ultimax-inspired', 'holo', false)!;
    const { main } = housing;
    // The handle, laid over to the right, tops out at y .278 at its back end (z -.05); the window's lower edge
    // is at its front, and the eye sits aimDepth behind the model's origin.
    const eye = -main.aimDepth, windowFront = main.lensZ - .055, handleEnd = -.05;
    const lowest = main.y - main.window!.height / 2 * (eye - handleEnd) / (eye - windowFront);
    expect(lowest).toBeGreaterThan(.264);
    expect(main.window!.width).toBeGreaterThan(main.window!.height);
    housing.dispose();
  });
  it('clips the hologram and its bloom to the window while leaving its corners usable', () => {
    for (const variant of ['sar-nightowl', 'ult-lights']) {
      const model = new THREE.Group(), remove = fitWeaponOptic(model, resolved(variant));
      const sight = getWeaponSight(model)!;
      model.updateMatrixWorld(true);
      const through = (x: number, y: number) => new THREE.Raycaster(new THREE.Vector3(x, sight.aimHeight + y, .5), new THREE.Vector3(0, 0, -1))
        .intersectObject(sight.lens, true);
      // The old circular reticle plane leaked beyond the rectangular aperture.
      // Both reticle layers should cover an inside corner, but never its outside.
      expect(through(.018, .012), variant).toHaveLength(2);
      expect(through(.023, 0), variant).toHaveLength(0);
      expect(through(0, .018), variant).toHaveLength(0);
      // The centre remains clear through the complete metal housing from the eye.
      const ray = new THREE.Raycaster(new THREE.Vector3(0, sight.aimHeight, -sight.aimDepth), new THREE.Vector3(0, 0, -1));
      const opaque = ray.intersectObject(model.getObjectByName('sight-holo')!, true)
        .filter(hit => !((hit.object as THREE.Mesh).material as THREE.Material).transparent);
      expect(opaque, variant).toHaveLength(0);
      remove();
    }
  });
  it('clamps a machine gun\u2019s sight to its feed cover, which it rides on a belt change, and folds the rear sight', () => {
    for (const id of ['mag-lepak', 'cis50-summit']) {
      const weapon = resolved(id), model = buildServiceWeapon(weapon.id)!;
      const rear = model.getObjectByName(`${weapon.id}__rear-sight`)!, cover = model.getObjectByName(`${weapon.id}__feed-cover`)!;
      const remove = fitWeaponOptic(model, weapon), sight = getWeaponSight(model)!;
      expect(sight.lens.parent?.parent, id).toBe(cover);
      expect(rear.visible, id).toBe(false);
      // Shut, the lens is where the housing put it, over the iron sight line.
      model.updateMatrixWorld(true);
      const shut = model.worldToLocal(sight.lens.getWorldPosition(new THREE.Vector3()));
      expect(shut.y, id).toBeCloseTo(sight.aimHeight, 6);
      expect(sight.aimHeight, id).toBeGreaterThan(weapon.sightHeight);
      // Opened as the reload opens it, the sight swings up with the cover.
      cover.rotation.x = -.6; model.updateMatrixWorld(true);
      expect(model.worldToLocal(sight.lens.getWorldPosition(new THREE.Vector3())).y, id).toBeGreaterThan(shut.y + .03);
      cover.rotation.x = 0;
      remove();
      expect(rear.visible, id).toBe(true);
      expect(cover.children.some(child => child.name.endsWith('-optic')), id).toBe(false);
    }
  });
  it('fits every sight to every platform a variant puts it on', () => {
    for (const item of ARMORY_CATALOG) for (const part of item.fitted ?? []) {
      const sight = part.accessories?.sight;
      if (!sight) continue;
      const housing = buildSightHousing(new THREE.Group(), resolved(item.id).id, sight, !!part.accessories?.offsetDot);
      expect(housing, `${item.id} ${sight}`).toBeDefined();
      housing!.dispose();
    }
  });
});

describe('the dossier', () => {
  it('names each accessory and says what to look for', () => {
    const parts = hardwareByPart('sar-nightowl');
    expect(parts.get('fitted:muzzle')?.kind).toBe('suppressor');
    expect(parts.get('fitted:rail')?.kind).toBe('laser');
    expect(hardwareByPart('p30-chiong').get('fitted:handling')?.kind).toBe('brace');
    expect(hardwareByPart('ult-lights').get('fitted:rail')?.visual).toMatch(/torch/);
  });
});

describe('the kitted tiers', () => {
  const shop = ARMORY_CATALOG.filter(item => item.category === 'weapon' && item.price > 0 && !item.source);
  const of = (tier: string) => shop.filter(item => item.tier === tier);
  it('ranks rarity Issued through Ultimate', () => {
    expect(ITEM_TIERS).toEqual(['Issued', 'Field', 'Elite', 'Ultra', 'Legendary', 'Mythic', 'Ultimate']);
    expect(tierRank('Mythic')).toBeGreaterThan(tierRank('Legendary'));
    expect(tierRank('Ultra')).toBeGreaterThan(tierRank('Elite'));
  });
  it('gives the upper rental tiers fixed equipment and token prices', () => {
    for (const tier of ['Ultra', 'Legendary', 'Mythic'] as const) for (const item of of(tier)) {
      expect(item.build?.length || item.fitted?.length, item.id).toBeGreaterThan(0);
      expect(item.currency, item.id).toBe('tokens');
    }
    expect(of('Mythic').map(item => item.id).sort()).toEqual(['cis50-port', 'm16-museum', 'mag-full-shift', 'mp5-crime', 'p30-atas', 'sar-twoeyes', 'ult-one-drum']);
  });
  it('unlocks a higher tier later than the tier below it, on average', () => {
    const level = (tier: string) => of(tier).reduce((sum, item) => sum + (item.requiredLevel ?? 1), 0) / of(tier).length;
    expect(level('Mythic')).toBeGreaterThan(level('Legendary'));
    expect(level('Legendary')).toBeGreaterThan(level('Ultra'));
  });
  it('draws each tier in its own colours', () => {
    const ids = ITEM_TIERS.map(tier => resolveEffectStyle({ variant: ARMORY_CATALOG.find(item => item.category === 'weapon' && item.tier === tier)!.id }).id.split(':')[0]);
    expect(ids).toEqual(['issued', 'field', 'elite', 'ultra', 'legendary', 'mythic', 'ultimate']);
    expect(resolveEffectStyle({ variant: 'sar-twoeyes' }).tracer.colour).not.toBe(resolveEffectStyle({ variant: 'sar-marksman' }).tracer.colour);
  });
});
