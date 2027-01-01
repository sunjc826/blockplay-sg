import { magazineCapacity, nextMagazineSlot, spareMagazines, takeRigMagazine, type RigMagazine, type MagazineInventory } from './magazine-inventory';
import type { BipodKind } from './weapon-support';
import type { WeaponAccessories } from './weapon-accessories';
/** Arcade tuning, intentionally independent of real equipment specifications. */
import { MACHINE_GUN_LAYOUT } from './machine-gun-layout';
import { ENEMY_WEAPON_LAYOUT } from './enemy-weapon-layout';
import { falloffScale, muzzleBallistics, type BallisticSpec } from './fps-ballistics';
export type WeaponOptic = 'integrated' | 'reflex' | 'precision' | 'iron';
export const HIP_FOV = 65;
/** The world's field of view at full aim: a small push-in, not a magnified sight. Optic powers stay measured against HIP_FOV. */
export const ADS_WORLD_FOV = 60;
/** The held weapon's own camera at full aim. */
export const ADS_VIEW_FOV = 54;
/** World field of view for an eased aim amount from 0 (hip) to 1 (aimed). */
export const aimWorldFov = (aim: number) => HIP_FOV + (ADS_WORLD_FOV - HIP_FOV) * aim;
export const magnifiedFov = (zoom: number) => 2 * Math.atan(Math.tan(HIP_FOV * Math.PI / 360) / zoom) * 180 / Math.PI;
export const opticMagnification = (weapon: WeaponSpec) => Math.tan(HIP_FOV * Math.PI / 360) / Math.tan(weapon.aimFov * Math.PI / 360);
/** Whether a gun aims through the SAR 21's own scope, whatever its power, and so still has the open sights on top of it. */
export const ownScope = (weapon: WeaponSpec) => weapon.id === 'sar21-inspired' && weapon.optic !== 'reflex' && !weapon.accessories?.sight;
/** The other sight the eye can go to on a gun that has two: a dot beside the scope, or open sights on top of it. */
export const secondSight = (weapon: WeaponSpec | undefined) =>
  !weapon ? null : weapon.accessories?.offsetDot ? 'dot' as const : ownScope(weapon) ? 'irons' as const : null;
/**
 * Behavior an item grants, as opposed to the numbers it shifts. The shop folds
 * these alongside the scalar modifiers and the engine reads them at the point of
 * use, so a catalog entry can change how a weapon acts rather than only how it
 * scores. Not every kind is wired into the engine yet; see docs/ARMORY-ROADMAP.md.
 */
export type WeaponTrait =
  | { kind: 'falloff'; near: number; far: number; minScale: number }
  | { kind: 'precision'; multiplier: number }
  | { kind: 'splash'; radius: number; minScale: number }
  | { kind: 'penetration'; surfaces: number; decay: number }
  | { kind: 'reload-single'; shellSeconds: number }
  | { kind: 'zeroing'; distance: number }
  | { kind: 'on-kill'; heal?: number; ammo?: number };
export type WeaponTraitKind = WeaponTrait['kind'];
/** Later sources win, matching how an attachment optic replaces the weapon's own. */
export function findTrait<K extends WeaponTraitKind>(traits: readonly WeaponTrait[] | undefined, kind: K) {
  let found: Extract<WeaponTrait, { kind: K }> | undefined;
  // The comparison cannot narrow a generic key, so the match is asserted once here.
  for (const trait of traits ?? []) if (trait.kind === kind) found = trait as Extract<WeaponTrait, { kind: K }>;
  return found;
}
/**
 * `recoil` is how hard one round throws the muzzle; `recoilRecovery` is how
 * fast it comes back, as a multiple of the baseline settle rate. See
 * `fps-recoil` for why a kick needs both numbers rather than one.
 */
/** How the platform is fed, which decides what a capacity part looks like and is called. */
export type WeaponFeed = 'magazine' | 'drum' | 'belt';
/** How the action holds its next round: closed (rifles, pistol) keeps one in the chamber; open (machine guns) does not. */
export type WeaponBolt = 'open' | 'closed';
export interface VariantHandling {
  releaseRecovery?: number; sprintOut?: number; sustainedSpread?: number; walkingSpread?: number;
  magazineOnly?: boolean; carryCapacity?: number; emptyReload?: number; foldTime?: number; pairedMagazine?: boolean; earlyBelt?: boolean; steadyBraced?: boolean;
}
/** A service rifle's ergonomics: the score at which a weapon comes up to the eye at the baseline rate. */
export const SERVICE_ERGONOMICS = 70;
/**
 * How fast a weapon comes onto its sights, as a multiple of a service rifle's
 * rate, from its ergonomics score. In proportion to the score: a pistol at 92
 * is up about a third sooner, a general-purpose machine gun at 36 takes twice
 * as long. Separate from `mobility`, which is how the weapon moves on foot.
 */
