import { expect, it } from 'vitest';
import { createPooledLoadout } from './ammo-pools';
import { itemById } from './armory-catalog';
import { createProfile, resolveLoadout } from './armory-state';
import { equipmentMovement } from './fps-encumbrance';
import { advanceWeapon, beginReload, fireWeapon, interruptReload, reloadAnimationProgress, reloadDuration, RELOAD_POINTS } from './fps-rules';
import { takeRangeArmoryWeapon } from './range-armory';
import { drawCargo, PROXY_REWARDS } from './proxy-operations';
import { createScopeZoom } from './scope-zoom';
import { scopeReticleFor } from './scope-reticles';
import { QTS_LAUNCHER, QTS_RIFLE } from './weapon-modes';

const profile = createProfile(), issued = resolveLoadout(profile);
const take = (id: string) => takeRangeArmoryWeapon(profile, issued, id, 0)!;

it.each([['freedom-force', 16], ['collective-cops', 13]] as const)('draws the exact tickets belonging to %s', (owner, count) => {
  const draws = Array.from({ length: count }, (_, i) => drawCargo(owner, () => (i + .5) / count));
  expect(new Set(draws)).toEqual(new Set(PROXY_REWARDS[owner]));
  for (const id of PROXY_REWARDS[owner])
    expect(draws.filter(x => x === id)).toHaveLength(itemById(id)!.tier === 'Ultimate' ? 1 : 3);
});

it('keeps both partially used G36 magazines through an interrupted change and a district crossing', () => {
  const { weapons, carriedFamilies } = take('g36-quartermaster'), family = 6;
  const states = createPooledLoadout(weapons, carriedFamilies), state = states[family];
  expect(state.magazine).toBe(31); expect(state.pairedRounds).toBe(30);
  const before = state.reserve;
  state.magazine -= 12;
  expect(beginReload(state, family, weapons)).toBe(true);
  expect(state.reloadRemaining).toBeCloseTo(.85);
  advanceWeapon(state, family, .4, weapons);
  expect(state.pairOutgoing).toBe(18);
  expect(interruptReload(state, family, weapons)).toBe('suspended');
  const saved = createPooledLoadout(weapons, carriedFamilies, { ammunition: structuredClone(states) })[family];
  expect(beginReload(saved, family, weapons)).toBe(true);
  advanceWeapon(saved, family, 1, weapons);
  expect(saved).toMatchObject({ magazine: 31, pairedRounds: 18, pairReverse: true, reserve: before });
  saved.magazine -= 9;
  expect(beginReload(saved, family, weapons)).toBe(true); expect(saved.reloadRemaining).toBeCloseTo(2.35);
  advanceWeapon(saved, family, 3, weapons);
  expect(saved).toMatchObject({ magazine: 19, pairedRounds: 21, pairReverse: false, reserve: before });
});

it('charges the rig for exactly two fresh G36 magazines after both sides run dry', () => {
  const { weapons, carriedFamilies } = take('g36-quartermaster'), state = createPooledLoadout(weapons, carriedFamilies)[6];
  const reserve = state.reserve;
  for (const drained of [31, 30]) {
    for (let shot = 0; shot < drained; shot++) {
      expect(fireWeapon(state, 6, weapons)).toBe(true); advanceWeapon(state, 6, 1, weapons);
    }
    expect(beginReload(state, 6, weapons)).toBe(true); advanceWeapon(state, 6, 5, weapons);
  }
  expect(state).toMatchObject({ magazine: 30, pairedRounds: 30, reserve: reserve - 60 });
});

it('synchronizes the Rear Guard belt and hand cues with the early removal checkpoint', () => {
  const { weapons, carriedFamilies } = take('mg4-rear-guard'), gun = weapons[7];
  const state = createPooledLoadout(weapons, carriedFamilies)[7]; state.magazine -= 10;
  expect(beginReload(state, 7, weapons)).toBe(true);
  expect(reloadDuration(gun, false)).toBeCloseTo(take('mg4-bastion').weapons[7].reload);
  advanceWeapon(state, 7, gun.reload * .21, weapons);
  expect(state.magazineOut).toBe(true);
  expect(reloadAnimationProgress(gun, .20, false)).toBeCloseTo(RELOAD_POINTS.out);
  expect(reloadAnimationProgress(gun, .31, false)).toBeCloseTo(RELOAD_POINTS.take);
  expect(interruptReload(state, 7, weapons)).toBe('suspended');
  expect(state.reloadSaved).toBeCloseTo(.21);
});

it('gives both Ultimate modes their own optics, ammunition and reload, with the Mythic carry speed', () => {
  const kit = take('cc-bilateral'), parent = take('cc-qts11'), zoom = createScopeZoom();
  const rifle = kit.weapons[QTS_RIFLE], launcher = kit.weapons[QTS_LAUNCHER];
  expect(rifle).toMatchObject({ capacity: 36, equipment: { variant: 'cc-bilateral' } }); expect(rifle.reload).toBeCloseTo(1.8);
  expect(launcher).toMatchObject({ capacity: 6, equipment: { variant: 'cc-bilateral-launcher' } }); expect(launcher.reload).toBeCloseTo(2.5);
  expect(scopeReticleFor(rifle, undefined)).toBe('accord-ring'); expect(scopeReticleFor(launcher, undefined)).toBe('accord-corners');
  expect(equipmentMovement(kit, QTS_RIFLE).movement).toBeCloseTo(equipmentMovement(parent, QTS_RIFLE).movement, 10);
  for (const [equipment, count] of [[kit, 6], [parent, 5]] as const) {
    const state = createPooledLoadout(equipment.weapons, equipment.carriedFamilies)[QTS_LAUNCHER];
    for (let i = 0; i < count; i++) {
      expect(fireWeapon(state, QTS_LAUNCHER, equipment.weapons)).toBe(true);
      advanceWeapon(state, QTS_LAUNCHER, 1, equipment.weapons);
    }
    expect(fireWeapon(state, QTS_LAUNCHER, equipment.weapons)).toBe(false);
  }
  expect(zoom.read(rifle)?.value).toBe(3); expect(zoom.read(launcher)?.value).toBe(1);
  zoom.step(rifle, -1); zoom.step(launcher, 1);
  expect(zoom.read(rifle)?.value).toBe(1); expect(zoom.read(launcher)?.value).toBe(3);
  const returned = takeRangeArmoryWeapon(profile, kit, 'cc-qts11', QTS_RIFLE)!;
  expect(returned.weapons[QTS_LAUNCHER]).toMatchObject({ capacity: 5, equipment: { variant: 'cc-qts11-launcher' } });
});

it('preserves the Intervention kit while upgrading damage, cycle and reload', () => {
  const mythic = take('ff-intervention'), ultimate = take('ff-final-authority');
  const parent = mythic.weapons[12], rifle = ultimate.weapons[12];
  expect(rifle).toMatchObject({ damage: 180, capacity: 7, handling: { steadyBraced: true }, zoomSteps: [3, 6, 9, 12] });
  expect(rifle.interval).toBeCloseTo(.9); expect(rifle.reload).toBeCloseTo(2.6);
  for (const key of ['weightKg', 'reserve', 'bipod', 'mobility', 'aimFov', 'ballistics'] as const)
    expect(rifle[key]).toEqual(parent[key]);
  expect(equipmentMovement(ultimate, 12)).toEqual(equipmentMovement(mythic, 12));
});
