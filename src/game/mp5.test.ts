import { expect, it } from 'vitest';
import * as THREE from 'three';
import { ARMORY_CATALOG, itemById } from './armory-catalog';
import { createProfile, equip, purchase, resolveLoadout, restoreProfile } from './armory-state';
import { dressWeapon } from './armory-visuals';
import { startingMagazineInventory } from './ammo-pools';
import { FPS_WEAPONS } from './fps-rules';
import { magazineGroup, magazineOf, pistolMagazine, restoreMagazine } from './magazine-inventory';
import { applyMP5Edition, MP5_EDITIONS, poseMP5Pair } from './mp5-model';
import { buildServiceWeapon } from './service-weapon-models';
import { xpForLevel } from './progression';

const family = FPS_WEAPONS.findIndex(weapon => weapon.id === 'mp5-inspired'), pistol = 2;
const versions = ARMORY_CATALOG.filter(item => item.category === 'weapon' && item.family === family);
const rich = () => ({ ...createProfile(), xp: xpForLevel(30), credits: 99999, tokens: 99999 });
const shown = (root: THREE.Object3D, name: string) => { let node: THREE.Object3D | null | undefined = root.getObjectByName(`mp5-inspired__${name}`); if (!node) throw Error(name); for (; node; node = node.parent) if (!node.visible) return false; return true; };

it('gives everybody the plain MP5, old profiles included', () => {
  expect(createProfile().owned).toContain('mp5-post');
  const old = { ...createProfile(), owned: createProfile().owned.filter(id => id !== 'mp5-post'), guns: createProfile().guns.slice(0, family) };
  const restored = restoreProfile(JSON.stringify(old));
  expect(restored.owned).toContain('mp5-post');
  expect(restored.guns[family].variant).toBe('mp5-post');
});

it('has one shop version for each look, and draws each one its own way', () => {
  expect(versions.map(item => item.config).sort()).toEqual([...MP5_EDITIONS].sort());
  const root = buildServiceWeapon('mp5-inspired')!, sets = new Set<string>();
  for (const edition of MP5_EDITIONS) {
    applyMP5Edition(root, edition);
    const tagged: string[] = []; root.traverse(node => { if (node.userData.configs && node.visible) tagged.push(node.name); });
    sets.add(tagged.join());
    // One stock, one front end and one way to aim, whichever it is.
    expect(['fixed-stock', 'sliding-stock', 'closed-stock'].filter(name => shown(root, name)), edition).toHaveLength(1);
    expect(shown(root, 'open-barrel'), edition).toBe(!shown(root, 'silencer'));
    expect(shown(root, 'drum-sight'), edition).toBe(!shown(root, 'red-dot'));
  }
  expect(sets.size).toBe(MP5_EDITIONS.length);
});

it('puts a version on the gun when it is dressed, and takes it off again', () => {
  const root = buildServiceWeapon('mp5-inspired')!, muzzle = root.getObjectByName('mp5-inspired__socket_muzzle')!, open = muzzle.position.z;
  const dressed = (id: string) => { const profile = purchase(rich(), id, '2h').profile; return dressWeapon(root, resolveLoadout(equip(profile, id, family)).weapons[family]); };
  const quiet = dressed('mp5-plainclothes');
  expect(shown(root, 'silencer')).toBe(true); expect(muzzle.position.z).toBeLessThan(open);
  quiet();
  expect(shown(root, 'silencer')).toBe(false); expect(muzzle.position.z).toBe(open);
  const dot = dressed('mp5-crime');
  expect(root.userData.proxyOptic).toMatchObject({ kind: 'reflex' }); expect(shown(root, 'torch')).toBe(true);
  dot();
  expect(root.userData.proxyOptic).toBeUndefined(); expect(shown(root, 'torch')).toBe(false);
});

it('dresses copies of one gun as different versions without either changing the other', () => {
  const first = buildServiceWeapon('mp5-inspired')!, second = first.clone();
  const weapon = (id: string) => { const profile = purchase(rich(), id, '2h').profile; return resolveLoadout(equip(profile, id, family)).weapons[family]; };
  const steel = (root: THREE.Object3D) => { let hex = ''; root.traverse(node => { const m = (node as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.name === 'Metal anodised') hex = m.color.getHexString(); }); return hex; };
  const plain = steel(first); expect(plain).not.toBe('');
  dressWeapon(first, weapon('mp5-crime')); const white = steel(first); expect(white).not.toBe(plain);
  expect(steel(second)).toBe(plain);
  dressWeapon(second, weapon('mp5-kopi')); expect(steel(second)).not.toBe(plain);
  expect(steel(first)).toBe(white);
});

it('looks through the rear ring at the whole of the front one', () => {
  const root = buildServiceWeapon('mp5-inspired')!; root.updateMatrixWorld(true);
  const rear = new THREE.Box3().setFromObject(root.getObjectByName('mp5-inspired__rear-sight')!);
  expect((rear.min.y + rear.max.y) / 2).toBeCloseTo(FPS_WEAPONS[family].sightHeight, 3);
});

it('swaps which of the clamped magazines is in the gun', () => {
  const root = buildServiceWeapon('mp5-inspired')!, at = (name: string) => root.getObjectByName(`mp5-inspired__magazine-${name}`)!.position.toArray();
  poseMP5Pair(root, false); expect(at('first')).toEqual([0, 0, 0]); expect(at('second')[0]).toBeGreaterThan(0);
  poseMP5Pair(root, true); expect(at('second')).toEqual([0, 0, 0]); expect(at('first')[0]).toBeLessThan(0);
});

it('keeps the pistol out of its magazines though both fire the same round', () => {
  const smg = magazineOf(FPS_WEAPONS[family], family), p30 = magazineOf(FPS_WEAPONS[pistol], pistol);
  expect(smg.caliberMm).toBe(p30.caliberMm);
  expect(smg.group).not.toBe(p30.group);
  expect(pistolMagazine(p30)).toBe(true); expect(pistolMagazine(smg)).toBe(false);
  // It survives the trip through a save or a match packet still knowing what it fits.
  expect(restoreMagazine(JSON.parse(JSON.stringify(smg)))).toEqual(smg);
  expect(restoreMagazine({ ...smg, magazinePattern: 'made-up' })).toBeNull();
  expect(magazineGroup(FPS_WEAPONS[pistol])).toBe('9.00:magazine');
});

it('is carried as a main gun with its own magazines in the pouches', () => {
  const loadout = resolveLoadout({ ...createProfile(), carry: { main: family, extra: null } });
  expect(loadout.carriedFamilies).toEqual([family, pistol]);
  const slots = startingMagazineInventory(loadout.weapons, loadout.carriedFamilies).slots.filter(mag => mag);
  expect(slots.filter(mag => mag!.magazinePattern === 'mp5').length).toBeGreaterThan(slots.filter(mag => pistolMagazine(mag!)).length);
  expect(slots.filter(mag => pistolMagazine(mag!)).length).toBeGreaterThan(0);
  expect(itemById('mp5-post')!.price).toBe(0);
});