export const ergonomicsAim = (weapon?: Pick<WeaponSpec, 'ergonomics'>) => {
  const score = weapon?.ergonomics;
  return Math.max(.2, Math.min(1.3, (typeof score === 'number' && Number.isFinite(score) ? score : SERVICE_ERGONOMICS) / SERVICE_ERGONOMICS));
};
/**
 * A variant's ergonomics from its platform's: the square root of the weight
 * ratio, so a build a fifth heavier loses about a tenth. Integral launchers
 * weigh nothing of their own and keep the score they were given.
 */
export const builtErgonomics = (score: number | undefined, platformKg = 0, builtKg = platformKg) =>
  Math.max(5, Math.min(100, Math.round((score ?? SERVICE_ERGONOMICS) * (platformKg > 0 && builtKg > 0 ? Math.sqrt(platformKg / builtKg) : 1))));
export interface WeaponSpec { /** A magazine that fits only its own platform, where the calibre and feed alone would let another gun take it. */ magazinePattern?: string; /** 0–100: how readily the weapon comes onto its sights (`ergonomicsAim`); 70 is a service rifle. */ ergonomics?: number; handling?: VariantHandling; reserveCarrier?: import('./reserve-carrier').ReserveCarrierKind; /** Available optical zoom detents; aimFov is the default power. */ zoomSteps?: readonly number[]; /** Manual bolt cycle occupies the firing interval. */ action?: 'bolt'; /** Physical spare-container positions on the worn rig. */ rigSlots?: number; bipod?: BipodKind; /** Muzzle, rail, sight and brace the variant is fitted with; see weapon-accessories. */ accessories?: WeaponAccessories; feed?: WeaponFeed; bolt?: WeaponBolt; requiresMount?: boolean; /** Unloaded arcade carry mass, in kg. */ weightKg?: number; fireMode?: 'auto' | 'semi' | 'burst'; caliberMm: number; id: string; name: string; role: string; capacity: number; reserve: number; interval: number; reload: number; recoil: number; recoilRecovery: number; sightHeight: number; damage: number; aimFov: number; mobility: number; optic?: WeaponOptic; ballistics: BallisticSpec; traits?: readonly WeaponTrait[] }
export const FPS_WEAPONS: readonly WeaponSpec[] = [
  // The rifle holds its damage to twice the support weapon's range; the support
  // weapon trades that away for its volume of fire. Paid variants lift both bands.
  // The support weapon also kicks harder and settles slower than the rifle, which
  // is what its volume of fire is bought with.
  { caliberMm: 5.56, id: 'sar21-inspired', weightKg: 3.8, name: 'SAR 21', role: 'Bullpup rifle', capacity: 30, reserve: 120, interval: 0.12, reload: 1.8, recoil: 0.018, recoilRecovery: 1, sightHeight: 0.289, damage: 36, aimFov: magnifiedFov(1.5), mobility: 1, ergonomics: 72, optic: 'integrated', ballistics: muzzleBallistics(970),
    traits: [{ kind: 'falloff', near: 30, far: 90, minScale: 0.55 }, { kind: 'precision', multiplier: 1.6 }] },
  { caliberMm: 5.56, id: 'ultimax-inspired', feed: 'drum', bolt: 'open', bipod: 'standard', weightKg: 5, name: 'Ultimax', role: 'Support weapon', capacity: 60, reserve: 180, interval: 0.085, reload: 2.5, recoil: 0.026, recoilRecovery: 0.85, sightHeight: .2445, damage: 30, aimFov: HIP_FOV, mobility: 1, ergonomics: 60, optic: 'reflex', ballistics: muzzleBallistics(970),
    traits: [{ kind: 'falloff', near: 14, far: 45, minScale: 0.40 }, { kind: 'precision', multiplier: 1.5 }] },
  { caliberMm: 9, id: 'p30-inspired', weightKg: 0.8, name: 'P30', role: 'Semi-auto pistol', fireMode: 'semi', capacity: 15, reserve: 60, interval: .22, reload: 1.25, recoil: .022, recoilRecovery: 1.35, sightHeight: .2158, damage: 28, aimFov: HIP_FOV, mobility: 1.14, ergonomics: 92, optic: 'iron', ballistics: muzzleBallistics(650),
    traits: [{ kind: 'falloff', near: 12, far: 42, minScale: .35 }, { kind: 'precision', multiplier: 1.8 }] },
  { caliberMm: 7.62, id: 'mag-inspired', feed: 'belt', bolt: 'open', bipod: 'standard', weightKg: 11.8, name: 'FN MAG', role: 'General-purpose MG', capacity: 100, reserve: 200, interval: .12, reload: 4.6, recoil: .042, recoilRecovery: .75, sightHeight: MACHINE_GUN_LAYOUT['mag-inspired'].sightHeight, damage: 60, aimFov: HIP_FOV, mobility: .74, ergonomics: 36, optic: 'iron', ballistics: muzzleBallistics(840),
    traits: [{ kind: 'falloff', near: 45, far: 120, minScale: .70 }, { kind: 'precision', multiplier: 1.5 }] },
  { requiresMount: true, caliberMm: 12.7, id: 'cis50-inspired', feed: 'belt', bolt: 'open', bipod: 'heavy', weightKg: 30, name: 'CIS 50MG', role: 'Heavy machine gun', capacity: 50, reserve: 100, interval: .14, reload: 5.8, recoil: .064, recoilRecovery: .65, sightHeight: MACHINE_GUN_LAYOUT['cis50-inspired'].sightHeight, damage: 160, aimFov: HIP_FOV, mobility: .55, ergonomics: 22, optic: 'iron', ballistics: muzzleBallistics(890),
    traits: [{ kind: 'falloff', near: 55, far: 140, minScale: .75 }, { kind: 'precision', multiplier: 1.4 }] },
  // Enemy issue: carried by opposing forces and taken from them, never sold.
  // The carbine trades the SAR's reach for a quicker cycle and lighter handling;
  // the rifle sits beside the SAR; the LMG is the Ultimax's belt-fed rival.
  { caliberMm: 5.56, id: 'xm8-inspired', weightKg: 3.4, name: 'XM8', role: 'Modular carbine', capacity: 30, reserve: 120, interval: .1, reload: 1.75, recoil: .017, recoilRecovery: 1.1, sightHeight: ENEMY_WEAPON_LAYOUT['xm8-inspired'].sightHeight, damage: 33, aimFov: HIP_FOV, mobility: 1.04, ergonomics: 76, optic: 'reflex', ballistics: muzzleBallistics(920),
    traits: [{ kind: 'falloff', near: 24, far: 75, minScale: .5 }, { kind: 'precision', multiplier: 1.6 }] },
  { caliberMm: 5.56, id: 'g36-inspired', weightKg: 3.6, name: 'G36', role: 'Assault rifle', capacity: 30, reserve: 120, interval: .11, reload: 1.9, recoil: .016, recoilRecovery: 1.05, sightHeight: ENEMY_WEAPON_LAYOUT['g36-inspired'].sightHeight, damage: 36, aimFov: magnifiedFov(3), mobility: 1, ergonomics: 70, optic: 'integrated', ballistics: muzzleBallistics(920),
    traits: [{ kind: 'falloff', near: 32, far: 95, minScale: .55 }, { kind: 'precision', multiplier: 1.6 }] },
  { caliberMm: 5.56, id: 'mg4-inspired', feed: 'belt', bolt: 'open', bipod: 'standard', weightKg: 8.2, name: 'MG4', role: 'Light machine gun', capacity: 100, reserve: 200, interval: .075, reload: 3.8, recoil: .024, recoilRecovery: .85, sightHeight: ENEMY_WEAPON_LAYOUT['mg4-inspired'].sightHeight, damage: 31, aimFov: HIP_FOV, mobility: .9, ergonomics: 46, optic: 'iron', ballistics: muzzleBallistics(925),
    traits: [{ kind: 'falloff', near: 22, far: 65, minScale: .45 }, { kind: 'precision', multiplier: 1.5 }] },
  // Freedom Force cargo rewards. Append families to preserve save/network indexes.
  { caliberMm: 5.56, id: 'ff-scar-l', weightKg: 3.6, name: 'Soft Power', role: 'Freedom Force assault rifle', capacity: 30, reserve: 120, interval: .095, reload: 1.8, recoil: .012, recoilRecovery: 1.25, sightHeight: .3065, damage: 36, aimFov: HIP_FOV, mobility: 1.02, ergonomics: 74, optic: 'reflex', ballistics: muzzleBallistics(970),
    traits: [{ kind: 'falloff', near: 40, far: 110, minScale: .65 }, { kind: 'precision', multiplier: 2 }] },
  { caliberMm: 7.62, id: 'ff-scar-h', weightKg: 4.2, name: 'Hard Power', role: 'Freedom Force battle rifle', capacity: 20, reserve: 80, interval: .13, reload: 2.1, recoil: .025, recoilRecovery: 1.15, sightHeight: .3065, damage: 55, aimFov: magnifiedFov(2), mobility: .96, ergonomics: 66, optic: 'precision', ballistics: muzzleBallistics(850),
    traits: [{ kind: 'falloff', near: 55, far: 140, minScale: .75 }, { kind: 'precision', multiplier: 2.2 }] },
  { caliberMm: 7.62, id: 'ff-longwatch', zoomSteps: [2, 4], weightKg: 5.2, name: 'Smart Power', role: 'Freedom Force precision rifle', fireMode: 'semi', capacity: 20, reserve: 80, interval: .24, reload: 2.3, recoil: .014, recoilRecovery: 1.8, sightHeight: .310, damage: 80, aimFov: magnifiedFov(4), mobility: .9, ergonomics: 56, optic: 'precision', ballistics: muzzleBallistics(1300),
    traits: [{ kind: 'falloff', near: 80, far: 180, minScale: .85 }, { kind: 'precision', multiplier: 2.4 }] },
  { caliberMm: 5.56, id: 'ff-oicw', weightKg: 6.8, name: 'Peace Offering', role: 'Freedom Force prototype rifle', capacity: 40, reserve: 160, interval: .08, reload: 2.4, recoil: .006, recoilRecovery: 1.45, sightHeight: .371, damage: 48, aimFov: magnifiedFov(4), mobility: .84, ergonomics: 48, optic: 'precision', ballistics: muzzleBallistics(1240),
    traits: [{ kind: 'falloff', near: 70, far: 180, minScale: .85 }, { kind: 'precision', multiplier: 2.4 }] },
  { caliberMm: 10.36, id: 'ff-intervention', zoomSteps: [3, 6, 9, 12], action: 'bolt', fireMode: 'semi', bipod: 'standard', weightKg: 12, name: 'Foreign Intervention', role: 'Freedom Force bolt-action sniper', capacity: 7, reserve: 28, interval: 1.2, reload: 3.1, recoil: .065, recoilRecovery: 1.3, sightHeight: .2935, damage: 120, aimFov: magnifiedFov(6), mobility: .72, ergonomics: 32, optic: 'precision', ballistics: muzzleBallistics(1500),
    traits: [{ kind: 'falloff', near: 120, far: 320, minScale: .8 }, { kind: 'precision', multiplier: 2.5 }] },
  // Integral mode, unlocked only while the parent rifle occupies a carry slot.
  { caliberMm: 20, id: 'ff-oicw-launcher', weightKg: 0, fireMode: 'semi', name: 'Peace Offering · Launcher', role: 'Integral impact grenade launcher', capacity: 6, reserve: 12, interval: .9, reload: 3.3, recoil: .04, recoilRecovery: 1, sightHeight: .371, damage: 220, aimFov: magnifiedFov(4), mobility: .84, ergonomics: 48, optic: 'precision', traits: [{ kind: 'falloff', near: 0, far: 220, minScale: 1 }, { kind: 'splash', radius: 7, minScale: .2 }], ballistics: { velocity: 70, drop: 9.8 } },
  // Collective Corps cargo rewards. 5.8 mm magazines are their own group, shared only between these three.
  // The bullpup wins up close and loses at range; the 191 reaches furthest of the three per shot for its handling.
  { caliberMm: 5.8, id: 'cc-gatekeeper', weightKg: 3.5, name: 'Strong Objection No. 496', role: 'Collective Corps bullpup assault rifle', capacity: 30, reserve: 120, interval: .085, reload: 2.2, recoil: .013, recoilRecovery: 1.2, sightHeight: .320, damage: 38, aimFov: HIP_FOV, mobility: 1.04, ergonomics: 76, optic: 'reflex', ballistics: muzzleBallistics(930),
    traits: [{ kind: 'falloff', near: 30, far: 90, minScale: .55 }, { kind: 'precision', multiplier: 2 }] },
  { caliberMm: 5.8, id: 'cc-network', weightKg: 3.4, name: 'Consensus Builder', role: 'Collective Corps service rifle', capacity: 30, reserve: 120, interval: .1, reload: 1.9, recoil: .011, recoilRecovery: 1.3, sightHeight: .310, damage: 42, aimFov: magnifiedFov(3), mobility: 1, ergonomics: 72, optic: 'precision', ballistics: muzzleBallistics(990),
    traits: [{ kind: 'falloff', near: 50, far: 130, minScale: .7 }, { kind: 'precision', multiplier: 2.2 }] },
  { caliberMm: 5.8, id: 'cc-qts11', weightKg: 5.6, name: 'Win-Win Cooperation', role: 'Collective Corps prototype rifle', capacity: 30, reserve: 120, interval: .09, reload: 2.2, recoil: .009, recoilRecovery: 1.35, sightHeight: .393, damage: 44, aimFov: magnifiedFov(3), mobility: .88, ergonomics: 54, optic: 'precision', ballistics: muzzleBallistics(1050),
    traits: [{ kind: 'falloff', near: 60, far: 160, minScale: .8 }, { kind: 'precision', multiplier: 2.2 }] },
  // Integral mode, as with Peace Offering: lighter gun, shorter magazine, quicker to work.
  { caliberMm: 20, id: 'cc-qts11-launcher', handling: { magazineOnly: true }, weightKg: 0, fireMode: 'semi', name: 'Win-Win Cooperation · Launcher', role: 'Integral impact grenade launcher', capacity: 5, reserve: 10, interval: .8, reload: 3, recoil: .036, recoilRecovery: 1.05, sightHeight: .393, damage: 220, aimFov: magnifiedFov(3), mobility: .88, ergonomics: 54, optic: 'precision', traits: [{ kind: 'falloff', near: 0, far: 220, minScale: 1 }, { kind: 'splash', radius: 7, minScale: .2 }], ballistics: { velocity: 70, drop: 9.8 } },
  { caliberMm: 5.56, id: 'm16-inspired', weightKg: 3.3, name: 'M16', role: 'Armed Forces service rifle', capacity: 30, reserve: 120, interval: .105, reload: 1.85, recoil: .015, recoilRecovery: 1.25, sightHeight: .2513, damage: 32, aimFov: HIP_FOV, mobility: 1.02, ergonomics: 70, optic: 'iron', ballistics: muzzleBallistics(970),
    // Open sights at 1x are the handicap, so the rifle itself is the kindest of the 5.56s to shoot:
    // a soft, quick-settling kick, the long barrel's reach, and a well-placed round that pays.
    traits: [{ kind: 'falloff', near: 40, far: 110, minScale: .65 }, { kind: 'precision', multiplier: 2 }] },
  // The submachine gun: the quickest gun to bring up and to walk with after the pistol, at its best inside a room. It fires
  // the pistol's round from its own long magazine, so past fifteen metres any rifle has the better of it.
  { caliberMm: 9, magazinePattern: 'mp5', id: 'mp5-inspired', weightKg: 2.5, name: 'MP5', role: 'Submachine gun', capacity: 30, reserve: 120, interval: .075, reload: 1.7, recoil: .012, recoilRecovery: 1.3, sightHeight: .2365, damage: 26, aimFov: HIP_FOV, mobility: 1.08, ergonomics: 84, optic: 'iron', ballistics: muzzleBallistics(650),
    traits: [{ kind: 'falloff', near: 15, far: 45, minScale: .35 }, { kind: 'precision', multiplier: 1.5 }] },
];

