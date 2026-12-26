import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { ARMORY_CATALOG, itemById } from './armory-catalog';
import { createProfile, equip, expireLoadoutRentals, expireRentals, isEquipped, purchase, resolveLoadout, restoreProfile, tickLoadoutRentals, type ArmoryProfile } from './armory-state';
import { createCombatEventVisuals } from './combat-event-visuals';
import { FESTIVE_THROWABLES, THROWABLE_BLASTS, THROWABLE_CONFETTI, type ThrowableSet } from './festive-throwables';
import { buildGrenadeModel, createGrenadeViewmodel } from './grenade-models';
import { createGrenadeSystem, DRESSED_GRENADES, grenadeSet, validGrenadeEvent, validLiveGrenade, validThrowGrenade } from './grenade-system';
import { createGrenadeVisuals } from './grenade-visuals';
import { respawnEquipment } from './respawn-equipment';
import { RENTAL_HOUR_MS } from './weapon-rentals';

const SKINS = ARMORY_CATALOG.filter(i => i.category === 'grenadeSkin' && i.throwables), SETS = Object.keys(FESTIVE_THROWABLES) as ThrowableSet[];
const rich = (): ArmoryProfile => ({ ...createProfile(), xp: 1_000_000, credits: 10_000 });
const toss = (id: string, skin?: string) => ({ id, origin: { x: 0, y: 1.6, z: 0 }, direction: { x: 0, y: 0, z: -1 }, under: false, cooked: 0, ...(skin ? { skin } : {}) });
const ground = (from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }) => to.y < 0 && from.y >= 0 ? { point: { x: to.x, y: 0, z: to.z }, normal: { x: 0, y: 1, z: 0 } } : null;

