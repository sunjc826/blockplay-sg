import { canRentEquipment, hasItemAccess, isWeaponTerm, RENTAL_HOUR_MS, WEAPON_TERMS, weaponTermPrice, type WeaponTerm } from './weapon-rentals';
import { launcherVariant, primaryWeaponFamily, withWeaponModes } from './weapon-modes';
import { RANGE_DURATION, validRangeDrill, type RangeDrillId } from './range-drills';
import { RAIDER_BOUNTIES, validRaiderBounty, type RaiderBounty } from './combat-rewards';
import { carriedFamilies, restoreCarrySlots, paidBaseline, isMainWeapon, EXTRA_SLOT_ID, SIDEARM_FAMILY, type CarrySlots } from './armory-slots';
import { supplyWeightKg } from './fps-encumbrance';
import { ISSUED_UTILITIES, utilityChannel } from './utility-recharge';
import { beltWeightKg } from './utility-belt';
import { ARMORY_CATALOG, consumableLimit, isEnemyIssue, issuedItems, itemById, type AttachmentSlot, type FittedPart, type InternalPart, type ShopItem } from './armory-catalog';
import { STANDARD_WEBBING } from './mobility-aids';
import { visionSpec, type VisionSpec } from './vision-devices';
import { insertTraits, PLAIN_INSERT, ratedAbsorption, threatOf, type InsertTraits } from './armor-inserts';
import type { MotorVehicleKind } from './vehicle-rules';
import { progression, levelSkip, xpForLevel, ELIMINATION_XP, ELIMINATION_CREDITS, MAX_LEVEL } from './progression';
import { DEFAULT_RANK_SET, isRankSet, rankInsignia } from './rank-insignia';
import { DEFAULT_ENCIK_TONE, type EncikAddress, type EncikTone } from './encik-registers';
import { DEFAULT_VARIANTS, validWeaponIndex, FPS_WEAPONS, SERVICE_ERGONOMICS, builtErgonomics, type WeaponSpec, type WeaponTrait } from './fps-rules';
/** Hardware a variant already carries, by the slot it permanently fills. */
export const fittedParts = (variantId: string): Partial<Record<AttachmentSlot, FittedPart>> =>
  Object.fromEntries((itemById(variantId)?.fitted ?? []).map(part => [part.slot, part]));
export const slotIsFitted = (variantId: string, slot: AttachmentSlot) => !!fittedParts(variantId)[slot];
/** attachments is retained empty for v1 save compatibility; it never affects gameplay. */
export interface GunEquipment { variant: string; skin: string; attachments: Partial<Record<AttachmentSlot, string>> }
export interface ArmoryProfile { carry: CarrySlots; version: 1; xp: number; vehicleSkins: Record<MotorVehicleKind, string>; credits: number; tokens: number; owned: string[]; rentalClock: 'playtime'; rentals: Record<string, number>; guns: GunEquipment[]; rig: string; plate: string; rewarded: string[]; exercises: number;
  /** Old v1 saves keep counted supplies here until their one-time refund. */
  consumables: Record<string, number>; quickItem: string; utilityChoices?: Partial<Record<'recovery' | 'combat', string>>;
  /** Owned supply types left in the locker, excluded from deployment and carried weight. */
  stowedSupplies?: string[];
  /** Which set of rank titles and badges the profile wears. */
  rankSet: string;
  /** Whether the Encik's tone follows your rank, or stays the way he greets a recruit. */
  encikTone: EncikTone;
  /** The head-mounted night-vision or thermal device worn, by catalog id. */
  vision: string; mobilityAid: string;
  /** What the frag, smoke and stun are dressed as, by catalog id. */
  grenadeSkin: string }
export const STORAGE_KEY = 'blockplay.armory.v1', ISSUED_GRENADES = 'throwable-issued';
export function createProfile(): ArmoryProfile { return { carry: { main: 0, extra: null }, version: 1, xp: 0, vehicleSkins: { car: 'paint-issued', helicopter: 'paint-issued' }, grenadeSkin: ISSUED_GRENADES, credits: 1600, tokens: 300, owned: [...issuedItems], rentalClock: 'playtime', rentals: {}, guns: DEFAULT_VARIANTS.map(variant => ({ variant, skin: 'skin-issued', attachments: {} })), rig: 'rig-ilbv', plate: 'plate-none', rewarded: [], exercises: 0, consumables: {}, utilityChoices: {}, stowedSupplies: [], quickItem: '', rankSet: DEFAULT_RANK_SET, encikTone: DEFAULT_ENCIK_TONE, vision: 'vision-none', mobilityAid: STANDARD_WEBBING }; }
export const MAX_PROFILE_BALANCE = 1_000_000;
const finiteBalance = (n: unknown, fallback: number) => typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(MAX_PROFILE_BALANCE, Math.floor(n))) : fallback;
export function withStartingValues(profile: ArmoryProfile, level: number, credits: number, tokens: number): ArmoryProfile {
  if (!Number.isInteger(level) || level < 1 || level > MAX_LEVEL ||
      ![credits, tokens].every(n => Number.isInteger(n) && n >= 0 && n <= MAX_PROFILE_BALANCE)) return profile;
  const xp = level === progression(profile.xp).level ? profile.xp : xpForLevel(level);
  return xp === profile.xp && credits === profile.credits && tokens === profile.tokens ? profile : { ...profile, xp, credits, tokens };
}

