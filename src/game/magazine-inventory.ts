import type { ReserveCarrier } from './reserve-carrier';
import { validWeaponIndex } from './fps-rules';
import type { WeaponSpec, WeaponState, WeaponFeed } from './fps-rules';

export interface RigMagazine {
  group: string; capacity: number; family: number; caliberMm: number; feed: WeaponFeed;
  /** Set where the calibre and feed are not enough: an MP5's magazine does not go in a P30. */
  magazinePattern?: string;
}
export interface MagazineInventory { carrier?: ReserveCarrier; slots: (RigMagazine | null)[]; heldSlots?: number[]; pouchCount?: number }
// Each block retains nine front addresses followed by nine rear addresses.
// Pouches 0–8 keep their legacy slots 0–17; new fronts start at 18, rears at 27.
// Upgrading a rig never moves a saved magazine or an interrupted reload.
export const REAR_MAGAZINE_OFFSET = 9;
export const MAX_RIG_POUCHES = 12;
export const frontMagazineSlot = (pouch: number) => Math.floor(pouch / REAR_MAGAZINE_OFFSET) * REAR_MAGAZINE_OFFSET * 2 + pouch % REAR_MAGAZINE_OFFSET;
export const rearMagazineSlot = (pouch: number) => frontMagazineSlot(pouch) + REAR_MAGAZINE_OFFSET;
export const isRearMagazineSlot = (slot: number) => slot % (REAR_MAGAZINE_OFFSET * 2) >= REAR_MAGAZINE_OFFSET;
export const doubleStackMagazine = (mag: RigMagazine | undefined | null) => mag?.family === 12 && mag.caliberMm === 10.36 && mag.feed === 'magazine';
export const inventoryPouches = (inventory: MagazineInventory) => inventory.pouchCount ?? Math.min(9, inventory.slots.length);
export const magazinePouch = (slot: number) => Math.floor(slot / (REAR_MAGAZINE_OFFSET * 2)) * REAR_MAGAZINE_OFFSET + slot % REAR_MAGAZINE_OFFSET;
export function magazineSlotOrder(inventory: MagazineInventory) {
  return [0, 1, 2, 3, 4, 5, 8, 9, 6, 7, 10, 11].filter(i => i < inventoryPouches(inventory))
    .flatMap(i => [frontMagazineSlot(i), rearMagazineSlot(i)].filter(slot => slot < inventory.slots.length));
}
/** Rear pockets accept only Intervention magazines; a pouch never mixes feeds. */
export function magazineSlotFits(inventory: MagazineInventory, slot: number, mag: RigMagazine) {
  const pouch = magazinePouch(slot), rear = isRearMagazineSlot(slot);
  if (!Number.isInteger(slot) || pouch < 0 || pouch >= Math.min(MAX_RIG_POUCHES, inventoryPouches(inventory)) || slot >= inventory.slots.length) return false;
  const other = inventory.slots[rear ? frontMagazineSlot(pouch) : rearMagazineSlot(pouch)];
  return rear ? doubleStackMagazine(mag) && (!other || doubleStackMagazine(other))
    : !other || doubleStackMagazine(mag) && doubleStackMagazine(other);
}
export function availableMagazineSlots(state: WeaponState, mag = state.reserveMagazine) {
  const inventory = state.magazineInventory;
  if (!inventory || !mag) return [];
  return magazineSlotOrder(inventory).filter(slot => inventory.slots[slot] === null &&
    !inventory.heldSlots?.some(held => magazinePouch(held) === magazinePouch(slot)) && magazineSlotFits(inventory, slot, mag));
}
export type MagazineSpec = Pick<WeaponSpec, 'capacity' | 'caliberMm'> & Partial<Pick<WeaponSpec, 'feed' | 'rigSlots' | 'magazinePattern'>>;
export const magazineGroup = (spec: MagazineSpec) => `${spec.caliberMm.toFixed(2)}:${spec.feed ?? 'magazine'}${spec.magazinePattern ? `:${spec.magazinePattern}` : ''}`;
export const rigSlotCount = (specs: readonly MagazineSpec[]) => Math.max(6, Math.min(MAX_RIG_POUCHES, Math.floor(specs.find(s => Number.isFinite(s.rigSlots))?.rigSlots ?? 6)));
export const magazineCapacity = (state: WeaponState, spec: Pick<WeaponSpec, 'capacity'>) => state.loadedCapacity ?? spec.capacity;
export const magazineOf = (spec: MagazineSpec, family: number): RigMagazine => ({ group: magazineGroup(spec), capacity: spec.capacity,
  family, caliberMm: spec.caliberMm, feed: spec.feed ?? 'magazine', ...(spec.magazinePattern ? { magazinePattern: spec.magazinePattern } : {}) });
/** The pistol's own magazine, among the 9 mm ones: carried in pairs behind the main gun's. */
export const pistolMagazine = (mag: Pick<MagazineSpec, 'caliberMm' | 'magazinePattern'>) => mag.caliberMm === 9 && !mag.magazinePattern;
export function spareMagazines(state: WeaponState) {
  return state.magazineInventory?.slots.filter(mag => mag?.group === state.magazineGroup).length ?? 0;
}
export function nextMagazineSlot(state: WeaponState) {
  if (!state.magazineInventory) return -1;
  // Torso top row, torso lower row, then upper and lower side pouches.
  return magazineSlotOrder(state.magazineInventory).find(i => state.magazineInventory?.slots[i]?.group === state.magazineGroup) ?? -1;
}
export function reserveRoom(state: WeaponState) {
  return state.magazineInventory ? availableMagazineSlots(state).length > 0 : state.reserve < 999;
}
/** A grabbed magazine belongs to this gun until seated, even across interruptions. */
export function takeRigMagazine(state: WeaponState) {
  if (state.pendingMagazine) return;
  const inventory = state.magazineInventory;
  if (!inventory) return;
  let slot = state.reloadSlot ?? -1;
  if (inventory.slots[slot]?.group !== state.magazineGroup) slot = nextMagazineSlot(state);
  if (slot < 0) return;
  state.reloadSlot = slot;
  state.pendingMagazine = inventory.slots[slot]!;
  inventory.slots[slot] = null;
  (inventory.heldSlots ??= []).push(slot);
}
export function addReserveMagazines(state: WeaponState, count: number, magazine = state.reserveMagazine) {
  const inventory = state.magazineInventory;
  if (!inventory || !magazine || !Number.isFinite(count)) return 0;
  let added = 0;
  for (const i of magazineSlotOrder(inventory)) {
    if (added >= Math.max(0, Math.floor(count))) break;
    if (!availableMagazineSlots(state, magazine).includes(i)) continue;
    inventory.slots[i] = { ...magazine }; added++;
  }
  return added;
}
/** Capacity and physical positions survive saves; malformed magazines are rejected. */
export function restoreMagazine(value: unknown): RigMagazine | null {
  if (!value || typeof value !== 'object') return null;
  const mag = value as RigMagazine;
  if (!Number.isInteger(mag.capacity) || mag.capacity < 1 || mag.capacity > 200 || !validWeaponIndex(mag.family) ||
    ![5.56, 5.8, 7.62, 9, 10.36, 12.7, 20].includes(mag.caliberMm) || !['magazine', 'drum', 'belt'].includes(mag.feed) || ![undefined, 'mp5'].includes(mag.magazinePattern) || mag.group !== magazineGroup(mag)) return null;
  return { group: mag.group, capacity: mag.capacity, family: mag.family, caliberMm: mag.caliberMm, feed: mag.feed, ...(mag.magazinePattern ? { magazinePattern: mag.magazinePattern } : {}) };
}
