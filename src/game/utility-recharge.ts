import type { ShopItem } from './armory-catalog';

export const ISSUED_UTILITIES = { recovery: 'kit-bandage', combat: 'grenade-smoke' } as const;
export type UtilityChannel = 'recovery' | 'combat' | 'reserve';
/**
 * One number per utility, keyed by catalogue id: the match time at which every
 * charge of it is back. Charges come back one after another, so the number
 * says both how many are ready and when the next arrives. No entry, or a time
 * already past, is a full utility.
 */
export type UtilityTimers = Record<string, number>;

/** Which wheel an item sits on. The automatic reserve pouch keeps its existing reload trigger. */
export function utilityChannel(item: ShopItem): UtilityChannel {
  return item.grenade ? 'combat' : item.effect?.reserve ? 'reserve' : 'recovery';
}

/**
 * [charges held at once, seconds for one to come back]. The everyday items
 * are quick and stack, so reaching for one is never the wrong call; the ones
 * that turn a fight hold a single long charge.
 */
const chargeByItem: Record<string, readonly [number, number]> = {
  'kit-bandage': [3, 25], 'kit-dressing': [2, 45], 'kit-first-aid': [2, 80], 'kit-trauma': [1, 120],
  'kit-plates': [2, 60], 'kit-ammo': [2, 75], 'kit-ammo-refill': [1, 120],
  'grenade-frag': [2, 45], 'grenade-smoke': [3, 30], 'grenade-stun': [2, 35], 'grenade-chilli': [2, 60],
  'grenade-fogging': [1, 90], 'grenade-red-smoke': [1, 60], 'grenade-durian': [1, 90],
  'grenade-sambal': [1, 100], 'grenade-oranges': [1, 100], 'grenade-chope': [1, 90],
  'grenade-whistle': [1, 120], 'grenade-firecrackers': [1, 150], 'grenade-finale': [1, 180],
  'food-kaya-toast': [2, 75], 'food-curry-puff': [2, 60], 'food-chicken-rice': [1, 120],
  'food-bak-kut-teh': [1, 150], 'food-field-ration': [1, 210], 'food-mala-da-la': [1, 150],
  'food-ah-ma-tingkat': [1, 360], 'food-smoking-corner': [1, 300],
};

/** Whether `id` names a rechargeable utility. */
export const isUtility = (id: string) => Object.prototype.hasOwnProperty.call(chargeByItem, id);
/** Seconds for one charge to come back. */
export function utilityRecharge(id: string) { return chargeByItem[id]?.[1] ?? 60; }
/** How many charges the utility holds when full. */
export function utilityCapacity(id: string) { return chargeByItem[id]?.[0] ?? 1; }
/** The longest any timer can honestly run: every charge of the slowest utility spent at once. */
export const UTILITY_TIMER_LIMIT = Math.max(...Object.values(chargeByItem).map(([capacity, seconds]) => capacity * seconds));

/** Charges ready at `now`. */
export function utilityCharges(id: string, fullAt: number | undefined, now: number) {
  const left = (fullAt ?? 0) - now;
  if (!(left > 0)) return utilityCapacity(id);
  return Math.max(0, utilityCapacity(id) - Math.ceil(left / utilityRecharge(id) - 1e-6));
}
/** Seconds until the next charge arrives; 0 when full. */
export function utilityNextIn(id: string, fullAt: number | undefined, now: number) {
  const left = (fullAt ?? 0) - now, seconds = utilityRecharge(id);
  if (!(left > 0)) return 0;
  const rest = left % seconds;
  return rest < 1e-6 ? seconds : rest;
}
/** The timer after one charge is used. The caller checks a charge is there. */
export function spendUtility(id: string, fullAt: number | undefined, now: number) {
  return Math.max(fullAt ?? 0, now) + utilityRecharge(id);
}
/** The timer after one charge is handed back, as a found duplicate does. */
export function restoreUtility(id: string, fullAt: number | undefined, now: number) {
  return Math.max(now, (fullAt ?? 0) - utilityRecharge(id));
}
/** Keep only running timers of real utilities, within what the rules could have produced. */
export function validUtilityTimers(timers: unknown, now: number): UtilityTimers {
  const valid: UtilityTimers = {};
  if (!timers || typeof timers !== 'object') return valid;
  for (const [id, at] of Object.entries(timers as Record<string, unknown>)) {
    if (!isUtility(id) || typeof at !== 'number' || !Number.isFinite(at) || at <= now) continue;
    valid[id] = Math.min(at, now + utilityCapacity(id) * utilityRecharge(id));
  }
  return valid;
}
/** How the store and the wheel describe a utility's recharge. */
export function utilityRechargeLabel(id: string) {
  const capacity = utilityCapacity(id), seconds = utilityRecharge(id);
  return capacity > 1 ? `Holds ${capacity} · ${seconds}s each` : `${seconds}s recharge`;
}