/** Stable family indexes are shared by saves, keyboard shortcuts and LAN packets. */
export const validWeaponIndex = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < FPS_WEAPONS.length;
export { DEFAULT_VARIANTS } from './weapon-family-ids';

/**
 * The ammunition in one weapon. `magazine` is every round in the gun, the
 * chambered one included, so a full closed-bolt rifle reads capacity + 1.
 * `reloadRemaining` is seconds left in the reload under way, measured against
 * its full `reloadDuration`, so its complement is how far through it is.
 *
 * A closed-bolt gun (rifles, the pistol) fires the round in its chamber and
 * feeds the next from the magazine; with the magazine out it still has that one
 * round, and run dry it must chamber a fresh one. An open-bolt gun (the machine
 * guns) holds no round in the chamber: `chambered` means its bolt is cocked,
 * which it stops being when the belt or drum runs dry.
 *
 * A reload takes the magazine out (`RELOAD_POINTS.out`), seats a fresh one
 * (`seat`) and, from empty, goes on to work the charging handle, chambering a
 * round or cocking the bolt (`EMPTY_RELOAD.chamber`).
 * The rounds left in a removed magazine are discarded; a chambered round stays.
 * A reload can be interrupted (`interruptReload`); `reloadSaved` keeps how far it got, and the
 * next reload of that weapon resumes there.
 */
