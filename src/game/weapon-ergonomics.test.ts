import { expect, it } from 'vitest';
import { ARMORY_CATALOG, itemById } from './armory-catalog';
import { createProfile, fittedVariantSpec, resolveLoadout } from './armory-state';
import { equipmentMovement } from './fps-encumbrance';
import { FPS_WEAPONS, SERVICE_ERGONOMICS, builtErgonomics, ergonomicsAim } from './fps-rules';

const platform = (id: string) => FPS_WEAPONS.find(weapon => weapon.id === id)!;

it('gives every platform an ergonomics score, with a service rifle at the baseline', () => {
  for (const weapon of FPS_WEAPONS) {
    expect(weapon.ergonomics, weapon.id).toBeGreaterThanOrEqual(5); expect(weapon.ergonomics, weapon.id).toBeLessThanOrEqual(100);
  }
  expect(platform('m16-inspired').ergonomics).toBe(SERVICE_ERGONOMICS);
  expect(ergonomicsAim(platform('m16-inspired'))).toBe(1);
  expect(ergonomicsAim({})).toBe(1);
});

it('brings a pistol up sooner than a rifle, and a rifle well ahead of the machine guns', () => {
  const aim = (id: string) => ergonomicsAim(platform(id));
  expect(aim('p30-inspired')).toBeGreaterThan(aim('sar21-inspired') * 1.2);
  expect(aim('ultimax-inspired')).toBeLessThan(aim('sar21-inspired'));
  expect(aim('mg4-inspired')).toBeLessThan(aim('ultimax-inspired'));
  // A general-purpose machine gun takes about twice as long as a rifle; the heavy gun about three times.
  expect(aim('mag-inspired')).toBeLessThan(aim('sar21-inspired') * .55);
  expect(aim('cis50-inspired')).toBeLessThan(aim('mag-inspired') * .7);
  expect(ergonomicsAim({ ergonomics: 0 })).toBe(.2); expect(ergonomicsAim({ ergonomics: 500 })).toBe(1.3);
  expect(ergonomicsAim({ ergonomics: Number.NaN })).toBe(1);
});

it('costs a heavier variant ergonomics and gives a lighter one some back', () => {
  expect(builtErgonomics(70, 4, 4)).toBe(70);
  expect(builtErgonomics(70, 4, 4.8)).toBe(64);
  expect(builtErgonomics(70, 4, 3.2)).toBe(78);
  expect(builtErgonomics(54, 0, 0)).toBe(54); // an integral launcher
  expect(builtErgonomics(undefined)).toBe(SERVICE_ERGONOMICS);
  for (const item of ARMORY_CATALOG.filter(entry => entry.category === 'weapon')) {
    const base = FPS_WEAPONS[item.family!], built = fittedVariantSpec(item)!;
    if ((item.weightKg ?? base.weightKg ?? 0) > (base.weightKg ?? 0)) expect(built.ergonomics, item.id).toBeLessThanOrEqual(base.ergonomics!);
    if ((item.weightKg ?? base.weightKg ?? 0) < (base.weightKg ?? 0)) expect(built.ergonomics, item.id).toBeGreaterThanOrEqual(base.ergonomics!);
  }
  // The deep drum and the two-hundred-round tin are named as slow to aim: more than their weight alone costs.
  expect(fittedVariantSpec(itemById('ult-one-drum')!)!.ergonomics).toBeLessThan(builtErgonomics(platform('ultimax-inspired').ergonomics, 5, 6.6));
  expect(fittedVariantSpec(itemById('mag-full-shift')!)!.ergonomics).toBeLessThan(builtErgonomics(platform('mag-inspired').ergonomics, 11.8, 15.8));
});

it('sets aim-in speed from the ergonomics of the weapon in hand, not from how it moves', () => {
  const kit = { ...resolveLoadout(createProfile()), carriedFamilies: [0, 1, 3] };
  const rifle = equipmentMovement(kit, 0), gun = equipmentMovement(kit, 3);
  expect(gun.aimSpeed / rifle.aimSpeed).toBeCloseTo(ergonomicsAim(kit.weapons[3]) / ergonomicsAim(kit.weapons[0]));
  // The Ultimax walks like a rifle and still comes up slower than one.
  const support = equipmentMovement(kit, 1);
  expect(support.inHand).toBe(rifle.inHand); expect(support.aimSpeed).toBeLessThan(rifle.aimSpeed);
  const same = { ...kit, weapons: kit.weapons.map(weapon => ({ ...weapon, mobility: .5 })) };
  expect(equipmentMovement(same, 0).aimSpeed).toBe(rifle.aimSpeed);
});