/** Trusted in-memory expedition equipment. Never use this to admit a save or LAN peer. */
export function restoreFieldProfile(value: ArmoryProfile, options: { deferRentalExpiry?: boolean } = {}): ArmoryProfile {
  const result = restoreProfile(JSON.stringify({ ...value, owned: value.owned.filter(id => !!itemById(id) && !canRentEquipment(itemById(id)!)) }));
  if (options.deferRentalExpiry) for (const [id, remaining] of Object.entries(value.rentals)) {
    if (itemById(id) && canRentEquipment(itemById(id)!) && remaining === 0) result.rentals[id] = 0;
  }
  const available = (id: string) => hasItemAccess(result, id) || (options.deferRentalExpiry && result.rentals[id] === 0);
  result.owned = [...new Set([...result.owned, ...value.owned.filter(id => !!itemById(id))])];
  for (const [i, gun] of value.guns.entries()) {
    const item = itemById(gun.variant);
    if (item?.category === 'weapon' && item.family === i && available(item.id)) result.guns[i].variant = item.id;
    if (itemById(gun.skin)?.category === 'skin' && available(gun.skin)) result.guns[i].skin = gun.skin;
  }
  for (const category of ['rig', 'plate', 'vision', 'mobilityAid', 'grenadeSkin'] as const) if (itemById(value[category])?.category === category && available(value[category])) result[category] = value[category];
  for (const kind of ['car', 'helicopter'] as const) if (itemById(value.vehicleSkins[kind])?.category === 'vehicleSkin' && available(value.vehicleSkins[kind])) result.vehicleSkins[kind] = value.vehicleSkins[kind];
  result.carry = restoreCarrySlots(value.carry, options.deferRentalExpiry ? [...result.owned, ...Object.keys(result.rentals)] : result.owned, result.rentals, result.guns);
  return result;
}

