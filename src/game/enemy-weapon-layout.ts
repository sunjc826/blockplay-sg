/**
 * Shared authored coordinates for the enemy-issue platforms: the model, its
 * sight line, the eye position and the hands must agree. Local -Z is forward.
 *
 * Each platform has fixed configurations (a barrel length, a stock, a feed),
 * and a variant names one of them. The model carries every configuration's
 * parts and shows only the selected set; `muzzle` is where that set's flash
 * hider ends, so flare and tracers leave from the right place.
 */
import type { ScopeReticle } from './scope-reticles';
import type { SightWindow } from './weapon-sight-housings';

type Point = readonly [number, number, number];
/**
 * A sight you look through rather than over: `weapon-optics` seats its lens at
 * `lens` on the `height` line, `radius` wide, and puts the eye `aimDepth` from
 * the model origin. A `reflex` draws a collimated dot at any magnification the
 * spec asks for; a `scope` renders the magnified picture-in-picture, etched
 * with `reticle` (the G36's ZF pattern when none is named). A `window` cuts the
 * lens and glass to that outline instead of a disc of `radius`.
 */
export interface EnemyOptic { kind: 'reflex' | 'scope'; height: number; lens: number; radius: number; aimDepth: number; reticle?: ScopeReticle; window?: SightWindow }
interface EnemyWeaponLayout {
  axisY: number; sightHeight: number; aimDepth: number;
  defaultConfig: string;
  configs: Readonly<Record<string, { muzzle: number; optic?: EnemyOptic }>>;
  /** Pistol grip, support hand and the magazine the support hand reaches for. */
  hands: { right: Point; support: Point; magazine: Point };
}
/** The XM8's integrated sighting module: a 1x red dot in a window on the carry handle. */
const ISM: EnemyOptic = { kind: 'reflex', height: .291, lens: -.052, radius: .0170, aimDepth: -.21 };
/**
 * The sharpshooter trades the ISM for a 3.5x telescopic sight in rings on a
 * rail along the carry handle, its axis on the ISM's line so the hands and
 * the cheek weld stay where they were.
 */
const XM8_SCOPE: EnemyOptic = { kind: 'scope', height: .300, lens: .062, radius: .0165, aimDepth: -.232, reticle: 'mil-dot' };
/** The G36's 3x telescope, on the rail along its carry handle, with a 1x reflex on top. */
const DUAL_OPTIC: EnemyOptic = { kind: 'scope', height: .299, lens: .10, radius: .017, aimDepth: -.272 };
/** The G36C carries a tube red dot on the same rail instead. */
const RAIL_DOT: EnemyOptic = { kind: 'reflex', height: .297, lens: -.030, radius: .019, aimDepth: -.237 };
export const ENEMY_WEAPON_LAYOUT = {
  'xm8-inspired': {
    axisY: .20, sightHeight: ISM.height, aimDepth: ISM.aimDepth, defaultConfig: 'carbine',
    configs: { carbine: { muzzle: -.525, optic: ISM }, compact: { muzzle: -.436, optic: ISM }, sharpshooter: { muzzle: -.715, optic: XM8_SCOPE }, automatic: { muzzle: -.715, optic: ISM } },
    hands: { right: [.0235, .108, .042], support: [-.029, .158, -.275], magazine: [-.028, .06, -.118] },
  },
  'g36-inspired': {
    axisY: .20, sightHeight: DUAL_OPTIC.height, aimDepth: DUAL_OPTIC.aimDepth, defaultConfig: 'rifle',
    configs: { rifle: { muzzle: -.64, optic: DUAL_OPTIC }, k: { muzzle: -.499, optic: DUAL_OPTIC }, c: { muzzle: -.361, optic: RAIL_DOT }, mg: { muzzle: -.64, optic: DUAL_OPTIC } },
    hands: { right: [.0245, .104, .093], support: [-.027, .150, -.235], magazine: [-.030, .06, -.075] },
  },
  'mg4-inspired': {
    axisY: .215, sightHeight: .286, aimDepth: -.30, defaultConfig: 'standard',
    configs: { standard: { muzzle: -.665 }, short: { muzzle: -.575 }, heavy: { muzzle: -.665 } },
    hands: { right: [.0245, .093, .084], support: [-.034, .158, -.285], magazine: [-.082, .09, -.095] },
  },
} as const satisfies Record<string, EnemyWeaponLayout>;
export type EnemyWeaponId = keyof typeof ENEMY_WEAPON_LAYOUT;
export const isEnemyWeaponId = (id: string): id is EnemyWeaponId => id in ENEMY_WEAPON_LAYOUT;
/** The sight a configuration aims through, if it has one; the MG4 has irons. */
export const enemyOptic = (id: string, config: unknown): EnemyOptic | undefined => {
  if (!isEnemyWeaponId(id)) return undefined;
  const configs = ENEMY_WEAPON_LAYOUT[id].configs as Readonly<Record<string, { optic?: EnemyOptic }>>;
  return configs[typeof config === 'string' && configs[config] ? config : ENEMY_WEAPON_LAYOUT[id].defaultConfig].optic;
};
