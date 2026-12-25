/**
 * Bots that go to a place and hold it: which control station to make for, how fast, and staying on it once there.
 * Going to a station used to mean walking all the way at the pace of somebody aiming, setting off when it had already
 * moved, and being dodged off it again by the first round that came near. The match host asks these (arena-rules).
 */
import type { ControlSite } from './hardpoint';

export const BOT_HOLD = {
  /** Runs while it is further off than this and has nobody in view; from here in, the gun is up. */
  runBeyond: 10,
  /** Metres a second, as the crow flies, that a trip works out at once corners and routes are counted. */
  covers: 2.4,
  /** Seconds on the station that make a trip there worth finishing. */
  worthwhile: 6,
  /** The most seconds ahead that anybody sets off for the next one. */
  ahead: 25,
  /** Kept clear of the edge, so that a sidestep still counts. */
  edge: .45,
} as const;

/** Whether a bot making for a station runs. */
export const runsToStation = (context: { distance: number; engaged: boolean }) => !context.engaged && context.distance > BOT_HOLD.runBeyond;

/**
 * Whether a bot should be on its way to the next station and not this one. Those too far off to be any use here go
 * early. One of those holding this one leaves in time to be there as it opens, and in the last seconds, when everybody is
 * shown the next one, half of them go. Never the last one on it: `rank` is this bot's place among them, nearest the middle first.
 */
export function leavesForNext(context: { remaining: number; preview: number; toSite: number; toNext: number; on: boolean; holding: number; rank: number }): boolean {
  const { remaining, preview, toSite, toNext, on, holding, rank } = context;
  if (on) return holding > 1 && (remaining <= preview && rank >= Math.ceil(holding / 2) || rank === holding - 1 && remaining <= Math.min(BOT_HOLD.ahead, toNext / BOT_HOLD.covers));
  if (remaining > BOT_HOLD.ahead) return false;
  return toSite / BOT_HOLD.covers + BOT_HOLD.worthwhile > remaining && toNext / BOT_HOLD.covers + BOT_HOLD.worthwhile > remaining || remaining <= preview && toSite / BOT_HOLD.covers + 2 > remaining;
}

/** A step cut short at the edge of the station, sliding along it, for somebody who is on it and means to stay. */
export function holdStep(from: { x: number; z: number }, step: { dx: number; dz: number }, site: Pick<ControlSite, 'x' | 'z' | 'radius'>): { dx: number; dz: number } {
  const limit = site.radius - BOT_HOLD.edge, x = from.x + step.dx - site.x, z = from.z + step.dz - site.z, out = Math.hypot(x, z);
  if (out <= limit || out < 1e-6) return step;
  // Nearer the edge than that already: it comes in no faster than it was going, and goes no further out.
  const stride = Math.hypot(step.dx, step.dz), allowed = Math.max(limit, Math.hypot(from.x - site.x, from.z - site.z) - stride);
  return { dx: site.x + x / out * allowed - from.x, dz: site.z + z / out * allowed - from.z };
}