export function restoreProfile(raw: string | null, now = Date.now()): ArmoryProfile {
  const base = createProfile(); if (!raw) return base;
  try {
    const value = JSON.parse(raw); if (!value || value.version !== 1) return base;
    base.xp = finiteBalance(value.xp, 0);
    base.credits = finiteBalance(value.credits, base.credits); base.tokens = finiteBalance(value.tokens, base.tokens);
    // Paid equipment is rental-only. Enemy issue never enters a saved locker.
    base.owned = [...new Set([...issuedItems, ...(Array.isArray(value.owned) ? value.owned.filter((id: unknown) => typeof id === 'string' && !!itemById(id) && !isEnemyIssue(itemById(id)) && !canRentEquipment(itemById(id)!)) : [])])] as string[];
    if (value.rentals && typeof value.rentals === 'object' && !Array.isArray(value.rentals)) {
      for (const [id, savedTime] of Object.entries(value.rentals)) {
        const remaining = typeof savedTime === 'number' ? (value.rentalClock === 'playtime' ? savedTime : savedTime - now) : 0;
        const item = itemById(id);
        if (item && canRentEquipment(item) && !base.owned.includes(id) && Number.isFinite(remaining) && remaining >= 1 && remaining <= Number.MAX_SAFE_INTEGER) base.rentals[id] = Math.floor(remaining);
      }
    }
    // Convert former non-weapon unlocks once, retaining any longer active balance.
    // Legacy permanent weapons keep their existing migration to issued variants.
    for (const id of Array.isArray(value.owned) ? value.owned : []) {
      const item = typeof id === 'string' ? itemById(id) : undefined;
      if (item && item.category !== 'weapon' && canRentEquipment(item)) base.rentals[id] = Math.max(base.rentals[id] ?? 0, RENTAL_HOUR_MS);
    }
    const valid = (id: unknown, category: string) => typeof id === 'string' && hasItemAccess(base, id) && itemById(id)?.category === category;
    for (const i of FPS_WEAPONS.keys()) {
      const gun = value.guns?.[i]; if (!gun) continue;
      if (valid(gun.variant, 'weapon') && itemById(gun.variant)?.family === i) base.guns[i].variant = gun.variant;
      if (valid(gun.skin, 'skin')) base.guns[i].skin = gun.skin;
      // Modular attachments were retired; both slots keep their empty defaults.
    }
    base.carry = restoreCarrySlots(value.carry, base.owned, base.rentals, base.guns);
    for (const kind of ['car', 'helicopter'] as const) if (valid(value.vehicleSkins?.[kind], 'vehicleSkin')) base.vehicleSkins[kind] = value.vehicleSkins[kind];
    if (valid(value.rig, 'rig')) base.rig = value.rig;
    if (valid(value.plate, 'plate')) base.plate = value.plate;
    if (valid(value.mobilityAid, 'mobilityAid')) base.mobilityAid = value.mobilityAid;
    if (valid(value.vision, 'vision')) base.vision = value.vision;
    if (valid(value.grenadeSkin, 'grenadeSkin')) base.grenadeSkin = value.grenadeSkin;
    base.rewarded = Array.isArray(value.rewarded) ? value.rewarded.filter((id: unknown) => typeof id === 'string').slice(-100) : [];
    base.exercises = finiteBalance(value.exercises, 0);
    if (value.consumables && typeof value.consumables === 'object') for (const [id, held] of Object.entries(value.consumables)) {
      if (itemById(id)?.category !== 'consumable') continue;
      const count = typeof held === 'number' && Number.isFinite(held) ? Math.max(0, Math.min(consumableLimit(itemById(id)), Math.floor(held))) : 0;
      const item = itemById(id)!;
      // Old stock is absent from the restored profile, so saving it completes the refund.
      const oldPrice = id === 'kit-bandage' ? 150 : id === 'grenade-smoke' ? 80 : item.price;
      base[item.currency] = Math.min(MAX_PROFILE_BALANCE, base[item.currency] + count * oldPrice);
    }
    base.stowedSupplies = Array.isArray(value.stowedSupplies) ? [...new Set<string>(value.stowedSupplies.filter((id: unknown) => typeof id === 'string' && itemById(id)?.category === 'consumable'))] : [];
    if (typeof value.quickItem === 'string' && itemById(value.quickItem)?.category === 'consumable') base.quickItem = value.quickItem;
    base.utilityChoices = {};
    for (const group of ['combat', 'recovery'] as const) {
      const item = itemById(value.utilityChoices?.[group] ?? base.quickItem);
      if (item?.category === 'consumable' && utilityChannel(item) === group && hasItemAccess(base, item.id)) base.utilityChoices[group] = item.id;
    }
    // A set registered by code that is no longer loaded falls back to the default.
    if (isRankSet(value.rankSet)) base.rankSet = value.rankSet;
    if (value.encikTone === 'recruit' || value.encikTone === 'rank') base.encikTone = value.encikTone;
    return base;
  } catch { return base; }
}
export function purchase(profile: ArmoryProfile, id: string, term?: WeaponTerm) {
  const item = itemById(id);
  if (!item) return { profile, message: 'Item unavailable.' };
  if (term !== undefined && (!isWeaponTerm(term) || !canRentEquipment(item))) return { profile, message: 'Rental term unavailable for this item.' };
  if (isEnemyIssue(item)) return { profile, message: 'Not sold. Take one from the enemy on an expedition.' };
  const rentable = canRentEquipment(item), rentalTerm = term ?? '1h';
  if (!rentable && profile.owned.includes(id)) return { profile, message: 'Already owned. Equip it below.' };
  if (progression(profile.xp).level < (item.requiredLevel || 1)) return { profile, message: `Unlocks at level ${item.requiredLevel}. Earn XP in the range.` };
  const price = rentable ? weaponTermPrice(item, rentalTerm) : item.price;
  if (profile[item.currency] < price) return { profile, message: `Not enough ${item.currency}.` };
  const rentals = { ...profile.rentals };
  if (rentable) {
    const hours = WEAPON_TERMS.find(option => option.id === rentalTerm)!.hours;
    const remaining = Math.max(0, rentals[id] ?? 0) + hours * RENTAL_HOUR_MS;
    if (!Number.isSafeInteger(remaining)) return { profile, message: 'Rental duration limit reached.' };
    rentals[id] = remaining;
    const extending = hasItemAccess(profile, id);
    const stowedSupplies = item.category === 'consumable' && !extending
      ? [...new Set([...(profile.stowedSupplies ?? []), id])] : profile.stowedSupplies;
    return { profile: { ...profile, [item.currency]: profile[item.currency] - price, rentals, stowedSupplies, owned: profile.owned.filter(ownedId => ownedId !== id) }, message: `${item.name} ${extending ? 'extended by' : 'rented for'} ${hours} ${hours === 1 ? 'hour' : 'hours'}. Equip it in your loadout.` };
  }
  delete rentals[id];
  return { profile: { ...profile, [item.currency]: profile[item.currency] - price, rentals, owned: [...profile.owned, id] }, message: `${item.name} unlocked permanently.` };
}

/** Remove elapsed rentals and return each equipped item to its free issued choice. */
export function expireRentals(profile: ArmoryProfile): ArmoryProfile {
  const expired = Object.entries(profile.rentals ?? {}).filter(([, remaining]) => remaining <= 0).map(([id]) => id);
  if (!expired.length) return profile;
  const lost = (id: string) => expired.includes(id) && !profile.owned.includes(id);
  const guns = profile.guns.map((gun, family) => lost(gun.variant) || lost(gun.skin) ? {
    ...gun, variant: lost(gun.variant) ? DEFAULT_VARIANTS[family] : gun.variant,
    skin: lost(gun.skin) ? 'skin-issued' : gun.skin, attachments: {},
  } : gun);
  const rentals = { ...profile.rentals };
  for (const id of expired) delete rentals[id];
  return { ...profile, rentals, guns,
    carry: restoreCarrySlots(profile.carry, profile.owned, rentals, profile.guns),
    rig: lost(profile.rig) ? 'rig-ilbv' : profile.rig,
    plate: lost(profile.plate) ? 'plate-none' : profile.plate,
    mobilityAid: lost(profile.mobilityAid) ? STANDARD_WEBBING : profile.mobilityAid,
    vision: lost(profile.vision) ? 'vision-none' : profile.vision,
    grenadeSkin: lost(profile.grenadeSkin) ? ISSUED_GRENADES : profile.grenadeSkin,
    vehicleSkins: Object.fromEntries(Object.entries(profile.vehicleSkins).map(([kind, id]) => [kind, lost(id) ? 'paint-issued' : id])) as ArmoryProfile['vehicleSkins'],
  };
}

