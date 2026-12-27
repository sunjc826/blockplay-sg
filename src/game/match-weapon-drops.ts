import { drawCargo, PROXY_REWARDS } from './proxy-operations';
import { itemById } from './armory-catalog';
import { DEFAULT_VARIANTS, validWeaponIndex } from './fps-rules';
import { physicalWeaponFamilies, primaryWeaponFamily, withWeaponModes } from './weapon-modes';
import { hostile, type FactionActor } from './arena-factions';
import type { WorldZoneId } from './world-zones';
import type { FieldLoot } from './expedition-loot';

export const MATCH_DROP_LIFETIME = 45;
export const MAX_MATCH_DROPS = 24;
/** The lowest a drop may lie: the track bed of an underground station, with a metre to spare. */
export const DEEPEST_DROP = -16;
export const CENTRAL_DROP = { first: 20, interval: 60, warning: 10, secure: 3, contestRadius: 5 } as const;
export const isCentralDrop = (id: string) => id.startsWith('central-drop-');
const centralWeapons: readonly string[] = Object.values(PROXY_REWARDS).flat();
export const isCentralWeapon = (id: unknown) => typeof id === 'string' && centralWeapons.includes(id);
type Contestant = FactionActor & { alive: boolean; x: number; y: number; z: number };
export function contestsCentralDrop(actor: Contestant, claimant: FactionActor, drop: MatchWeaponDrop) {
  return actor.alive && actor.id !== claimant.id && hostile(claimant, actor) && Math.abs(actor.y - drop.y) < 3
    && Math.hypot(actor.x - drop.x, actor.z - drop.z) <= CENTRAL_DROP.contestRadius;
}
export function rollCentralWeapon(random = Math.random) {
  return itemById(drawCargo('arena', random))!;
}
export interface MatchWeaponDrop { id: string; catalogId: string; x: number; y: number; z: number; expires: number; claim?: { by: string; until: number } }
/** Persistent receipt: later snapshots recover the entire current-life kit. */
export interface MatchWeaponPickup { serial: number; catalogId: string; carried: number[]; variants: string[]; central?: true;
  /** Handed over by the weapon ladder: this gun and no other. */ ladder?: true }
export function matchPickupCarry(carried: readonly number[], family: number, active: number) {
  const physical = physicalWeaponFamilies(carried);
  const replaced = physical.includes(family) ? family : family === 2 ? 2
    : physical.includes(primaryWeaponFamily(active)) && primaryWeaponFamily(active) !== 2 ? primaryWeaponFamily(active) : physical.find(f => f !== 2)!;
  return withWeaponModes(physical.map(f => f === replaced ? family : f));
}
export function matchDropLoot(drop: MatchWeaponDrop, zoneId: WorldZoneId): FieldLoot {
  const item = itemById(drop.catalogId)!;
  return { id: drop.id, catalogId: item.id, kind: 'weapon', name: item.name, tier: item.tier, amount: 1,
    zoneId, x: drop.x, y: drop.y, z: drop.z, dropped: true, ...(isCentralDrop(drop.id) && { placement: 'central-crate' }) };
}
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export const matchWeaponItem = (id: unknown) => typeof id === 'string' && id.length <= 40 && itemById(id)?.category === 'weapon'
  && validWeaponIndex(itemById(id)?.family) && primaryWeaponFamily(itemById(id)!.family!) === itemById(id)!.family;
export function validMatchDrop(v: unknown, elapsed: number, matchDuration: number): v is MatchWeaponDrop {
  return record(v) && typeof v.id === 'string' && /^(match|central)-drop-\d+$/.test(v.id) && v.id.length <= 40 && matchWeaponItem(v.catalogId)
    && (!isCentralDrop(v.id) || isCentralWeapon(v.catalogId))
    && (v.claim === undefined || isCentralDrop(v.id) && record(v.claim) && typeof v.claim.by === 'string' && v.claim.by.length <= 100
      && typeof v.claim.until === 'number' && Number.isFinite(v.claim.until) && v.claim.until >= elapsed && v.claim.until <= elapsed + CENTRAL_DROP.secure + .001)
    && ['x','y','z','expires'].every(k => typeof v[k] === 'number' && Number.isFinite(v[k]))
    // A drop lies at its owner's feet, and feet go below the town's level where the ground is graded down to water
    // (Sentosa's shallows, Bishan's river bed) and in an underground station.
    && (v.y as number) >= DEEPEST_DROP && (v.y as number) <= 124 && (v.expires as number) > elapsed && (v.expires as number) <= (isCentralDrop(v.id) ? matchDuration : elapsed + MATCH_DROP_LIFETIME);
}
export function validMatchPickup(v: unknown, ladder = false): v is MatchWeaponPickup {
  if (!record(v) || v.ladder !== (ladder ? true : undefined) || !Number.isSafeInteger(v.serial) || (v.serial as number) <= 0 || !matchWeaponItem(v.catalogId)
    || (v.central !== undefined && (v.central !== true || !isCentralWeapon(v.catalogId)))
    || !Array.isArray(v.carried) || v.carried.length < (ladder ? 1 : 2) || v.carried.length > 5 || !v.carried.every(validWeaponIndex)
    || new Set(v.carried).size !== v.carried.length || !ladder && !v.carried.includes(2)
    || !Array.isArray(v.variants) || v.variants.length !== DEFAULT_VARIANTS.length) return false;
  const physical = physicalWeaponFamilies(v.carried);
  return (ladder ? physical.length === 1 : physical.length >= 2 && physical.length <= 3) && JSON.stringify(withWeaponModes(physical)) === JSON.stringify(v.carried)
    && v.variants.every((id, family) => typeof id === 'string' && itemById(id)?.family === family && itemById(id)?.category === 'weapon')
    && v.carried.includes(itemById(v.catalogId as string)!.family!);
}
