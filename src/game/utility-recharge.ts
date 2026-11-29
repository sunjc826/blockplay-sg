import type { ShopItem } from './armory-catalog';

export const ISSUED_UTILITIES = { recovery: 'kit-bandage', combat: 'grenade-smoke' } as const;
export type UtilityChannel = 'recovery' | 'combat' | 'reserve';
export type UtilityTimers = Partial<Record<UtilityChannel, number>>;

/** The automatic reserve pouch keeps its existing reload trigger. */
export function utilityChannel(item: ShopItem): UtilityChannel {
  return item.grenade ? 'combat' : item.effect?.reserve ? 'reserve' : 'recovery';
}

const secondsByItem: Record<string, number> = {
  'kit-bandage': 40, 'kit-dressing': 55, 'kit-first-aid': 75, 'kit-trauma': 120,
  'kit-plates': 75, 'kit-ammo': 90, 'kit-ammo-refill': 120,
  'grenade-frag': 60, 'grenade-smoke': 60, 'grenade-stun': 45, 'grenade-chilli': 75,
  'grenade-fogging': 90, 'grenade-red-smoke': 60, 'grenade-durian': 90,
  'grenade-sambal': 100, 'grenade-oranges': 100, 'grenade-chope': 90,
  'grenade-whistle': 120, 'grenade-firecrackers': 150, 'grenade-finale': 180,
  'food-kaya-toast': 90, 'food-curry-puff': 75, 'food-chicken-rice': 120,
  'food-bak-kut-teh': 150, 'food-field-ration': 210, 'food-mala-da-la': 150,
  'food-ah-ma-tingkat': 360, 'food-smoking-corner': 300,
};

export function utilityRecharge(id: string) { return secondsByItem[id] ?? 60; }
