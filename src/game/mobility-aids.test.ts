import { describe, expect, it } from 'vitest';
import { createProfile, equip, expireLoadoutRentals, resolveLoadout, restoreProfile, tickLoadoutRentals } from './armory-state';
import { equipmentMovement, roundWeightKg } from './fps-encumbrance';
import { MOBILITY_CATALOG, mobilityBenefits, STANDARD_WEBBING, stanceTimeReduction, WHITE_HORSE } from './mobility-aids';
import { besideHorse, horseGait } from './horse-mount';
import { createPooledLoadout } from './ammo-pools';
import { createArena } from './arena-rules';

describe('mobility equipment', () => {
  it('migrates issued webbing and equips exactly one aid independently of armor', () => {
    const base = createProfile();
    expect(restoreProfile(JSON.stringify({ ...base, mobilityAid: undefined })).mobilityAid).toBe(STANDARD_WEBBING);
    const rented = { ...base, rentals: { 'aid-kaki': 60000, [WHITE_HORSE]: 60000 } };
    const swapped = equip(equip(rented, 'aid-kaki', 0), WHITE_HORSE, 0);
    const kit = resolveLoadout(restoreProfile(JSON.stringify(swapped)));
    expect(kit.mobilityAid).toBe(WHITE_HORSE);
    expect(kit.rigId).toBe(base.rig);
    expect(kit.plateId).toBe(base.plate);
    expect(kit.equipmentRentals).not.toHaveProperty('aid-kaki');
    expect(MOBILITY_CATALOG.filter(item => item.tier === 'Mythic')).toHaveLength(2);
    expect(expireLoadoutRentals(tickLoadoutRentals(kit, 60000)).mobilityAid).toBe(STANDARD_WEBBING);
  });

  it('distinguishes gross mass, worn pouches, and the supported weapon', () => {
    const kit = resolveLoadout(createProfile());
    const ammo = createPooledLoadout(kit.weapons, kit.carriedFamilies);
    for (const state of ammo) if (state.magazineInventory) state.magazineInventory.slots.fill(null);
    const weigh = (id: string) => equipmentMovement({ ...kit, mobilityAid: id }, 0, ammo, {});
    const baseline = weigh(STANDARD_WEBBING);
    expect(weigh('aid-kneepads')).toEqual(baseline);
    expect(weigh('aid-one-trip').assistedKg).toBe(0);
    expect(weigh('aid-harness').assistedKg).toBe(0);
    expect(weigh('aid-kaki').assistedKg).toBeCloseTo(kit.weapons[0].weightKg! + ammo[0].magazine * roundWeightKg(kit.weapons[0].caliberMm));
    expect(weigh('aid-kaki').totalKg).toBe(baseline.totalKg);
    expect(weigh('aid-snap-fit').aimSpeed).toBeCloseTo(baseline.aimSpeed / .8);
    expect(weigh(WHITE_HORSE)).toEqual(baseline);
  });

  it('assists pack magazines separately from belt magazines and excludes an off-body carrier', () => {
    const kit = resolveLoadout(createProfile());
    const ammo = createPooledLoadout(kit.weapons, kit.carriedFamilies);
    const inventory = ammo[0].magazineInventory!, mag = inventory.slots.find(Boolean)!;
    inventory.slots.fill(null);
    inventory.carrier = { kind: 'pack', magazines: Array(40).fill(mag) };
    const assisted = (id: string) => equipmentMovement({ ...kit, mobilityAid: id }, 0, ammo, {}).assistedKg;
    expect(assisted('aid-harness')).toBe(0);
    expect(assisted('aid-one-trip')).toBe(8);
    inventory.carrier.kind = 'maid';
    expect(assisted('aid-one-trip')).toBe(0);
  });

  it('applies stance benefits only in their stated direction and terrain', () => {
    const pads = mobilityBenefits('aid-kneepads'), exo = mobilityBenefits('aid-kaki');
    expect(stanceTimeReduction(pads, 'crouch', 1.75, 1.15, true)).toBe(.12);
    expect(stanceTimeReduction(pads, 'crouch', 1.75, 1.15, false)).toBe(0);
    expect(stanceTimeReduction(pads, 'crouch', .55, 1.15, true)).toBe(0);
    expect(stanceTimeReduction(exo, 'stand', .55, 1.75, false)).toBe(.2);
  });

  it('selects horse gaits and requires an accessible place beside the saddle', () => {
    expect(horseGait(1,0,true,true).name).toBe('Gallop');
    expect(horseGait(1,0,false,true).name).toBe('Walk');
    expect(horseGait(1,0,false,false).name).toBe('Trot');
    expect(besideHorse(0,0,0,0,() => undefined)).toBeUndefined();
    expect(besideHorse(0,0,0,0,x => x > 0 ? 0 : undefined)?.x).toBeGreaterThan(1);
  });

  it.each([false, true])('accepts a fresh parked horse on respawn when previously mounted=%s', mounted => {
    const sim = createArena([], 0);
    const id = 'rider';
    sim.addPlayer(id, 'Rider');
    sim.setPlayerEquipmentRentals(id, { [WHITE_HORSE]: 60000 }, WHITE_HORSE);
    const rider = () => sim.snapshot().actors.find(actor => actor.id === id)!;
    const previous = rider();
    const oldHorse = { x: previous.x - 1, y: previous.y - 1.75, z: previous.z, yaw: 0, mounted, gallop: mounted };
    sim.setInput(id, { ...previous, playing: true, horse: oldHorse });
    expect(rider().horse).toEqual(oldHorse);
    sim.setPlayerVitals(id, { health: 0 });
    for (let i = 0; i < 100 && !rider().alive; i++) sim.step(.1);
    const respawn = rider();
    expect(respawn.alive).toBe(true);
    expect(respawn.horse).toBeUndefined();
    const spot = besideHorse(respawn.x, respawn.y - 1.75, respawn.z, respawn.yaw, (_x, y) => y)!;
    const horse = { ...spot, yaw: respawn.yaw, mounted: false, gallop: false };
    sim.setInput(id, { ...respawn, playing: true, horse });
    expect(rider().horse).toEqual(horse);
  });

  it('only replicates an admitted mount and blocks shots at a gallop', () => {
    const sim = createArena([], 1); sim.addPlayer('rider','Rider');
    const actor = sim.snapshot().actors.find(a => a.id === 'rider')!;
    const horse = { x: actor.x, y: actor.y - 1.75, z: actor.z, yaw: 0, mounted: true, gallop: true };
    const input = { ...actor, playing: true, horse };
    sim.setInput(actor.id, input);
    expect(sim.snapshot().actors.find(a => a.id === actor.id)?.horse).toBeUndefined();
    sim.setPlayerEquipmentRentals(actor.id, { [WHITE_HORSE]: 1000 }, WHITE_HORSE);
    sim.setInput(actor.id, input);
    expect(sim.snapshot().actors.find(a => a.id === actor.id)?.horse).toEqual(horse);
    sim.shoot(actor.id, actor, { x: 0, y: 0, z: -1 }, actor.weapon);
    expect(sim.snapshot().actors.find(a => a.id === actor.id)?.shots).toBe(0);
  });
});