describe('festival grenades', () => {
  it('sells one set for each festival, and each changes looks alone', () => {
    expect(SKINS.map(i => i.throwables).sort()).toEqual([...SETS].sort());
    for (const i of SKINS) { expect(i).toMatchObject({ price: 600, currency: 'credits', requiredLevel: 3 }); expect(i.grenade).toBeUndefined(); expect(i.weightKg).toBeUndefined(); }
  });
  it('is rented, worn, saved, kept through a death and handed back when its time is up', () => {
    const p = rich(); expect(p.grenadeSkin).toBe('throwable-issued');
    expect(equip(p, 'throwable-raya', 0)).toBe(p);
    const worn = equip(purchase(p, 'throwable-raya').profile, 'throwable-raya', 0);
    expect(isEquipped(worn, itemById('throwable-raya')!, 0)).toBe(true);
    expect(restoreProfile(JSON.stringify(worn)).grenadeSkin).toBe('throwable-raya');
    expect(respawnEquipment(rich(), worn).grenadeSkin).toBe('throwable-raya');
    expect(expireRentals({ ...worn, rentals: { 'throwable-raya': 0 } }).grenadeSkin).toBe('throwable-issued');
    const kit = resolveLoadout(worn); expect(kit.grenadeSkin).toBe('throwable-raya');
    expect(expireLoadoutRentals(tickLoadoutRentals(kit, RENTAL_HOUR_MS)).grenadeSkin).toBe('throwable-issued');
    expect(kit.suppliesWeightKg).toBe(resolveLoadout(p).suppliesWeightKg);
  });
  it('gives an old save, or one naming something else, the issued ones', () => {
    const { grenadeSkin: _gone, ...old } = createProfile();
    for (const save of [old, { ...old, grenadeSkin: 'skin-issued' }, { ...old, grenadeSkin: 'throwable-raya' }]) expect(restoreProfile(JSON.stringify(save)).grenadeSkin).toBe('throwable-issued');
  });
  it('travels with the throw to everyone, and flies and bursts exactly as issued', () => {
    for (const id of DRESSED_GRENADES) {
      const plain = createGrenadeSystem(ground, () => {}), dressed = createGrenadeSystem(ground, () => {});
      expect(plain.throwGrenade('a', toss(id))).toBe(true); expect(dressed.throwGrenade('a', toss(id, 'throwable-lunar'))).toBe(true);
      expect(dressed.live[0].skin).toBe('throwable-lunar'); expect(validLiveGrenade(dressed.live[0])).toBe(true);
      for (let i = 0; i < 400 && !plain.events.length; i++) { plain.step(.02); dressed.step(.02); }
      const { skin, ...rest } = dressed.events[0]; expect(skin).toBe('throwable-lunar'); expect(rest).toEqual(plain.events[0]);
      expect(validGrenadeEvent(dressed.events[0], dressed.clock)).toBe(true);
    }
  });
  it('never costs a throw: what it cannot dress goes out as issued', () => {
    const system = createGrenadeSystem(ground, () => {});
    for (const [id, skin] of [['grenade-durian', 'throwable-lunar'], ['grenade-frag', 'skin-gold'], ['grenade-frag', 'throwable-from-next-year'], ['grenade-frag', 'throwable-issued']]) {
      expect(system.throwGrenade('a', toss(id, skin))).toBe(true); expect(system.live.at(-1)).not.toHaveProperty('skin'); expect(grenadeSet(id, skin)).toBeUndefined();
    }
    expect(validThrowGrenade({ ...toss('grenade-frag'), skin: 7 })).toBe(false);
    expect(validThrowGrenade({ ...toss('grenade-frag'), skin: 'x'.repeat(200) })).toBe(false);
  });
  it('stays hand-sized, keeps its pin and lever, and tells a frag from a smoke by its shape', () => {
    for (const set of SETS) for (const id of DRESSED_GRENADES) {
      const model = buildGrenadeModel(id, set)!, body = model.root.getObjectByName('festive-body')!, size = new THREE.Box3().setFromObject(body).getSize(new THREE.Vector3());
      expect(model.root.getObjectByName('grenade-pin'), `${set} ${id}`).toBeDefined(); expect(model.root.getObjectByName('grenade-spoon')).toBeDefined();
      expect(Math.max(size.x, size.y, size.z), `${set} ${id}`).toBeLessThan(.2); expect(Math.max(size.x, size.y, size.z)).toBeGreaterThan(.07);
      if (id === 'grenade-smoke') expect(size.y, `${set} smoke stands up`).toBeGreaterThan(Math.min(size.x, size.z) * 1.2);
      model.dispose();
    }
  });
  it('dresses the hand again when the set changes, and leaves the rest of the belt alone', () => {
    const hands = createGrenadeViewmodel(new THREE.Scene()), named = (name: string) => { let found = 0; hands.root.traverse(n => { if (n.name === name) found++; }); return found; };
    const durian = hands.root.getObjectByName('grenade-durian');
    expect(named('festive-body')).toBe(0); hands.wear('halloween'); expect(named('festive-body')).toBe(3);
    const skull = hands.root.getObjectByName('grenade-stun'); hands.wear('halloween'); expect(hands.root.getObjectByName('grenade-stun')).toBe(skull);
    expect(hands.root.getObjectByName('grenade-durian')).toBe(durian); expect(hands.parts('grenade-frag')).toEqual({ pin: true, spoon: true });
    hands.wear(undefined); expect(named('festive-body')).toBe(0); expect(named('grenade-frag')).toBe(1); expect(named('pulled-grenade-frag')).toBe(1); hands.dispose();
  });
  it('scatters its shapes once as it goes off, and only a burst brings the festival’s explosion', () => {
    const boom = vi.fn(), scatter = vi.fn(), scene = new THREE.Scene(), visuals = createGrenadeVisuals(scene, boom, undefined, scatter);
    const event = (serial: number, id: string, skin?: string) => ({ serial, id, caller: 'a', point: { x: 0, y: 0, z: 0 }, heading: 0, start: 1, seed: 1, ...(skin ? { skin } : {}) });
    const events = [event(1, 'grenade-frag', 'throwable-national'), event(2, 'grenade-smoke', 'throwable-national'), event(3, 'grenade-frag')];
    visuals.update([], events, 1.05); visuals.update([], events, 1.2);
    expect(scatter.mock.calls.map(c => [c[1], c[2]])).toEqual([['national', 'grenade-frag'], ['national', 'grenade-smoke']]);
    expect(boom.mock.calls.map(c => c[2])).toEqual(['national', undefined]);
    visuals.reset(); visuals.update([], [event(4, 'grenade-stun', 'throwable-national')], 9); expect(scatter).toHaveBeenCalledTimes(2); visuals.dispose();
  });
  it('has colours, a trick and shapes for every festival, and an explosion is over as soon as an ordinary one', () => {
    for (const set of [undefined, ...SETS]) {
      if (set) { expect(THROWABLE_CONFETTI[set].length).toBeGreaterThan(2); expect(THROWABLE_BLASTS[set].trick).toBeDefined(); }
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), visuals = createCombatEventVisuals(scene, () => null, { reduced: () => false });
      visuals.blast(new THREE.Vector3(), 1, set && THROWABLE_BLASTS[set]);
      visuals.update(1 / 30, [], 0, camera); expect(visuals.counts.fire).toBeGreaterThan(0);
      for (let t = 0; t < 8; t += 1 / 30) visuals.update(1 / 30, [], t, camera);
      expect(visuals.counts.fire, `${set} fire`).toBe(0); expect(visuals.counts.debris, `${set} debris`).toBe(0); visuals.dispose();
    }
  });
});
