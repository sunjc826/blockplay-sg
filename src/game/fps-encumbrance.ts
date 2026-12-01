import { mobilityBenefits } from './mobility-aids';
import type { ResolvedLoadout } from './armory-state';
import type { ShopItem } from './armory-catalog';
import { ergonomicsAim, type WeaponState } from './fps-rules';
import { beltWeightKg } from './utility-belt';
import { createPooledLoadout } from './ammo-pools';
import { SPRINT_OUT, SPRINT_OUT_RANGE } from './fps-sprint';

const bounded = (value: number | undefined, fallback: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(max, value)) : fallback;
/** Arcade approximations, including cartridge and feed-link mass; not ballistic energy. */
export const roundWeightKg = (caliber: number) => caliber === 20 ? .15 : caliber === 10.36 ? .045 : caliber >= 12 ? .115 : caliber >= 8 ? .012 : caliber >= 7 ? .024 : .012;
export const supplyWeightKg = (item?: ShopItem) => item?.category === 'consumable'
  ? bounded(item.weightKg, item.effect?.reserve ? 1.2 : item.supplyType === 'food' ? .4 : .5, 10) : 0;

/** Only slotted weapons are carried, including the one in hand (counted once).
 * Stored ownership and cosmetic skins have no mass. Ammo changes live; reloading
 * merely transfers it. Armor stays on the body even when its protection is spent.
 */
export function equipmentMovement(equipment: ResolvedLoadout, active: number,
  ammunition?: readonly WeaponState[], supplies?: Readonly<Record<string, number>>, loadRelief = 0) {
  const carriedWeapons = equipment.carriedFamilies.map(index => ({ weapon: equipment.weapons[index], index }));
  const weaponsKg = carriedWeapons.reduce((kg, { weapon }) => kg + bounded(weapon.weightKg, 3, 100), 0);
  const states = ammunition ?? createPooledLoadout(equipment.weapons, equipment.carriedFamilies);
  // Signature cargo includes its extra rounds in the parent's loaded carry allowance.
  const carriedRounds = (capacity: number, family: number) => Math.min(capacity, equipment.weapons[family]?.handling?.carryCapacity ?? capacity);
  const inventories = new Set<object>();
  const heldFamily = equipment.carriedFamilies.includes(active) ? active : equipment.carriedFamilies[0];
  let pouchAmmoKg = 0, packAmmoKg = 0, heldAmmoKg = 0;
  const ammoKg = carriedWeapons.reduce((kg, { weapon, index }) => {
    const state = states[index], inventory = state?.magazineInventory;
    let reserve = 0;
    if (inventory && !inventories.has(inventory)) {
      inventories.add(inventory);
      reserve = inventory.slots.reduce((sum, mag) => sum + (mag ? carriedRounds(mag.capacity, mag.family) * roundWeightKg(mag.caliberMm) : 0), 0);
      pouchAmmoKg += reserve;
      if (inventory.carrier?.kind === 'pack') {
        const pack = inventory.carrier.magazines.reduce((sum, mag) => sum + carriedRounds(mag.capacity, mag.family) * roundWeightKg(mag.caliberMm), 0);
        packAmmoKg += pack; reserve += pack;
      }
    } else if (!inventory) {
      reserve = bounded(state?.reserve, weapon.reserve, Number.MAX_SAFE_INTEGER) * roundWeightKg(weapon.caliberMm);
      pouchAmmoKg += reserve;
    }
    const pending = state?.pendingMagazine;
    const cap = weapon.handling?.carryCapacity;
    const loaded = bounded(state?.magazine, weapon.capacity, 201);
    const weighted = cap === undefined ? loaded : Math.max(0, loaded - (weapon.capacity - cap));
    const pair = bounded(state?.pairedRounds, 0, weapon.capacity) + bounded(state?.pairOutgoing, 0, weapon.capacity);
    const inWeapon = (weighted + pair) * roundWeightKg(weapon.caliberMm);
    if (index === heldFamily) heldAmmoKg = inWeapon;
    return kg + inWeapon + reserve +
      (pending ? carriedRounds(pending.capacity, pending.family) * roundWeightKg(pending.caliberMm) : 0);
  }, 0);
  // Non-expedition exercises keep an immutable loadout but empty their belt as
  // they go, so what is still carried is weighed rather than what came in.
  const suppliesKg = supplies ? beltWeightKg(supplies, supplyWeightKg) : bounded(equipment.suppliesWeightKg, 0, 1000);
  const totalKg = weaponsKg + ammoKg + suppliesKg + bounded(equipment.armorWeightKg, 0, 100);
  // Weight taxes every carried kilogram; armor's existing mobility measures bulk.
  // A load-bearer meal (food-effects) takes a share off the weight, not the bulk.
  const benefits = mobilityBenefits(equipment.mobilityAid);
  const held = equipment.weapons[heldFamily];
  const supportedKg = suppliesKg + pouchAmmoKg + (benefits.support === 'pack' || benefits.support === 'frame' ? packAmmoKg : 0)
    + (benefits.support === 'frame' ? bounded(held?.weightKg, 3, 100) + heldAmmoKg : 0);
  const assistedKg = Math.min(benefits.relief ?? 0, supportedKg);
  const feltKg = (totalKg - assistedKg) * (1 - bounded(loadRelief, 0, 1));
  const carried = Math.max(.35, Math.min(1, bounded(equipment.mobility, 1, 1) / (1 + feltKg * .006)));
  const inHand = Math.max(.25, bounded(held?.mobility, 1, 1.15));
  const movement = Math.max(.2, Math.min(1, carried * inHand));
  return { totalKg, feltKg, assistedKg, weaponsKg, ammoKg, suppliesKg, carried, inHand, movement,
    // Keep low cover reachable even with heavy equipment; weight still taxes the arc.
    // The load slows the arms a little; the weapon's ergonomics decide the rest of how soon it is on its sights.
    jumpVelocity: .9 + .1 * movement, aimSpeed: Math.max(.2, (.35 + .65 * carried) * ergonomicsAim(held)) / (1 - (benefits.aim ?? 0)),
    // Its mobility decides how well it moves on aim and how soon it fires out of a run.
    // A rifle is 1; a pistol strafes a fifth faster on its sights, a machine gun under three quarters as fast.
    aimMove: Math.max(.7, Math.min(1.25, 1 + 1.5 * (inHand - 1))),
    sprintOut: Math.max(SPRINT_OUT_RANGE.min, Math.min(SPRINT_OUT_RANGE.max, SPRINT_OUT / (inHand * inHand))) };
}