/** Voluntarily end one paid lease. Wallets and unrelated equipment are untouched. */
export function discardRental(profile: ArmoryProfile, id: string): ArmoryProfile {
  const item = itemById(id);
  if (!item || !canRentEquipment(item) || !(profile.rentals[id] > 0)) return profile;
  return expireRentals({ ...profile, rentals: { ...profile.rentals, [id]: 0 } });
}

/** Spend only gameplay time reported by a running engine. Menus and offline saves never tick. */
export function spendRentalTime(profile: ArmoryProfile, elapsedMs: number, options: { deferRentalExpiry?: boolean } = {}): ArmoryProfile {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0 || !Object.keys(profile.rentals).length) return profile;
  const next = { ...profile, rentals: Object.fromEntries(Object.entries(profile.rentals).map(([id, remaining]) => [id, Math.max(0, remaining - elapsedMs)])) };
  return options.deferRentalExpiry ? next : expireRentals(next);
}

/** Street vendors sell carried supplies only and put the purchase straight in the quick slot. */
export interface VendorPurchaseResult { profile: ArmoryProfile; message: string; purchased: boolean }
export function purchaseFromVendor(profile: ArmoryProfile, id: string, price?: number): VendorPurchaseResult {
  const item = itemById(id);
  if (item?.category !== 'consumable') return { profile, message: 'That item is not sold by this vendor.', purchased: false };
  const cost = typeof price === 'number' && Number.isFinite(price) ? Math.max(1, Math.floor(price)) : item.price;
  if (progression(profile.xp).level < (item.requiredLevel || 1)) return { profile, message: `Unlocks at level ${item.requiredLevel}. Earn XP in the range.`, purchased: false };
  if (profile[item.currency] < cost) return { profile, message: `Not enough ${item.currency}.`, purchased: false };
  if (!canRentEquipment(item)) return { profile, message: 'Already issued.', purchased: false };
  const remaining = (profile.rentals[id] ?? 0) + RENTAL_HOUR_MS;
  if (!Number.isSafeInteger(remaining)) return { profile, message: 'Rental duration limit reached.', purchased: false };
  const next = equip({ ...profile, [item.currency]: profile[item.currency] - cost, rentals: { ...profile.rentals, [id]: remaining } }, id, 0);
  return { profile: next, message: `${item.name} rented for one play hour and equipped.`, purchased: true };
}
/**
 * Buys the XP standing between a profile and its next level. The wallet pays
 * for exactly the gap `levelSkip` priced and the XP lands on the threshold, so
 * a bought level opens at zero progress rather than carrying a remainder
 * nobody paid for, and buying twice costs what the two gaps cost separately.
 *
 * A level still only unlocks the right to buy: the item's own price is
 * untouched, so this shortens the climb to a gate rather than opening it.
 */
export function purchaseLevel(profile: ArmoryProfile) {
  const skip = levelSkip(profile.xp);
  if (skip.atMax) return { profile, message: `Level ${MAX_LEVEL} is the ceiling.` };
  if (profile.tokens < skip.price) return { profile, message: `Not enough tokens. Level ${skip.next} costs ${skip.price}.` };
  return { profile: { ...profile, tokens: profile.tokens - skip.price, xp: xpForLevel(skip.next) },
    message: `Level ${skip.next} reached. Its equipment is purchasable now.` };
}
/**
 * Who the Encik is addressing. The rank is the *title* rather than the graded
 * label, because "Nice work, Corporal III" is not how anybody speaks, and a
 * set with no titles at all falls back to what he calls a stranger.
 */
