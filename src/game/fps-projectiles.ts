import { ballisticPoint, isInstant, type BallisticPoint, type BallisticSpec } from './fps-ballistics';

/**
 * A round the engine still has to resolve. Instant weapons never produce one:
 * they keep resolving inside the frame they were fired, as hitscan always has.
 * Stepping is pure so it can be tested without a renderer; the caller raycasts
 * the segment each step hands back and reports what it struck.
 */
export interface InFlightRound {
  id: number; weapon: number; ballistics: BallisticSpec;
  origin: BallisticPoint; direction: BallisticPoint;
  position: BallisticPoint; time: number; travelled: number;
  /** People and pieces of thin cover this round may still pass through before it stops (round-through.ts). */
  pierced: number;
  /** Everybody it has already been through, and how far along its flight it comes out of the last cover. */
  met?: Set<string | number>; clear?: number;
  /** Damage multiplier left after the surfaces it has already pierced. */
  scale: number;
  /** Times it has skipped off water; see `skipRound`. */
  skips: number;
  /** Drawn and struck for show only: the arena host flies the real round and decides what it did. */
  cosmetic?: boolean;
  /** A foreign published round can produce a pass-by sound, once along its path. */
  audiblePass?: boolean;
  /** How far it can fly, when not the engine's default. */
  range?: number;
  /** A figure (arena actor id) or vehicle the round leaves rather than strikes: whoever fired it. */
  skipActor?: string; skipVehicle?: import('./vehicle-rules').VehicleKind;
  /** A vehicle gun's round off the arena, which damages as the vehicle's gun does. */
  vehicleDamage?: number;
  /** The effect style its strike is drawn in, when not the style of `weapon` in this player's hands. */
  style?: string;
}
/** Keeps the per-frame raycast budget bounded on a software renderer. */
export const MAX_ROUNDS_IN_FLIGHT = 48;

export function createRound(id: number, weapon: number, origin: BallisticPoint, direction: BallisticPoint, ballistics: BallisticSpec, pierced = 0, cosmetic = false): InFlightRound {
  return { id, weapon, ballistics, origin, direction, position: origin, time: 0, travelled: 0, pierced: Math.max(0, pierced), scale: 1, skips: 0, ...(cosmetic ? { cosmetic } : {}) };
}
export interface RoundStep { from: BallisticPoint; to: BallisticPoint; distance: number; expired: boolean }
/**
 * Advances a round by `dt` and returns the segment to test. `expired` marks the
 * last segment of a round that has reached `maxDistance`, so the caller can drop
 * it after testing rather than before, and never lose its final impact.
 */
export function advanceRound(round: InFlightRound, dt: number, maxDistance: number): RoundStep {
  const step = Math.max(0, dt), from = round.position;
  const to = ballisticPoint(round.origin, round.direction, round.ballistics, round.time + step);
  const length = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
  const distance = Math.min(length, Math.max(0, maxDistance - round.travelled));
  const fraction = length > 0 ? distance / length : 0;
  // Match the authority's clipped final collision segment, even on a slow frame.
  if (fraction < 1) {
    to.x = from.x + (to.x - from.x) * fraction;
    to.y = from.y + (to.y - from.y) * fraction;
    to.z = from.z + (to.z - from.z) * fraction;
  }
  round.time += step * fraction; round.position = to; round.travelled += distance;
  return { from, to, distance, expired: round.travelled >= maxDistance };
}
/** A round in flight as the arena host publishes it (arena-rules' ArenaRoundView). */
export interface PublishedRound {
  id: number; origin: BallisticPoint; direction: BallisticPoint; velocity: number; drop: number; limit: number; time: number;
  shooter?: string; vehicle?: import('./vehicle-rules').VehicleKind;
  /** The gun that fired it, as its strike's look is built: bore in mm and the damage the look is sized by. */
  calibre: number; power: number;
  /** An armour-piercing round: how many people and pieces of thin cover it could go through when fired. */
  passes?: number;
}
/**
 * The host's rounds this screen should start drawing: everyone else's, and
 * every vehicle's and raider's, ours included (our own rifle's copy already
 * flies). Each is caught up to where the host has it, then flies here on its
 * own as a show-only round that leaves its shooter's figure or vehicle. `seen`
 * is kept in place: ids are adopted once and forgotten when the host drops them.
 */
export function adoptPublishedRounds(views: readonly PublishedRound[], seen: Set<number>, options: { self: string; viewer: BallisticPoint; range: number; room: number; nextId: () => number; styleFor?: (view: PublishedRound) => string }): InFlightRound[] {
  const live = new Set<number>(), adopted: InFlightRound[] = [];
  for (const view of views) {
    live.add(view.id);
    if (seen.has(view.id)) continue;
    seen.add(view.id);
    if (view.shooter === options.self && !view.vehicle) continue;
    if (adopted.length >= options.room || Math.hypot(view.origin.x - options.viewer.x, view.origin.y - options.viewer.y, view.origin.z - options.viewer.z) > options.range) continue;
    const round = createRound(options.nextId(), 0, { ...view.origin }, { ...view.direction }, { velocity: view.velocity, drop: view.drop }, view.passes ?? 0, true);
    round.audiblePass = view.shooter !== options.self;
    round.range = view.limit;
    if (view.shooter) round.skipActor = view.shooter;
    if (view.vehicle) round.skipVehicle = view.vehicle;
    const style = options.styleFor?.(view); if (style) round.style = style;
    if (view.time > 0) advanceRound(round, view.time, view.limit);
    adopted.push(round);
  }
  for (const id of seen) if (!live.has(id)) seen.delete(id);
  return adopted;
}
/** A round skips at most this often before the water takes it. */
export const MAX_SKIPS = 2;
/** What a skip leaves of a round's speed: the water it shoved aside cost it. */
export const SKIP_SPEED = 0.7;
/**
 * Restarts a round's arc from the point it skipped off water, flying the new
 * direction at reduced speed. Its path is integrated from a fresh origin, so the
 * drop it had built up is spent and the new arc starts level with the bounce.
 * Returns false once it has used up its skips, when the caller should stop it.
 */
export function skipRound(round: InFlightRound, at: BallisticPoint, direction: BallisticPoint, energy: number) {
  if (round.skips >= MAX_SKIPS) return false;
  round.skips++;
  round.origin = { x: at.x, y: at.y, z: at.z }; round.position = round.origin;
  round.direction = { x: direction.x, y: direction.y, z: direction.z };
  round.ballistics = { ...round.ballistics, velocity: round.ballistics.velocity * SKIP_SPEED };
  round.time = 0; round.scale *= energy;
  // A skipped round is deformed and tumbling: it pierces nothing further.
  round.pierced = 0;
  return true;
}
/** Instant specs are resolved by the caller's existing single raycast. */
export const needsFlight = (ballistics: BallisticSpec) => !isInstant(ballistics);
