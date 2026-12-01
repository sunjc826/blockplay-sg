/**
 * Overkill: the damage left over once a kill has taken the last of someone's
 * health. The further past nothing it goes, the harder the body takes it.
 *
 * The simulation measures it on every kill (arena-rules), the renderer plays
 * the tier (overkill-effects, arena-runtime), and the kill feed and the death
 * recap name it. It is for show only: no tier hurts or blocks anyone.
 */
export const OVERKILL_TIERS = ['down', 'thrown', 'apart', 'vaporised'] as const;
export type OverkillTier = typeof OVERKILL_TIERS[number];
/** The least overkill each tier past an ordinary fall takes. */
export const OVERKILL_FROM = { thrown: 25, apart: 100, vaporised: 300 } as const;
/** The share of a bullet's leftover damage that counts: it goes through a body where a blast lifts it. */
export const BULLET_OVERKILL = .5;
/** Kills that ask for "everything" (a crushed crew, a console command) stop here. */
export const OVERKILL_LIMIT = 999;

export function overkillTier(overkill: number | undefined): OverkillTier {
  if (!overkill || !(overkill >= OVERKILL_FROM.thrown)) return 'down';
  return overkill >= OVERKILL_FROM.vaporised ? 'vaporised' : overkill >= OVERKILL_FROM.apart ? 'apart' : 'thrown';
}
/** How the kill feed and the recap put it; an ordinary fall says nothing. */
export const OVERKILL_TAGS: Record<OverkillTier, string> = { down: '', thrown: 'sent flying', apart: 'blown apart', vaporised: 'vaporised' };
/** A whole number the simulation can publish: nothing below the first tier, nothing above the limit. */
export function publishedOverkill(excess: number): number | undefined {
  const whole = Math.min(OVERKILL_LIMIT, Math.round(excess));
  return Number.isFinite(whole) && whole >= OVERKILL_FROM.thrown ? whole : undefined;
}

/** A thrown body's launch: away from what hit it, harder the more was left over. */
export function overkillThrow(overkill: number, body: { x: number; z: number; yaw: number }, from?: { x: number; z: number }) {
  const share = Math.min(1, Math.max(0, (overkill - OVERKILL_FROM.thrown) / (OVERKILL_FROM.apart - OVERKILL_FROM.thrown)));
  let x = from ? body.x - from.x : Math.sin(body.yaw), z = from ? body.z - from.z : Math.cos(body.yaw);
  const length = Math.hypot(x, z);
  // Nothing to be thrown from, or standing on it: backwards, the way the body faces away from.
  if (length < .05) { x = Math.sin(body.yaw); z = Math.cos(body.yaw); } else { x /= length; z /= length; }
  const speed = 3 + share * 4;
  return { x: x * speed, y: 3.6 + share * 1.6, z: z * speed };
}