export function encikAddress(profile: ArmoryProfile): EncikAddress {
  const level = progression(profile.xp).level;
  return { level, rank: rankInsignia(level, profile.rankSet).title, tone: profile.encikTone };
}
export function chooseEncikTone(profile: ArmoryProfile, tone: EncikTone): ArmoryProfile {
  return tone !== profile.encikTone && (tone === 'rank' || tone === 'recruit') ? { ...profile, encikTone: tone } : profile;
}
/** Rank sets are a free choice of dress, not a purchase; an unknown id is ignored. */
export function chooseRankSet(profile: ArmoryProfile, id: string): ArmoryProfile {
  return isRankSet(id) && id !== profile.rankSet ? { ...profile, rankSet: id } : profile;
}
/** Assign an owned configuration to a carry slot; rejected assignments spend nothing. */
export function selectCarryWeapon(profile: ArmoryProfile, slot: 'main' | 'extra', family: number | null): ArmoryProfile {
  const carry = restoreCarrySlots(profile.carry, profile.owned, profile.rentals);
  if (slot === 'extra' && !hasItemAccess(profile, EXTRA_SLOT_ID)) return profile;
  if (family === null) return slot === 'extra' ? { ...profile, carry: { ...carry, extra: null } } : profile;
  if (!isMainWeapon(family) || family === (slot === 'main' ? carry.extra : carry.main) || !hasItemAccess(profile, profile.guns[family]?.variant)) return profile;
  return { ...profile, carry: { ...carry, [slot]: family } };
}
/** Packing a utility controls its field availability and carried weight. */
export function isSupplyCarried(profile: ArmoryProfile, id: string) {
  return itemById(id)?.category === 'consumable' && hasItemAccess(profile, id) && !(profile.stowedSupplies ?? []).includes(id);
}
export function setSupplyCarried(profile: ArmoryProfile, id: string, carried: boolean): ArmoryProfile {
  if (itemById(id)?.category !== 'consumable' || !hasItemAccess(profile, id)) return profile;
  const stowed = new Set(profile.stowedSupplies ?? []);
  if (carried) stowed.delete(id); else stowed.add(id);
  return { ...profile, stowedSupplies: [...stowed] };
}
export function equip(profile: ArmoryProfile, id: string, family: number, vehicle: MotorVehicleKind = 'car'): ArmoryProfile {
  const item = itemById(id);
  if (item?.category === 'consumable') {
    if (!hasItemAccess(profile, id)) return profile;
    const group = utilityChannel(item);
    return { ...setSupplyCarried(profile, id, true), quickItem: id,
      utilityChoices: group === 'reserve' ? profile.utilityChoices : { ...profile.utilityChoices, [group]: id } };
  }
  if (!item || !hasItemAccess(profile, id) || !validWeaponIndex(family)) return profile;
  if (item.category === 'vehicleSkin') return { ...profile, vehicleSkins: { ...profile.vehicleSkins, [vehicle]: id } };
  if (item.category === 'rig' || item.category === 'plate' || item.category === 'vision' || item.category === 'mobilityAid' || item.category === 'grenadeSkin') return { ...profile, [item.category]: id };
  if (item.category === 'weapon' && item.family !== family) return profile;
  const gun: GunEquipment = { ...profile.guns[family], attachments: {} };
  if (item.category === 'weapon') gun.variant = id;
  if (item.category === 'skin') gun.skin = id;
  const guns: ArmoryProfile['guns'] = [...profile.guns]; guns[family] = gun;
  // Slot the platform after the variant is in place: carrying checks the
  // variant it will carry, which on an enemy-issue platform is the only owned one.
  const next = { ...profile, guns };
  return item.category === 'weapon' && family !== SIDEARM_FAMILY && !carriedFamilies(next).includes(family) ? selectCarryWeapon(next, 'main', family) : next;
}
/** Spends one of a held supply. Unknown or empty ids leave the profile untouched. */
export function consumeItem(profile: ArmoryProfile, id: string): ArmoryProfile {
  const held = profile.consumables[id] || 0;
  if (!held) return profile;
  const consumables = { ...profile.consumables };
  if (held > 1) consumables[id] = held - 1; else delete consumables[id];
  return { ...profile, consumables };
}
export function isEquipped(profile: ArmoryProfile, item: ShopItem, family: number, vehicle: MotorVehicleKind = 'car') {
  const gun = profile.guns[family];
  if (item.category === 'weapon' && !hasItemAccess(profile, item.id)) return false;
  if (item.category === 'consumable') return isSupplyCarried(profile, item.id);
  return item.category === 'vehicleSkin' ? profile.vehicleSkins[vehicle] === item.id : item.category === 'rig' ? profile.rig === item.id : item.category === 'plate' ? profile.plate === item.id : item.category === 'mobilityAid' ? profile.mobilityAid === item.id : item.category === 'vision' ? profile.vision === item.id : item.category === 'grenadeSkin' ? profile.grenadeSkin === item.id : item.category === 'weapon' ? gun.variant === item.id && carriedFamilies(profile).includes(family) : item.category === 'skin' ? gun.skin === item.id :
    false;
}
/** Fixed trait precedence: platform, variant build, then variant fittings. */
export const collectTraits = (...sources: readonly (readonly WeaponTrait[] | undefined)[]) => sources.flatMap(source => source ?? []);
/**
 * Builds a variant's figures from the platform and the hardware it is made of,
 * so a number in the shop is the sum of named parts rather than a value written
 * beside the weapon's name. Deltas add; mobility multiplies; ballistics replace.
 * Internal hardware shifts the platform's figures; fixed fittings then scale them.
 */
export function applyBuild(base: WeaponSpec, parts: readonly InternalPart[] = []): WeaponSpec {
  const spec: WeaponSpec = { ...base, traits: [...base.traits ?? []] };
  for (const part of parts) {
    spec.damage += part.damage ?? 0; spec.capacity += part.capacity ?? 0;
    spec.interval += part.interval ?? 0; spec.reload += part.reload ?? 0; spec.recoil += part.recoil ?? 0;
    spec.recoilRecovery += part.recoilRecovery ?? 0;
    spec.mobility *= part.mobility ?? 1;
    if (part.ergonomics) spec.ergonomics = (spec.ergonomics ?? SERVICE_ERGONOMICS) + part.ergonomics;
    if (part.caliberMm !== undefined) spec.caliberMm = part.caliberMm;
    if (part.ballistics) spec.ballistics = part.ballistics;
    if (part.fireMode) spec.fireMode = part.fireMode;
    if (part.feed) spec.feed = part.feed;
    if (part.traits) spec.traits = [...spec.traits ?? [], ...part.traits];
  }
  return spec;
}
/** A variant as it leaves the armoury, before its fixed fittings are applied. */
export const variantSpec = (item: ShopItem) =>
  item.category === 'weapon' && item.family !== undefined ? { ...applyBuild(FPS_WEAPONS[item.family], item.build), handling: item.handling, zoomSteps: item.zoomSteps ?? FPS_WEAPONS[item.family].zoomSteps, bipod: item.bipod ?? FPS_WEAPONS[item.family].bipod, requiresMount: item.requiresMount ?? FPS_WEAPONS[item.family].requiresMount, weightKg: item.weightKg ?? FPS_WEAPONS[item.family].weightKg,
    ergonomics: builtErgonomics(applyBuild(FPS_WEAPONS[item.family], item.build).ergonomics, FPS_WEAPONS[item.family].weightKg, item.weightKg) } : null;
