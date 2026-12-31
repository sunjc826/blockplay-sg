import { threatOf } from './armor-inserts';

/** Arcade visual dimensions, not a penetration or wound simulation. */
export interface ImpactProfile {
  /** Radius of the chipped decal in world units. Caliber controls this axis. */
  holeRadius: number;
  /** Apparent cavity depth in world units, expressed through normal strength. */
  holeDepth: number;
  smokeSize: number;
  smokeOpacity: number;
  smokeLifetime: number;
  sparkCount: number;
  /** Multiplier on how many fragments a struck surface throws. Bore and power both raise it. */
  debrisCount: number;
  /** Multiplier on the size of each fragment: a .50 knocks out chunks, a pistol grit. */
  debrisSize: number;
  /** Secondary chip marks spalled around the main hole; only heavy rounds leave any. */
  spallMarks: number;
}
const bounded = (n: number, fallback: number, low: number, high: number) =>
  Math.max(low, Math.min(high, Number.isFinite(n) ? n : fallback));

/**
 * How much of a pistol round's bore counts towards the width of its hole. It is fat but short and slow, so it chips
 * no wider than a rifle's; by bore alone a 9 mm left a wider hole than a GPMG.
 */
const PISTOL_BORE = .6;
/** Exaggerated enough to read in play; damage controls power independently of bore. */
export function impactProfile(caliberMm = 5.56, damage = 36): ImpactProfile {
  const bore = bounded(caliberMm, 5.56, 2, 25) / 5.56;
  const power = bounded(damage, 36, 9, 256) / 36;
  return {
    // Superlinear chipping makes heavy-caliber strikes readable at combat range.
    holeRadius: .075 * Math.pow(threatOf(caliberMm) === 'pistol' ? bore * PISTOL_BORE : bore, 1.5),
    holeDepth: .007 * Math.pow(power, 1.6),
    smokeSize: Math.pow(power, 1.1) * Math.sqrt(bore),
    smokeOpacity: Math.min(.85, .48 * Math.pow(power, .7)),
    smokeLifetime: .6 * Math.pow(power, .8),
    sparkCount: Math.round(7 * Math.sqrt(power)),
    // Bore sets how wide the round strikes and power how hard, so a 9 mm pistol
    // throws about what a rifle does, a GPMG nearly twice that and a .50 several times.
    debrisCount: Math.min(5, Math.max(.4, Math.sqrt(bore) * Math.pow(power, .75))),
    debrisSize: Math.min(2.5, Math.max(.5, Math.pow(bore, .6) * Math.pow(power, .15))),
    spallMarks: Math.round(Math.min(4, Math.max(0, (Math.sqrt(bore) * Math.pow(power, .75) - 1.2) * 1.2))),
  };
}
export const DEFAULT_IMPACT_PROFILE = impactProfile();
/** Bound data-driven overrides before they reach fixed pools or shader attributes. */
export function sanitizeImpactProfile(profile: ImpactProfile): ImpactProfile {
  const base = DEFAULT_IMPACT_PROFILE;
  return {
    holeRadius: bounded(profile.holeRadius, base.holeRadius, .008, .75),
    holeDepth: bounded(profile.holeDepth, base.holeDepth, .001, .16),
    smokeSize: bounded(profile.smokeSize, base.smokeSize, .1, 12),
    smokeOpacity: bounded(profile.smokeOpacity, base.smokeOpacity, 0, .95),
    smokeLifetime: bounded(profile.smokeLifetime, base.smokeLifetime, .1, 3.2),
    sparkCount: Math.round(bounded(profile.sparkCount, base.sparkCount, 0, 16)),
    debrisCount: bounded(profile.debrisCount, base.debrisCount, 0, 5),
    debrisSize: bounded(profile.debrisSize, base.debrisSize, .25, 2.5),
    spallMarks: Math.round(bounded(profile.spallMarks, base.spallMarks, 0, 4)),
  };
}