export interface WeaponState {
  /** Rounds in the coupled magazine, including a partly spent first side. */
  pairedRounds?: number;
  pairReverse?: boolean;
  pairOutgoing?: number;
  reloadSeconds?: number;
  magazineInventory?: MagazineInventory;
  magazineGroup?: string;
  reserveMagazine?: RigMagazine;
  loadedCapacity?: number;
  /** Host mirror of the next magazine; carried stock remains client-owned. */
  reloadCapacity?: number;
  pendingMagazine?: RigMagazine;
  reloadSlot?: number;
  magazine: number; reserve: number; cooldown: number; reloadRemaining: number;
  /** Closed bolt: a round sits in the chamber. Open bolt: the bolt is cocked. Missing reads as "rounds in the gun". */
  chambered?: boolean;
  /** The magazine is out of the gun: an interrupted reload left the well empty. */
  magazineOut?: boolean;
  /** Share of an interrupted reload already done, which the next reload resumes from. */
  reloadSaved?: number;
  /** The reload under way began with nothing ready to fire, so it ends by chambering. */
  reloadEmpty?: boolean }
/** What the ammunition rules need of a weapon; the arena host passes its own sanitized copies. */
export type AmmoSpec = Pick<WeaponSpec, 'capacity' | 'reload' | 'interval' | 'bolt' | 'handling'>;
const separateChamber = (weapon: AmmoSpec) => weapon.bolt !== 'open' && !weapon.handling?.magazineOnly;
export const isChambered = (state: WeaponState) => state.chambered ?? state.magazine > 0;
/** A round in the chamber, counted in `magazine`; only a closed bolt ever has one. */
export const chamberRound = (state: WeaponState, weapon: AmmoSpec) => separateChamber(weapon) && isChambered(state) && state.magazine > 0 ? 1 : 0;
/** Rounds in the magazine itself, the chambered one aside. */
export const magazineRounds = (state: WeaponState, weapon: AmmoSpec) => state.magazineOut ? 0 : Math.max(0, state.magazine - chamberRound(state, weapon));
/** A full gun: a full magazine, plus one in the chamber on a closed bolt. */
export const fullLoad = (weapon: AmmoSpec) => weapon.capacity + (separateChamber(weapon) ? 1 : 0);
/** Whether a trigger pull would fire, cooldown and reload aside. */
export function roundReady(state: WeaponState, weapon: AmmoSpec) {
  if (state.magazine <= 0 || !isChambered(state)) return false;
  return separateChamber(weapon) || !state.magazineOut;
}
export const createLoadout = (weapons: readonly (AmmoSpec & { reserve: number })[] = FPS_WEAPONS): WeaponState[] =>
  weapons.map(w => ({ magazine: fullLoad(w), ...(w.handling?.pairedMagazine ? { pairedRounds: w.capacity } : {}), reserve: w.reserve, cooldown: 0, reloadRemaining: 0, chambered: true }));
