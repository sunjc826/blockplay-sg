import type { FittedPart, InternalPart, ItemTier, ShopItem } from './armory-catalog';
import { magnifiedFov } from './fps-rules';

const optic = (power: number): FittedPart => ({
  slot: 'optic', name: power === 1 ? 'Open ring sight' : `Watch prism · ${power}×`,
  description: power === 1 ? 'An open ring leaves the next plate in view.' : 'A low sight for picking up the next bank of plates.',
  stats: { optic: power === 1 ? 'reflex' : 'precision' }, modifiers: { aimFov: magnifiedFov(power) },
  accessories: { sight: power === 1 ? 'holo' : 'prism' },
});
const band = (near: number, far: number, minScale: number, multiplier: number): InternalPart['traits'] =>
  [{ kind: 'falloff', near, far, minScale }, { kind: 'precision', multiplier }];
type Edition = Omit<Partial<ShopItem>, 'build'> & { part: Omit<InternalPart, 'id' | 'description'> };
function edition(id: string, family: number, tier: ItemTier, name: string, description: string, { part, ...options }: Edition): ShopItem {
  return { id, family, tier, name, description, category: 'weapon', price: 0, currency: options.source ? 'credits' : 'tokens',
    ...options, build: [{ ...part, id: id + '-kit', description }] };
}

export const UPPER_TIER_WEAPONS = [
  edition('sar-three', 0, 'Ultra', 'SAR 21 · Three by Three', 'Thirty rounds and a 1.5× service sight. Each trigger press commits up to three shots, then waits for the next press.', {
    requiredLevel: 9, price: 470, accent: '#e6ded0', specialist: true, weightKg: 4.2,
    part: { name: 'Section range kit', fireMode: 'burst', damage: 22, interval: -.020, recoil: -.009, recoilRecovery: .65, traits: band(55, 140, .82, 2.2) },
  }),
  edition('ult-parade', 1, 'Legendary', 'Ultimax · Last Parade', 'Seventy-five rounds and a broad ring sight. The canvas sling brings the gun up quickly after a sprint. Sustained fire widens its group.', {
    requiredLevel: 16, price: 560, accent: '#c7bda5', weightKg: 5.6, fitted: [optic(1), { slot: 'handling', name: 'Parade sling', description: 'Bleached canvas with a worn brass slide.', accessories: { sling: true } }],
    handling: { sprintOut: .65, sustainedSpread: 1.35 },
    part: { name: 'Parade-store drum kit', capacity: 15, damage: 28, interval: -.021, recoil: -.016, recoilRecovery: .83, traits: band(34, 84, .64, 2) },
  }),
  edition('ult-one-drum', 1, 'Mythic', 'Ultimax · One Drum Enough', 'A numbered hundred-round drum and low open sight. Steady walking fire, with a slower aim and a longer drum change.', {
    requiredLevel: 25, price: 740, accent: '#a49f85', weightKg: 6.6, handling: { walkingSpread: .55, aimSpeed: .82 },
    part: { name: 'Section hundred-round drum', capacity: 40, damage: 32, interval: -.025, reload: .65, recoil: -.018, recoilRecovery: .95, traits: band(38, 90, .68, 2.1) },
  }),
  edition('mag-kopi', 3, 'Ultra', 'FN MAG · Kopi Break', 'A stained canvas box holds 100 rounds. Change belts early for a short reload. Running dry takes the full empty-belt change.', {
    requiredLevel: 26, price: 600, weightKg: 12.2, accent: '#846546', handling: { emptyReload: 6.9 },
    part: { name: 'Canvas patrol box', damage: 11, interval: -.018, reload: -1.6, recoil: -.008, recoilRecovery: .22, traits: band(45, 120, .68, 1.5) },
  }),
  edition('mag-shift', 3, 'Legendary', 'FN MAG · Jaga Shift', 'A quick bipod and low 2× prism settle promptly at short stops. The belt carries 100 rounds.', {
    requiredLevel: 32, price: 700, weightKg: 12.7, accent: '#b3af90', bipod: 'quick', fitted: [optic(2)],
    part: { name: 'Shift-watch kit', damage: 18, interval: -.025, recoil: -.012, recoilRecovery: .3, traits: band(52, 120, .63, 1.9) },
  }),
  edition('mag-full-shift', 3, 'Mythic', 'FN MAG · Full Shift', 'A deep green tin holds 200 rounds. The iron sights and heavy bipod suit a long stay. It is slow to aim and slowest to reload from empty.', {
    requiredLevel: 40, price: 840, weightKg: 15.8, accent: '#516447', bipod: 'heavy', handling: { aimSpeed: .74 },
    part: { name: 'Two-hundred-round watch tin', capacity: 100, damage: 24, interval: -.032, reload: 1, recoil: -.015, recoilRecovery: .37, traits: band(60, 120, .58, 2) },
  }),
  edition('cis50-weighbridge', 4, 'Ultra', 'CIS 50MG · Weighbridge', 'A shallow 35-round box and reduced carry weight leave room in the loadout for supplies. The heavy mount retains its normal setup.', {
    requiredLevel: 34, price: 750, weightKg: 25, accent: '#c0b8a2',
    part: { name: 'Light inventory box', capacity: -15, damage: 20, interval: -.028 },
  }),
  edition('cis50-ferry', 4, 'Legendary', 'CIS 50MG · Last Ferry', 'A padded transit support folds quickly after firing. Deploying the mount takes its full setup time. Fifty-round belt.', {
    requiredLevel: 40, price: 850, weightKg: 30, accent: '#8c979c', handling: { foldTime: .16 },
    part: { name: 'Ferry transit support', damage: 30, interval: -.034, recoil: -.011, recoilRecovery: .22 },
  }),
  edition('cis50-port', 4, 'Mythic', 'CIS 50MG · Port Authority', 'A 75-round harbour-watch box, heavy mount and selectable 2× or 6× sight. The complete kit is slow to move.', {
    requiredLevel: 48, price: 980, weightKg: 36, accent: '#aa9271', fitted: [optic(2)], zoomSteps: [2, 6],
    part: { name: 'Port watch kit', capacity: 25, damage: 40, interval: -.04, mobility: .90, recoil: -.015, recoilRecovery: .3 },
  }),
  edition('xm8-standard-bearer', 5, 'Mythic', 'XM8 · Standard Bearer', 'Grey command carbine with a 40-round magazine. The sight settles quickly between bursts.', {
    source: 'enemy', config: 'carbine', accent: '#c5c8bf', weightKg: 3.9, handling: { releaseRecovery: 1.65 },
    part: { name: 'Command carbine kit', capacity: 10, damage: 20, recoilRecovery: .27 },
  }),
  edition('g36-quartermaster', 6, 'Mythic', 'G36 · Quartermaster', 'Two translucent thirty-round magazines share a carrier. Swapping sides is quick. Changing the pair takes longer. A partial magazine keeps its rounds.', {
    source: 'enemy', config: 'rifle', accent: '#9aa59e', weightKg: 4.6, handling: { pairedMagazine: true },
    part: { name: 'Quartermaster magazine pair', damage: 18, recoil: -.004, recoilRecovery: .22 },
  }),
  edition('mg4-rear-guard', 7, 'Legendary', 'MG4 · Rear Guard', 'A stitched pouch gives an early belt-removal stage. Draw the sidearm and the belt change resumes where it stopped.', {
    source: 'enemy', config: 'standard', accent: '#a68d64', bipod: 'quick', handling: { earlyBelt: true },
    part: { name: 'Rear guard belt pouch', damage: 12, reload: .7, recoilRecovery: .16 },
  }),
  edition('mg4-long-count', 7, 'Mythic', 'MG4 · Long Count', 'A 150-round charcoal box and open ring sight. The slower cycle and gentler climb stretch a belt across several target banks.', {
    source: 'enemy', config: 'heavy', accent: '#737573', fitted: [optic(1)], bipod: 'standard',
    part: { name: 'Counted watch belt', capacity: 50, damage: 14, interval: .012, recoil: -.012, recoilRecovery: .26 },
  }),
] as const;