/** Host bots and player loadouts must fire the same fitted weapon, including its suppressor and optic. */
export function fittedVariantSpec(item: ShopItem): WeaponSpec | null {
  const spec = variantSpec(item);
  return spec ? applyFixedFittings({ ...spec, traits: collectTraits(spec.traits, ...(item.fitted ?? []).map(part => part.traits)) }, item.fitted ?? []) : null;
}
function applyFixedFittings<T extends WeaponSpec>(spec: T, fittings: readonly FittedPart[]): T {
  for (const part of fittings) {
    if (part.slot === 'optic' && part.stats?.optic) spec.optic = part.stats.optic;
    if (part.accessories) spec.accessories = { ...spec.accessories, ...part.accessories };
    const mod = part.modifiers; if (!mod) continue;
    spec.capacity += mod.capacity || 0; spec.reload *= mod.reload || 1; spec.recoil *= mod.recoil || 1;
    spec.recoilRecovery *= mod.recoilRecovery || 1; spec.mobility *= mod.mobility || 1;
    if (mod.aimFov) spec.aimFov = mod.aimFov;
    if (mod.velocity) spec.ballistics = Object.freeze({ ...spec.ballistics, velocity: Math.round(spec.ballistics.velocity * mod.velocity) });
  }
  return spec;
}
export interface EquippedWeapon extends WeaponSpec { equipment: GunEquipment; rentalRemainingMs?: number; accent?: string; traits: readonly WeaponTrait[] }
/**
 * What a rig and its inserts cost in movement. `mobility` scales walking speed;
 * carrying weight also costs vertical reach and time to aim in, so protection is
 * a decision rather than a free 100 points.
 */
export const carriedWeight = (mobility: number) => 1 - (Number.isFinite(mobility) ? Math.max(0, Math.min(1, mobility)) : 1);
export const jumpScale = (mobility: number) => Math.max(.3, 1 - carriedWeight(mobility) * 2.2);
export const aimSpeedScale = (mobility: number) => Math.max(.3, 1 - carriedWeight(mobility) * 1.8);
/** A worn vision device and what it does to the picture. */
export interface WornVision { id: string; name: string; spec: VisionSpec }
/** `mobility` is armor bulk only; equipmentMovement resolves final player motion.
 * `armorWeightKg` is everything worn: rig, inserts and a head-mounted device. */
export interface ResolvedLoadout { mobilityAid?: string; vision?: WornVision; grenadeSkin?: string;
  /** Active-play balances for worn gear, finishes and the extra main slot. */
  equipmentRentals?: Record<string, number>;
  /** Catalog identities used by the worn first person equipment. */
  rigId: string; plateId: string;
  /** What the inserts are rated for and what else they do (armor-inserts). */
  insert: InsertTraits; carriedFamilies: number[]; armorWeightKg: number; suppliesWeightKg: number; weapons: EquippedWeapon[]; armor: number; absorption: number; mobility: number; rigName: string; plateName: string; vehicleSkins: Record<MotorVehicleKind, string>;
  quickItem?: ShopItem; quickCount: number;
  /** Every supply carried in, by id: the utility belt's contents at the start. */
  utilityChoices?: ArmoryProfile['utilityChoices']; supplies: Record<string, number>; stowedSupplies?: readonly string[] }