/** Shares of a tactical reload: the magazine comes out, then the fresh one seats. */
export const RELOAD_POINTS = { out: .38, take: .47, seat: .74 } as const;
/**
 * An empty reload changes the magazine on the same clock, then works the
 * charging handle as a step of its own: reach, rack it back, hold, release.
 * It lasts `length` tactical reloads and chambers the round at `chamber` of one.
 */
export const EMPTY_RELOAD = { length: 1.5, chamber: 1.18 } as const;
/** How long a reload of this kind runs, in tactical reloads. */
export const reloadLength = (empty: boolean) => empty ? EMPTY_RELOAD.length : 1;
export function reloadDuration(weapon: AmmoSpec, empty: boolean, state?: WeaponState) {
  if (weapon.handling?.pairedMagazine && state?.reloadSeconds) return state.reloadSeconds;
  return empty && weapon.handling?.emptyReload ? weapon.handling.emptyReload : weapon.reload * reloadLength(empty);
}
/** Match the belt's authored hand and sound cues to its edition's saved stages. */
export function reloadAnimationProgress(weapon: AmmoSpec, progress: number, empty: boolean) {
  if (!weapon.handling?.earlyBelt) return progress;
  const length = reloadLength(empty), time = progress * length;
  const stages = [[0, 0], [.20, RELOAD_POINTS.out], [.31, RELOAD_POINTS.take], [RELOAD_POINTS.seat, RELOAD_POINTS.seat]];
  for (let i = 1; i < stages.length; i++) {
    const [start, from] = stages[i - 1], [end, to] = stages[i];
    if (time <= end) return (from + (to - from) * (time - start) / (end - start)) / length;
  }
  return progress;
}
/** A point given in tactical reloads, as a share of a reload of this kind. */
export const reloadShare = (point: number, empty: boolean) => point / reloadLength(empty);
/**
 * Where in a reload the gun is ready again: once the fresh magazine seats, or,
 * from empty, once the round is chambered. Stopping before it costs the progress
 * the next reload resumes from; after it, only the settle is skipped.
 * The shares match the viewmodel's MAG OUT, MAG IN and CHAMBER stages.
 */
