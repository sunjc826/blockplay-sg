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

/**
 * How a bot goes back and forth, by what it is. An ordinary bot changes side about once a second. A star changes
 * quicker the better it is: the lower two a little quicker and for a shorter spell, the upper three as fast as a
 * good player taps left and right, which the weight of a body (the player's own, fps-movement) then makes into a
 * short shuffle. A dud never does it.
 */
export interface BotJiggle {
  /** A footwork roll under this, and over the share that is a stop, is a back-and-forth where one is possible. */
  upTo: number;
  /** Seconds between changes of side, and seconds the whole spell lasts. */
  turn: readonly [number, number]; lasts: readonly [number, number];
  /** Metres to the enemy inside which it does it. */
  within: number;
  /** Keeps it up on an objective, a mission or an order, where everybody else's feet are spoken for. */
  committed: boolean;
  /** Chance that a change of side is a beat stood still instead, half of them down on one knee. */
  breaks: number;
  /** Changes side when a round passes close. */
  flinch: boolean;
}
const PLAIN_JIGGLE: BotJiggle = { upTo: BOT_MOVES.jiggles, turn: BOT_MOVES.turn, lasts: BOT_MOVES.jiggle, within: BOT_MOVES.close, committed: false, breaks: 0, flinch: false };
/** By talent level (bot-talent): a dud, then the five stars. */
export const BOT_JIGGLES: readonly BotJiggle[] = [
  { ...PLAIN_JIGGLE, upTo: 0, within: 0 },
  { ...PLAIN_JIGGLE, upTo: .66, turn: [.5, .8], lasts: [.9, 1.5], within: 13 },
  { ...PLAIN_JIGGLE, upTo: .7, turn: [.35, .55], lasts: [1, 1.6], within: 14, committed: true },
  { ...PLAIN_JIGGLE, upTo: .78, turn: [.22, .4], within: 16, committed: true },
  { ...PLAIN_JIGGLE, upTo: .84, turn: [.18, .32], within: 18, committed: true, breaks: .18 },
  { ...PLAIN_JIGGLE, upTo: .9, turn: [.15, .28], within: 20, committed: true, breaks: .18, flinch: true },
];
/** How the bot of this talent level goes back and forth; with no level, as everybody does. */
export const botJiggle = (level?: number): BotJiggle => level === undefined ? PLAIN_JIGGLE : BOT_JIGGLES[Math.max(0, Math.min(BOT_JIGGLES.length - 1, Math.round(level)))] ?? PLAIN_JIGGLE;

export interface BotFooting {
  move: BotFightMove;
  /** Seconds until the next choice. */
  changeIn: number;
  /** Which way it is sidestepping: -1, 1, or 0 for neither. */
  side: number;
  /** Seconds until a back-and-forth turns, and seconds it has been getting nowhere. */
  turnIn: number; balked: number;
  /** In a back-and-forth: a beat stood still (1) or on one knee (2) in place of a change of side, and seconds since the last change. */
  pause?: 0 | 1 | 2; since?: number;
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
  /** How it goes back and forth (botJiggle); as everybody does when not given. */
  jiggle?: BotJiggle;
  /** Its feet are spoken for (an objective, a mission, an order): a back-and-forth or nothing. */
  committed?: boolean;
}

const between = ([low, high]: readonly [number, number], random: () => number) => low + random() * (high - low);
export const createBotFooting = (): BotFooting => ({ move: 'stop', changeIn: 0, side: 0, turnIn: 0, balked: 0 });