export function resolveLoadout(profile: ArmoryProfile, options: { deferRentalExpiry?: boolean } = {}): ResolvedLoadout {
  if (!options.deferRentalExpiry) profile = expireRentals(profile);
  const rig = itemById(profile.rig)!, plate = itemById(profile.plate)!;
  const visionItem = itemById(profile.vision), spec = visionSpec(visionItem?.id);
  const vision = visionItem && spec ? { id: visionItem.id, name: visionItem.name, spec } : undefined;
  const weapons = profile.guns.map((gun, i) => {
    const id = launcherVariant(i, profile.guns[primaryWeaponFamily(i)]?.variant) ?? gun.variant;
    const variant = itemById(id)!;
    // Only the selected variant defines hardware. Ignore legacy/injected
    // attachment data even if a caller bypasses save restoration.
    const fittings = variant.fitted ?? [];
    const built = variantSpec(variant)!;
    const spec: EquippedWeapon = { ...built, name: variant.name, equipment: { ...gun, variant: id, attachments: {} }, rentalRemainingMs: !profile.owned.includes(gun.variant) ? profile.rentals?.[gun.variant] : undefined, accent: variant.accent,
      reserveCarrier: rig.reserveCarrier, rigSlots: 6 + Math.ceil((rig.carry || 0) / 30),
      reserve: (built.handling?.carryCapacity ?? built.capacity) * (i === 2 ? 2 : built.feed && built.feed !== 'magazine' ? 3 : 4),
      traits: collectTraits(built.traits, ...fittings.map(part => part.traits)) };
    return applyFixedFittings(spec, fittings);
  });
  const supplies = Object.fromEntries(ARMORY_CATALOG.filter(item => item.category === 'consumable' && !isEnemyIssue(item)
    && !(profile.stowedSupplies ?? []).includes(item.id)
    && (hasItemAccess(profile, item.id) || options.deferRentalExpiry && profile.rentals[item.id] === 0)).map(item => [item.id, 1]));
  const quickItem = supplies[profile.quickItem] ? itemById(profile.quickItem) : undefined;
  const equippedIds = new Set([...Object.keys(supplies), profile.rig, profile.plate, profile.vision, profile.mobilityAid, profile.grenadeSkin, ...profile.guns.map(gun => gun.skin), ...Object.values(profile.vehicleSkins), EXTRA_SLOT_ID]);
  const equipmentRentals = Object.fromEntries(Object.entries(profile.rentals).filter(([id]) => equippedIds.has(id) && !profile.owned.includes(id)));
  return { equipmentRentals, utilityChoices: { ...ISSUED_UTILITIES, ...profile.utilityChoices }, mobilityAid: profile.mobilityAid ?? STANDARD_WEBBING, grenadeSkin: profile.grenadeSkin, rigId: rig.id, plateId: plate.id, vision, weapons, carriedFamilies: carriedFamilies(options.deferRentalExpiry ? { ...profile, owned: [...profile.owned, ...Object.keys(profile.rentals)] } : profile), armorWeightKg: (rig.weightKg ?? 0) + (plate.weightKg ?? 0) + (visionItem?.weightKg ?? 0), suppliesWeightKg: beltWeightKg(supplies, supplyWeightKg), supplies, stowedSupplies: [...(profile.stowedSupplies ?? [])], vehicleSkins: { ...profile.vehicleSkins }, quickItem, quickCount: supplies[profile.quickItem] || 0, armor: plate.protection || 0, absorption: plate.absorption || 0, insert: insertTraits(plate), mobility: (rig.mobility || 1) * (plate.mobility || 1), rigName: rig.name, plateName: plate.name };
}
/** Tick the session's independent lease balances; menus and pauses never call this. */
export function tickLoadoutRentals(equipment: ResolvedLoadout, elapsedMs: number): ResolvedLoadout {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return equipment;
  return { ...equipment,
    equipmentRentals: Object.fromEntries(Object.entries(equipment.equipmentRentals ?? {}).map(([id, remaining]) => [id, Math.max(0, remaining - elapsedMs)])),
    weapons: equipment.weapons.map(weapon => weapon.rentalRemainingMs === undefined ? weapon : { ...weapon, rentalRemainingMs: Math.max(0, weapon.rentalRemainingMs - elapsedMs) }),
  };
}
/** Replaces exhausted equipment without replenishing ammunition or supplies. */
export function expireLoadoutRentals(equipment: ResolvedLoadout): ResolvedLoadout {
  const expired = Object.entries(equipment.equipmentRentals ?? {}).filter(([, remaining]) => remaining <= 0).map(([id]) => id);
  if (!expired.length && !equipment.weapons.some(weapon => weapon.rentalRemainingMs !== undefined && weapon.rentalRemainingMs <= 0)) return equipment;
  const issued = resolveLoadout(createProfile()), rigExpired = expired.includes(equipment.rigId), plateExpired = expired.includes(equipment.plateId);
  const visionExpired = !!equipment.vision && expired.includes(equipment.vision.id);
  const rig = itemById(rigExpired ? issued.rigId : equipment.rigId)!, plate = itemById(plateExpired ? issued.plateId : equipment.plateId)!;
  const vision = visionExpired ? undefined : equipment.vision;
  const equipmentRentals = { ...equipment.equipmentRentals };
  for (const id of expired) delete equipmentRentals[id];
  const weapons = equipment.weapons.map((weapon, family) => {
    const variantExpired = weapon.rentalRemainingMs !== undefined && weapon.rentalRemainingMs <= 0;
    const skinExpired = expired.includes(weapon.equipment.skin);
    if (!variantExpired && !skinExpired && !rigExpired) return weapon;
    const fallback = variantExpired ? issued.weapons[family] : weapon;
    return { ...fallback, reserveCarrier: rigExpired ? undefined : weapon.reserveCarrier, rigSlots: rigExpired ? issued.weapons[family].rigSlots : weapon.rigSlots,
      equipment: { ...fallback.equipment, skin: skinExpired ? 'skin-issued' : weapon.equipment.skin } };
  });
  const available = (family: number) => !paidBaseline(family) || (equipment.weapons[family].rentalRemainingMs ?? 1) > 0;
  const [heldMain, ...others] = equipment.carriedFamilies;
  const main = available(heldMain) ? heldMain : 0;
  const extra = others.find(family => isMainWeapon(family) && available(family) && family !== main);
  const supplies = { ...equipment.supplies };
  for (const id of expired) delete supplies[id];
  const quickItem = equipment.quickItem && supplies[equipment.quickItem.id] ? equipment.quickItem : undefined;
  return { ...equipment, equipmentRentals, weapons, supplies, quickItem, quickCount: quickItem ? 1 : 0, suppliesWeightKg: beltWeightKg(supplies, supplyWeightKg),
    ...(rigExpired ? { rigId: issued.rigId, rigName: issued.rigName } : {}),
    ...(plateExpired ? { plateId: issued.plateId, plateName: issued.plateName, armor: issued.armor, absorption: issued.absorption, insert: issued.insert } : {}),
    ...(equipment.mobilityAid && expired.includes(equipment.mobilityAid) ? { mobilityAid: STANDARD_WEBBING } : {}),
    ...(visionExpired ? { vision: undefined } : {}),
    ...(equipment.grenadeSkin && expired.includes(equipment.grenadeSkin) ? { grenadeSkin: ISSUED_GRENADES } : {}),
    armorWeightKg: (rig.weightKg ?? 0) + (plate.weightKg ?? 0) + (itemById(vision?.id ?? '')?.weightKg ?? 0),
    mobility: (rig.mobility || 1) * (plate.mobility || 1),
    carriedFamilies: withWeaponModes([main, ...(extra !== undefined && !expired.includes(EXTRA_SLOT_ID) ? [extra] : []), SIDEARM_FAMILY]),
    vehicleSkins: Object.fromEntries(Object.entries(equipment.vehicleSkins).map(([kind, id]) => [kind, expired.includes(id) ? 'paint-issued' : id])) as ResolvedLoadout['vehicleSkins'],
  };
}
/** Preview may temporarily own the selected item; it never mutates the actual wallet. */
export function previewLoadout(profile: ArmoryProfile, item: ShopItem, family: number) {
  return resolveLoadout(equip({ ...profile, owned: [...profile.owned, item.id] }, item.id, family));
}
/**
 * One hit on someone wearing inserts. `hit` says what struck them: a round's
 * calibre is held to the insert's rating, and `roll`, a draw from 0 to 1, is
 * tested against its chance to glance a round off. Without it the hit meets
 * the plain share, as blasts and recoil do.
 */