export const reloadCommit = (empty: boolean) => empty ? reloadShare(EMPTY_RELOAD.chamber, true) : RELOAD_POINTS.seat;
/** How far through its reload a weapon is, 0..1, or 0 when it is not reloading. */
export const reloadProgress = (state: WeaponState, index: number, weapons: readonly AmmoSpec[] = FPS_WEAPONS) =>
  state.reloadRemaining > 0 ? Math.max(0, Math.min(1, 1 - state.reloadRemaining / reloadDuration(weapons[index], state.reloadEmpty === true, state))) : 0;
/**
 * Anything to do: a magazine to top up from the reserve, an empty well to fill,
 * or a seated magazine whose round still has to be chambered.
 */
export function canReload(state: WeaponState, weapon: AmmoSpec) {
  if (weapon.handling?.pairedMagazine && (state.pairedRounds ?? 0) > 0 &&
      (state.magazineOut || magazineRounds(state, weapon) < weapon.capacity)) return true;
  if (state.magazineOut) return !!state.pendingMagazine || (state.magazineInventory ? spareMagazines(state) > 0 : state.reserve > 0);
  if (!isChambered(state) && state.magazine > 0) return true;
  const replacement = !!state.pendingMagazine || (state.magazineInventory ? spareMagazines(state) > 0 : state.reserve > 0);
  return replacement && magazineRounds(state, weapon) < magazineCapacity(state, weapon);
}
export function beginReload(state: WeaponState, index: number, weapons: readonly AmmoSpec[] = FPS_WEAPONS) {
  if (state.reloadRemaining > 0 || !canReload(state, weapons[index])) return false;
  const chamberOnly = !state.magazineOut && !isChambered(state) && state.magazine > 0;
  if (!state.pendingMagazine) state.reloadSlot = nextMagazineSlot(state);
  const wasEmpty = state.reloadEmpty === true;
  state.reloadEmpty = !roundReady({ ...state, magazineOut: false }, weapons[index]);
  // Nothing ready means nothing chambered (or no bolt cocked), whatever was last recorded.
  if (state.reloadEmpty) state.chambered = false;
  // Resume an interrupted reload where it stopped, always short of the point
  // where it would be ready, so a resumed reload still gets there. The saved
  // share is of the reload that stopped; a tactical reload that ran dry resumes
  // as an empty one at the same moment of the magazine change.
  const kept = Number.isFinite(state.reloadSaved) ? state.reloadSaved! * reloadLength(wasEmpty) / reloadLength(state.reloadEmpty) : 0;
  const saved = chamberOnly ? reloadShare(RELOAD_POINTS.seat + .01, true) : Math.max(0, Math.min(reloadCommit(state.reloadEmpty) - .01, kept));
  if (weapons[index].handling?.pairedMagazine && !saved)
    state.reloadSeconds = (!state.pairReverse && (state.pairedRounds ?? 0) > 0 ? .85 : 2.35) * reloadLength(state.reloadEmpty);
  state.reloadRemaining = reloadDuration(weapons[index], state.reloadEmpty, state) * (1 - saved);
  state.reloadSaved = 0;
  return true;
}
/**
 * Stops a reload, for a shot, a sprint, a weapon change or anything else that
 * needs the hands. Past its commit point the gun is ready and the reload is
 * simply `finished`; before it the reload is `suspended`, its progress kept for
 * the next one to resume, and the gun is left as that progress left it: with
 * its old magazine, an empty well, or a fresh magazine yet to be chambered.
 */
