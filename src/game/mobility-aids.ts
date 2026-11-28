import type { ItemTier, ShopItem } from './armory-catalog';

type Benefits = { aim?: number; kneel?: number; prone?: number; crawl?: number; rise?: number; relief?: number; support?: 'pouches' | 'pack' | 'frame' };
function aid(id: string, name: string, tier: ItemTier, requiredLevel: number, price: number, description: string, benefits: Benefits = {}, flavorText?: string) {
  const item: ShopItem = { id, name, tier, requiredLevel, price, category: 'mobilityAid', currency: requiredLevel < 20 ? 'credits' : 'tokens', description, flavorText };
  return { item, benefits };
}
export const STANDARD_WEBBING = 'aid-webbing';
export const WHITE_HORSE = 'aid-horse';
const aids = [
  aid(STANDARD_WEBBING, 'Standard Webbing', 'Issued', 1, 0, 'Issued webbing holds your kit in its usual position. Standard handling and stance changes.'),
  aid('aid-sling', 'Ready Sling', 'Field', 6, 600, 'A two-point sling keeps the stock close to the shoulder. Bring sights up in 10% less time.', { aim: .10 }),
  aid('aid-kneepads', 'Service Kneepads', 'Field', 6, 600, 'Padded shells let you drop to a knee on hard ground in 12% less time.', { kneel: .12 }),
  aid('aid-harness', 'Patrol Harness', 'Elite', 15, 1800, 'An integrated sling cuts aim time by 6%. A hip belt distributes up to 3 kg of worn pouch contents.', { aim: .06, relief: 3, support: 'pouches' }),
  aid('aid-one-trip', 'One Trip', 'Ultra', 24, 460, 'A rigid pack frame transfers up to 8 kg of pack and pouch contents to your hips.', { relief: 8, support: 'pack' }),
  aid('aid-snap-fit', 'Snap Fit', 'Legendary', 32, 720, 'An indexed shoulder support guides the stock into place. Bring sights up in 20% less time.', { aim: .20 }),
  aid('aid-low-profile', 'Low Profile', 'Legendary', 32, 720, 'Low-mounted pouches distribute up to 3 kg. Drop prone in 25% less time. Elbow and knee sliders improve crawl speed on hard ground by 10%.', { prone: .25, crawl: .10, relief: 3, support: 'pouches' }),
  aid('aid-kaki', 'Kaki Exoskeleton', 'Mythic', 40, 1100, 'Arm supports shorten aim time by 16%. Powered joints shorten rising time by 20%. The frame offsets up to 12 kg of your held weapon and attached kit.', { aim: .16, rise: .20, relief: 12, support: 'frame' }),
  aid(WHITE_HORSE, 'White Horse', 'Mythic', 40, 1100, 'A saddled horse waits at deployment. Ride or dismount with Interact. Walk with a light touch or while aiming, trot at full stride, and hold sprint to gallop. Galloping takes both hands.', {}, 'Transport has been arranged.'),
];
export const MOBILITY_CATALOG = aids.map(a => a.item);
const byId = new Map(aids.map(a => [a.item.id, a.benefits]));
export const mobilityBenefits = (id?: string): Benefits => byId.get(id ?? STANDARD_WEBBING) ?? aids[0].benefits;

export function stanceTimeReduction(benefits: Benefits, pose: string, currentEye: number, targetEye: number, hardGround: boolean) {
  if (currentEye < targetEye - .005) return benefits.rise ?? 0;
  if (currentEye <= targetEye + .005) return 0;
  if (pose === 'prone') return benefits.prone ?? 0;
  return pose === 'crouch' && hardGround ? benefits.kneel ?? 0 : 0;
}