export function ultimateEditions(mythics: readonly ShopItem[]): ShopItem[] {
  function upgrade(parent: string, id: string, name: string, description: string, part: Partial<InternalPart>, options: Partial<ShopItem> = {}): ShopItem {
    const base = mythics.find(item => item.id === parent)!;
    return { ...base, ...options, id, name, description, tier: 'Ultimate', build: [...base.build!, { ...part, id: id + '-issue', name: 'Signature issue', description }] };
  }
  return [
    upgrade('ff-intervention', 'ff-final-authority', 'Foreign Intervention · Final Authority', 'A 180-damage bolt rifle with a 0.90 s cycle and 2.6 s reload. Its braced scope holds the plate in view.', { damage: 20, interval: -.3, reload: -.5 }, { accent: '#c7ab78', handling: { steadyBraced: true } }),
    upgrade('cc-qts11', 'cc-bilateral', 'Win-Win Cooperation · Bilateral Accord', 'A 36-round rifle and six-round integral launcher. Switch modes while shouldered. Each remembers its own 1× or 3× view.', { capacity: 6, reload: -.4 }, { accent: '#6ebda6', zoomSteps: [1, 3], handling: { carryCapacity: 30 } }),
    upgrade('cc-qts11-launcher', 'cc-bilateral-launcher', 'Bilateral Accord · Launcher', 'Six-round integral launcher with a 2.5 s reload and independent 1× or 3× sight.', { capacity: 1, reload: -.5 }, { accent: '#6ebda6', zoomSteps: [1, 3], handling: { magazineOnly: true, carryCapacity: 5 }, fitted: [{ slot: 'optic', name: 'Wide launcher window', description: 'An independent wide view in the common sight housing.', modifiers: { aimFov: magnifiedFov(1) } }] }),
  ];
}