export function interruptReload(state: WeaponState, index: number, weapons: readonly AmmoSpec[] = FPS_WEAPONS): 'finished' | 'suspended' | null {
  if (state.reloadRemaining <= 0) return null;
  const progress = reloadProgress(state, index, weapons);
  state.reloadRemaining = 0;
  if (progress >= reloadCommit(state.reloadEmpty === true)) return 'finished';
  state.reloadSaved = progress;
  return 'suspended';
}
function removeMagazine(state: WeaponState, weapon: AmmoSpec) {
  if (state.magazineOut) return;
  const kept = chamberRound(state, weapon);
  if (weapon.handling?.pairedMagazine) state.pairOutgoing = state.magazine - kept;
  state.magazine = kept; state.magazineOut = true;
}
function drawPairedMagazine(state: WeaponState, capacity: number) {
  if (!state.magazineInventory) {
    const rounds = Math.min(capacity, state.reserve);
    state.reserve -= rounds;
    return rounds;
  }
  const slot = nextMagazineSlot(state);
  if (slot < 0) return 0;
  state.magazineInventory.slots[slot] = null;
  return capacity;
}

function seatMagazine(state: WeaponState, weapon: AmmoSpec) {
  removeMagazine(state, weapon);
  if (weapon.handling?.pairedMagazine) {
    const attached = state.pairedRounds ?? 0, outgoing = state.pairOutgoing ?? 0;
    const incoming = attached || drawPairedMagazine(state, weapon.capacity);
    if (!incoming) return;
    state.pairedRounds = outgoing || (state.pairReverse || !attached ? drawPairedMagazine(state, weapon.capacity) : 0);
    state.pairReverse = !!attached && !state.pairReverse;
    delete state.pairOutgoing;
    state.loadedCapacity = weapon.capacity;
    state.magazine += incoming;
  } else if (state.magazineInventory) {
    takeRigMagazine(state);
    if (!state.pendingMagazine) return;
    // Magazines of a group are interchangeable: the gun decides what one holds.
    state.loadedCapacity = weapon.capacity;
    state.magazine += weapon.capacity;
    state.magazineInventory.heldSlots = state.magazineInventory.heldSlots?.filter(slot => slot !== state.reloadSlot);
    delete state.pendingMagazine;
  } else {
    const capacity = state.reloadCapacity ?? weapon.capacity;
    const fresh = Math.max(0, Math.min(capacity, state.reserve));
    state.loadedCapacity = capacity;
    state.magazine += fresh; state.reserve -= fresh;
  }
  state.magazineOut = false;
  // An open bolt that is still cocked fires straight from the fresh belt or drum.
}
const rate = (value: number | undefined) => value !== undefined && Number.isFinite(value) && value > 0 ? value : 1;
/** `rates` speed the hands through a reload and the gun between shots (food effects); 1 is normal. */
export function advanceWeapon(state: WeaponState, index: number, dt: number, weapons: readonly AmmoSpec[] = FPS_WEAPONS, rates: { reload?: number; cycle?: number } = {}) {
  dt = Math.max(0, dt);
  state.cooldown = Math.max(0, state.cooldown - dt * rate(rates.cycle));
  if (state.reloadRemaining <= 0) return;
  const weapon = weapons[index], empty = state.reloadEmpty === true, before = reloadProgress(state, index, weapons);
  state.reloadRemaining = Math.max(0, state.reloadRemaining - dt * rate(rates.reload));
  const after = state.reloadRemaining === 0 ? 1 : reloadProgress(state, index, weapons);
  const crossed = (point: number) => before < point && after >= point;
  if (crossed(reloadShare(weapon.handling?.earlyBelt ? .20 : RELOAD_POINTS.out, empty))) removeMagazine(state, weapon);
  if (!weapon.handling?.pairedMagazine && crossed(reloadShare(weapon.handling?.earlyBelt ? .31 : RELOAD_POINTS.take, empty))) takeRigMagazine(state);
  if (crossed(reloadShare(RELOAD_POINTS.seat, empty))) seatMagazine(state, weapon);
  if (empty && crossed(reloadCommit(true))) {
    // The charging handle: a round from the fresh magazine into the chamber, or the bolt cocked.
    // A reload resumed past the seat point still needs a magazine to chamber from.
    if (state.magazineOut || magazineRounds(state, weapon) === 0) seatMagazine(state, weapon);
    state.chambered = state.magazine > 0;
  }
}
export function fireWeapon(state: WeaponState, index: number, weapons: readonly AmmoSpec[] = FPS_WEAPONS) {
  const weapon = weapons[index];
  if (state.reloadRemaining > 0 || state.cooldown > 0 || !roundReady(state, weapon)) return false;
  state.magazine--; state.cooldown = weapon.interval;
  // The next round feeds from the magazine; with none, or none seated, the
  // chamber is empty. An open bolt runs home on its last round and must be cocked.
  state.chambered = separateChamber(weapon) ? !state.magazineOut && state.magazine > 0 : state.magazine > 0;
  return true;
}
export function movementInput(forward: number, side: number, yaw: number, speed: number, dt: number) {
  const normal = Math.max(1, Math.hypot(forward, side));
  return { x: (-Math.sin(yaw) * forward + Math.cos(yaw) * side) / normal * speed * dt, z: (-Math.cos(yaw) * forward - Math.sin(yaw) * side) / normal * speed * dt };
}
export const FPS_SPAWN = { x: -44, z: 68, yaw: 0, pitch: -0.03 };
export const FPS_TARGETS = [
  { x: -44, z: 56 }, { x: -50, z: 57 }, { x: -38, z: 57 }, { x: -56, z: 62 },
  { x: -32, z: 62 }, { x: -60, z: 55 }, { x: -26, z: 55 }, { x: -14, z: 64 },
];

