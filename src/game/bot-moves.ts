/**
 * How a bot moves its feet inside a firefight, a second or so at a time: a
 * sidestep one way, a stop to shoot, a quick back-and-forth, or down on one
 * knee. The role still decides how far it sidesteps; this decides when and
 * which way, and only into room it has. Pure and seeded. See
 * docs/BOT-AI-PLAN.md, step 5.
 */
export type BotFightMove = 'strafe' | 'stop' | 'jiggle' | 'crouch';

export const BOT_MOVES = {
  /** Seconds each move lasts, drawn between two bounds, and between turns of a back-and-forth. */
  strafe: [.45, 1.3], stop: [.35, .8], jiggle: [.8, 1.6], crouch: [1, 2.2], turn: [.2, .5],
  /** Metres looked along a side before stepping that way, and how much of it must be free. */
  probe: 1.3, room: 1.2,
  /** Under this range a bot may go back and forth; over the other it may kneel. */
  close: 12, far: 24,
  /** Share of decisions that are a stop, and the further shares a back-and-forth or a kneel takes when it applies. */
  stops: .22, jiggles: .62, kneels: .4,
  /** How much faster than its fighting pace a bot runs with nobody in view, and the metres to go below which it does not. */
  run: 1.25, runBeyond: 6,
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
  if (context.marksman || context.distance > BOT_MOVES.far && roll < BOT_MOVES.kneels) return set('crouch', BOT_MOVES.crouch, 0);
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
