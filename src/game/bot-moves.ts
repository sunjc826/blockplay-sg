import { INFANTRY_SPEED } from './fps-movement';
import { SPRINT_OUT } from './fps-sprint';

/**
 * How a bot moves its feet inside a firefight, a second or so at a time: a
 * sidestep one way, a stop to shoot, a quick back-and-forth, or down on one
 * knee. The role still decides how far it sidesteps; this decides when and
 * which way, and only into room it has. Pure and seeded. See
 * docs/BOT-AI-PLAN.md, step 5.
 */
export type BotFightMove = 'strafe' | 'stop' | 'jiggle' | 'crouch' | 'prone';

export const BOT_MOVES = {
  /** Seconds each move lasts, drawn between two bounds, and between turns of a back-and-forth. */
  strafe: [.45, 1.3], stop: [.35, .8], jiggle: [1.4, 2.6], crouch: [1, 2.2], prone: [3, 6], turn: [.7, 1.2],
  /** Metres looked along a side before stepping that way, and how much of it must be free. */
  probe: 1.3, room: 1.2,
  /** Under this range a bot may go back and forth; over the other it may kneel. */
  close: 12, far: 24,
  /**
   * Beyond these ranges a kneel may be lying down instead: always for a marksman, half the time for anyone else.
   * Getting down or up takes the gun off the target for `settle` seconds, and a bot on its belly crawls.
   */
  proneBeyond: { marksman: 35, other: 45 }, settle: .5,
  /** Share of decisions that are a stop, and the further shares a back-and-forth or a kneel takes when it applies. */
  stops: .22, jiggles: .62, kneels: .4,
  /** Seconds of getting nowhere on a sidestep before another move is chosen. */
  balk: .3,
} as const;

export interface BotFooting {
  move: BotFightMove;
  /** Seconds until the next choice. */
  changeIn: number;
  /** Which way it is sidestepping: -1, 1, or 0 for neither. */
  side: number;
  /** Seconds until a back-and-forth turns, and seconds it has been getting nowhere. */
  turnIn: number; balked: number;
}
export interface BotFootingContext {
  /** Metres to the enemy in view. */
  distance: number;
  /** Free metres to its left and right, each up to BOT_MOVES.probe. */
  left: number; right: number;
  /** A marksman steadies itself; it does not dance. */
  marksman?: boolean;
  /** How far the role sidesteps at all, 0 to 1: a role that barely does never goes back and forth. */
  agility: number;
}

const between = ([low, high]: readonly [number, number], random: () => number) => low + random() * (high - low);
export const createBotFooting = (): BotFooting => ({ move: 'stop', changeIn: 0, side: 0, turnIn: 0, balked: 0 });

/** Picks the next move and how long it lasts. */
export function chooseBotFightMove(footing: BotFooting, context: Readonly<BotFootingContext>, random: () => number): BotFightMove {
  const roll = random(), prefer = random() < .5 ? -1 : 1;
  const room = (side: number) => (side < 0 ? context.left : context.right) >= BOT_MOVES.room;
  const side = room(prefer) ? prefer : room(-prefer) ? -prefer : 0, both = room(1) && room(-1);
  footing.balked = 0;
  const set = (move: BotFightMove, span: readonly [number, number], way: number) => { footing.move = move; footing.changeIn = between(span, random); footing.side = way; return move; };
  if (context.marksman || context.distance > BOT_MOVES.far && roll < BOT_MOVES.kneels) {
    const down = context.marksman ? context.distance > BOT_MOVES.proneBeyond.marksman : context.distance > BOT_MOVES.proneBeyond.other && roll < BOT_MOVES.kneels / 2;
    // Already down stays down while the range holds: no bobbing up to kneel and back.
    return down || footing.move === 'prone' && context.distance > BOT_MOVES.far ? set('prone', BOT_MOVES.prone, 0) : set('crouch', BOT_MOVES.crouch, 0);
  }
  if (roll < BOT_MOVES.stops || !side) return set('stop', BOT_MOVES.stop, 0);
  if (context.distance < BOT_MOVES.close && roll < BOT_MOVES.jiggles && both && context.agility >= .3) { footing.turnIn = between(BOT_MOVES.turn, random); return set('jiggle', BOT_MOVES.jiggle, prefer); }
  return set('strafe', BOT_MOVES.strafe, side);
}