/** Picks the next move and how long it lasts. */
export function chooseBotFightMove(footing: BotFooting, context: Readonly<BotFootingContext>, random: () => number): BotFightMove {
  const roll = random(), prefer = random() < .5 ? -1 : 1;
  const room = (side: number) => (side < 0 ? context.left : context.right) >= BOT_MOVES.room;
  const side = room(prefer) ? prefer : room(-prefer) ? -prefer : 0, both = room(1) && room(-1);
  footing.balked = 0; footing.pause = 0; footing.since = 0;
  const style = context.jiggle ?? PLAIN_JIGGLE;
  const set = (move: BotFightMove, span: readonly [number, number], way: number) => { footing.move = move; footing.changeIn = between(span, random); footing.side = way; return move; };
  const jiggles = () => { footing.turnIn = between(style.turn, random); return set('jiggle', style.lasts, prefer); };
  // On an objective the only footwork is a back-and-forth on the way; a stop here is no move at all.
  if (context.committed) return !context.marksman && roll >= BOT_MOVES.stops && roll < style.upTo && context.distance < style.within && both && context.agility >= .3 ? jiggles() : set('stop', BOT_MOVES.stop, 0);
  if (context.marksman || context.distance > BOT_MOVES.far && roll < BOT_MOVES.kneels) {
    const down = context.marksman ? context.distance > BOT_MOVES.proneBeyond.marksman : context.distance > BOT_MOVES.proneBeyond.other && roll < BOT_MOVES.kneels / 2;
    // Already down stays down while the range holds: no bobbing up to kneel and back.
    return down || footing.move === 'prone' && context.distance > BOT_MOVES.far ? set('prone', BOT_MOVES.prone, 0) : set('crouch', BOT_MOVES.crouch, 0);
  }
  if (roll < BOT_MOVES.stops || !side) return set('stop', BOT_MOVES.stop, 0);
  if (context.distance < style.within && roll < style.upTo && both && context.agility >= .3) return jiggles();
  return set('strafe', BOT_MOVES.strafe, side);
}

/** One tick: the clocks run and a back-and-forth turns. Returns whether a new move is due. */
export function advanceBotFooting(footing: BotFooting, dt: number, random: () => number, style: BotJiggle = PLAIN_JIGGLE): boolean {
  const step = Math.max(0, dt);
  footing.changeIn -= step; footing.since = (footing.since ?? 0) + step;
  if (footing.move === 'jiggle' && (footing.turnIn -= step) <= 0) {
    // Now and then the change of side is a beat stood still, which throws off anyone leading the rhythm.
    if (!footing.pause && style.breaks > 0 && random() < style.breaks) footing.pause = random() < .5 ? 2 : 1;
    else { footing.side = -footing.side || 1; footing.pause = 0; footing.since = 0; }
    footing.turnIn = between(style.turn, random);
  }
  return footing.changeIn <= 0;
}
/** A round has passed close: the best change side on it, though not twice inside one quick change. */
export function flinchBotFooting(footing: BotFooting, random: () => number, style: BotJiggle = PLAIN_JIGGLE): boolean {
  if (footing.move !== 'jiggle' || !style.flinch || (footing.since ?? 0) < style.turn[0]) return false;
  footing.side = -footing.side || 1; footing.pause = 0; footing.since = 0; footing.turnIn = between(style.turn, random);
  return true;
}
/** Which way a bot in a back-and-forth is going this tick: -1, 1, or 0 for a beat stood still. */
export const botJiggleSide = (footing: Readonly<BotFooting>) => footing.pause ? 0 : footing.side;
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
  /** Runs to where it has to be, all the same (bot-hold). */
  running?: boolean;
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
  if (context.committed) return context.running ? sprint : { pace: 1, sprinting: false };
  if (context.fleeing) return sprint;
  if (context.tactic === 'fallback') return context.shelter !== undefined && context.shelter > BOT_PACE.shelterBeyond ? sprint : steady;
  if (context.engaged) return context.tactic === 'push' && context.rusher && context.distance > context.comfort + BOT_PACE.rushBeyond ? sprint : steady;
  if (context.tactic === 'flank' || context.tactic === 'push' && context.distance > BOT_PACE.sprintBeyond) return sprint;
  if (context.tactic === 'hunt' && context.distance > BOT_PACE.walkBeyond || context.tactic === 'patrol' && !context.posted) return { pace: BOT_PACE.walk, sprinting: false };
  return steady;
}