/**
 * Damage a single round lands, given the range it travelled and the zone it
 * struck. Both the engine and the shop's preview read this, so a purchased
 * falloff or precision trait cannot mean one thing in the range and another on
 * the dossier. Rounded, so shots-to-kill breakpoints stay predictable.
 */
/** The share of a round's damage an arm or a leg takes: the same for every gun. */
export const LIMB_DAMAGE = .75;
/** Damage of one round at `distance` on a `zone`: 'head' (a precision weapon's multiplier), 'limb' (LIMB_DAMAGE), or anywhere else on the body. */
export function hitDamage(weapon: Pick<WeaponSpec, 'damage' | 'traits'>, distance: number, zone?: string) {
  const falloff = findTrait(weapon.traits, 'falloff'), precision = findTrait(weapon.traits, 'precision');
  const ranged = weapon.damage * (falloff ? falloffScale(distance, falloff.near, falloff.far, falloff.minScale) : 1);
  return Math.max(1, Math.round(ranged * (zone === 'head' && precision ? precision.multiplier : zone === 'limb' ? LIMB_DAMAGE : 1)));
}

/**
 * Damage multiplier for a target caught `distance` from a burst's centre: full
 * at the centre, `minScale` at the edge, nothing beyond it.
 */
export function splashScale(distance: number, radius: number, minScale: number) {
  const reach = Math.max(0, radius), range = Math.max(0, distance);
  if (range > reach || reach === 0) return 0;
  return 1 + (Math.max(0, Math.min(1, minScale)) - 1) * (range / reach);
}