/** One tick: the clocks run and a back-and-forth turns. Returns whether a new move is due. */
export function advanceBotFooting(footing: BotFooting, dt: number, random: () => number): boolean {
  const step = Math.max(0, dt);
  footing.changeIn -= step;
  if (footing.move === 'jiggle' && (footing.turnIn -= step) <= 0) { footing.side = -footing.side || 1; footing.turnIn = between(BOT_MOVES.turn, random); }
  return footing.changeIn <= 0;
}
/** A sidestep that got under a fifth of its stride: enough of that and another move is due. */
export function balkBotFooting(footing: BotFooting, intended: number, actual: number, dt: number): boolean {
  const sideways = footing.move === 'strafe' || footing.move === 'jiggle';
  footing.balked = sideways && intended > .02 && actual < intended * .2 ? footing.balked + Math.max(0, dt) : 0;
  if (footing.balked < BOT_MOVES.balk) return false;
  footing.changeIn = 0; footing.balked = 0;
  return true;
}

/**
 * A bot's three paces, as shares of its role's speed. That speed is the pace it fights at, which for a player is
 * moving with the sights up; the walk and the sprint stand to it as the player's own do, so a heavy gunner is
 * slower than a rifleman at all three. As for a player, a sprint lowers the gun: no shot while sprinting, nor for
 * the moment after that it takes to come back up.
 */
export const BOT_PACE = {
  walk: INFANTRY_SPEED.walk / INFANTRY_SPEED.aim,
  sprint: INFANTRY_SPEED.sprint / INFANTRY_SPEED.aim,
  /** On its belly, as a player's crawl stands to moving with the sights up. */
  crawl: INFANTRY_SPEED.prone / INFANTRY_SPEED.aim,
  /** Seconds after a sprint before the gun is up. */
  raise: SPRINT_OUT,
  /** Metres to go below which a bot closing on a lost enemy does not sprint, and one following a trail does not walk on. */
  sprintBeyond: 6, walkBeyond: 12,
  /** Metres to its shelter beyond which a bot falling back sprints for it. */
  shelterBeyond: 3.5,
  /** A rusher sprints at an enemy in view that is this much further off than it likes to fight. */
  rushBeyond: 8,
} as const;

export interface BotPaceContext {
  tactic: 'patrol' | 'fight' | 'push' | 'fallback' | 'hunt' | 'flank' | 'search';
  /** An enemy is in view. */
  engaged: boolean;
  /** On an objective, a mission or an order: its feet are not its own, and it keeps its fighting pace. */
  committed: boolean;
  /** Dashing from fresh fire or out of a marked barrage. */
  fleeing: boolean;
  /** With ground of its own to keep (a home sector, a patrol): it walks its beat at the pace it always did. */
  posted: boolean;
  /** Metres to what it is making for, and to its shelter if it has one. */
  distance: number; shelter?: number;
  /** A rusher, and the nearest it likes to fight. */
  rusher?: boolean; comfort: number;
  /** The pace its tactic asks for when nothing here overrides it (a careful hunt, a search). */
  tacticPace: number;
}
/** How fast a bot moves this tick, as a share of its role's speed, and whether that is a sprint. */
export function botPace(context: Readonly<BotPaceContext>): { pace: number; sprinting: boolean } {
  const sprint = { pace: BOT_PACE.sprint, sprinting: true }, steady = { pace: context.tacticPace, sprinting: false };
  if (context.committed) return { pace: 1, sprinting: false };
  if (context.fleeing) return sprint;
  if (context.tactic === 'fallback') return context.shelter !== undefined && context.shelter > BOT_PACE.shelterBeyond ? sprint : steady;
  if (context.engaged) return context.tactic === 'push' && context.rusher && context.distance > context.comfort + BOT_PACE.rushBeyond ? sprint : steady;
  if (context.tactic === 'flank' || context.tactic === 'push' && context.distance > BOT_PACE.sprintBeyond) return sprint;
  if (context.tactic === 'hunt' && context.distance > BOT_PACE.walkBeyond || context.tactic === 'patrol' && !context.posted) return { pace: BOT_PACE.walk, sprinting: false };
  return steady;
}
