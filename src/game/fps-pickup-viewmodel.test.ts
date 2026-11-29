import * as THREE from 'three';
import { expect, it } from 'vitest';
import { itemById } from './armory-catalog';
import { FPS_WEAPONS } from './fps-rules';
import { createPickupViewmodel } from './fps-pickup-viewmodel';

it('carries the collected prop, replaces it on consecutive pickups, and releases it on interruption', () => {
  const scene = new THREE.Group(), rig = new THREE.Group(), pickup = createPickupViewmodel(scene);
  for (const [id, name] of [
    ['kit-bandage', 'utility-kit-bandage'], ['kit-trauma', 'utility-kit-trauma'],
    ['grenade-smoke', 'grenade-smoke'], ['food-curry-puff', 'food-held-food-curry-puff'],
  ]) {
    pickup.start(itemById(id)!);
    expect(pickup.update(.24, rig, .52)).toBe(true);
    const prop = scene.getObjectByName(name)!;
    expect(prop.parent?.visible).toBe(true);
    pickup.start(itemById('plate-second-wind')!);
    expect(prop.parent).toBeNull();
    expect(pickup.id).toBe('plate-second-wind');
    pickup.cancel();
    expect(pickup.update(.05, rig, 1.5)).toBe(false);
    expect(scene.children[0].visible).toBe(false);
  }
  pickup.dispose();
  expect(scene.children).toHaveLength(0);
});

it('lifts the equipped weapon with a different arc and timing for a pistol and a support gun', () => {
  const pickup = createPickupViewmodel(new THREE.Scene());
  const pistol = new THREE.Group(), support = new THREE.Group();
  pickup.start(itemById('p30-sotong')!, FPS_WEAPONS[2]);
  pickup.update(.25, pistol, 1.5);
  pickup.update(.17, pistol, 1.5);
  expect(pickup.id).toBeUndefined();
  pickup.start(itemById('ult-centurion')!, FPS_WEAPONS[1]);
  pickup.update(.25, support, 1.5);
  expect(support.position.y).toBeLessThan(pistol.position.y);
  expect(support.rotation.z).toBeLessThan(pistol.rotation.z);
  pickup.update(.17, support, 1.5);
  expect(pickup.id).toBe('ult-centurion');
  pickup.dispose();
});