export function applyArmorDamage(health: number, armor: number, amount: number, absorption: number, hit?: { insert?: InsertTraits; caliberMm?: number; roll?: number }) {
  const insert = hit?.insert ?? PLAIN_INSERT, round = threatOf(hit?.caliberMm) !== undefined;
  if (round && insert.deflect > 0 && hit?.roll !== undefined && hit.roll < insert.deflect) return { health, armor, blocked: 0, deflected: true };
  const share = round ? ratedAbsorption(absorption, insert.stops, hit?.caliberMm) : absorption;
  const incoming = Math.max(0, amount), blocked = Math.min(Math.max(0, armor), incoming * Math.max(0, Math.min(1, share)));
  return { health: Math.max(0, health - (incoming - blocked)), armor: Math.max(0, armor - blocked), blocked, deflected: false };
}
export interface ExerciseReward { drill?: RangeDrillId; targetCount?: number; id: string; hits: number; shots: number; landed: number; elapsed: number; combat: boolean }
export function rewardAmount(result: ExerciseReward) {
  const accuracy = Math.min(1, result.landed / Math.max(1, result.shots));
  return 250 + Math.round(accuracy * 100) + Math.max(0, 100 - Math.floor(result.elapsed)) + (result.combat ? 100 : 0);
}
export function completionXp(result: ExerciseReward) { return 200 + Math.round(Math.min(1, result.landed / Math.max(1, result.shots)) * 100) + (result.combat ? 100 : 0); }
export function claimElimination(profile: ArmoryProfile, id: string, bounty?: RaiderBounty): ArmoryProfile {
  if (!id || profile.rewarded.includes(id)) return profile;
  const reward = validRaiderBounty(bounty) ? RAIDER_BOUNTIES[bounty] : { xp: ELIMINATION_XP, credits: ELIMINATION_CREDITS };
  return { ...profile, xp: Math.min(MAX_PROFILE_BALANCE, profile.xp + reward.xp), credits: Math.min(MAX_PROFILE_BALANCE, profile.credits + reward.credits), rewarded: [...profile.rewarded, id].slice(-100) };
}
export function claimReward(profile: ArmoryProfile, result: ExerciseReward): ArmoryProfile {
  if (!result.id || profile.rewarded.includes(result.id) || !Number.isFinite(result.elapsed) || result.elapsed < 0 ||
    ![result.hits, result.shots, result.landed].every(n => Number.isSafeInteger(n) && n >= 0) || result.landed > result.shots) return profile;
  if (result.drill === undefined) { if (result.hits !== 8 || result.shots < 8 || result.landed < 8) return profile; }
  else {
    if (!validRangeDrill(result.drill) || result.drill === 'continuous' || result.hits < 1) return profile;
    if (result.drill === 'classic' && (!Number.isInteger(result.targetCount) || result.targetCount! < 1 || result.targetCount! > 64 || result.hits !== result.targetCount)) return profile;
    if (result.drill === 'timed' && (result.elapsed < RANGE_DURATION || result.elapsed > RANGE_DURATION + .25)) return profile;
  }
  return { ...profile, xp: Math.min(MAX_PROFILE_BALANCE, profile.xp + completionXp(result)), credits: Math.min(MAX_PROFILE_BALANCE, profile.credits + rewardAmount(result)), rewarded: [...profile.rewarded, result.id].slice(-100), exercises: profile.exercises + 1 };
}
export const SHOP_CATEGORIES = [
  { id: 'weapon', label: 'Weapons' }, { id: 'skin', label: 'Skins' }, { id: 'armor', label: 'Armor' }, { id: 'vision', label: 'Vision' }, { id: 'mobilityAid', label: 'Mobility' }, { id: 'food', label: 'Food' }, { id: 'utility', label: 'Utilities' }, { id: 'grenadeSkin', label: 'Grenade skins' }, { id: 'vehicleSkin', label: 'Vehicles' },
] as const;
export const catalogSize = ARMORY_CATALOG.length;
