/**
 * What a bot's eyes and ears can take in. Eyes: sharp ahead, dim to the
 * sides, nothing behind, so a soldier can be come up on. Ears: footsteps
 * close by turn its head. And a shot from someone it cannot see takes a
 * moment to sink in before it turns. Pure and seeded. See
 * docs/BOT-AI-PLAN.md, step 6.
 */
export const BOT_SENSES = {
  /**
   * Radians off the way a bot faces: full attention inside `sharp`, falling to `dim` at `side` and to `edge` at
   * `behind`, and none beyond. About 20°, 57° and 92° each way.
   */
  sharp: .35, side: 1, behind: 1.6, dim: .35, edge: .06,
  /** Anyone within this many metres is noticed whichever way the bot faces, and the one it is fighting is not lost by a turn of the head. */
  close: 3, closeAttention: .6, trackingAttention: .7,
  /**
   * Nearer than `near` metres, anyone in front or to either side has a good share of its attention however far
   * off the way it faces: across a room, somebody at the edge of your eye is not missed. Still nothing from behind.
   */
  near: 8, nearAttention: .6,
  /**
   * The wait between making a target out and the first shot shrinks as the range closes: all of it beyond `from`
   * metres, down to `share` of it at `to` and nearer. At arm's length nobody takes a second to decide.
   */
  quick: { from: 14, to: 4, share: .45 },
  /** Metres a sprint or walk, and a slower step, carry to a bot's ears; a crouched or still enemy makes no sound. */
  steps: { fast: 11, slow: 5, fastSpeed: 4.6, slowSpeed: 2.4, floors: 3.5, look: 1, every: .5 },
  /** Seconds before a bot turns to a shot from someone it cannot see, drawn between the two, and how long before it can be surprised again. */
  startle: [.32, .5], startleAgain: 2,
  /** A walking bot looks to one side now and then: seconds between looks, seconds a look lasts, and radians it turns. */
  glance: { rest: [1.2, 3.5], hold: [.4, 1], turn: [.5, 1.3] },
  /**
   * A standing bot looks slowly from side to side: radians each way and how fast the look swings. With what its eyes
   * take in to either side, that covers all but a sliver straight behind every twelve seconds or so. Wider and it
   * spends too little of its time on what is in front of it.
   */
  watch: { turn: 1.4, rate: .5 },
} as const;

const between = ([low, high]: readonly [number, number], random: () => number) => low + random() * (high - low);

/** How much of a bot's attention falls `angle` radians off the way it faces, 0 to 1. */
export function botAttention(angle: number): number {
  const off = Math.abs(angle), { sharp, side, behind, dim, edge } = BOT_SENSES;
  if (!(off >= 0)) return 0;
  if (off <= sharp) return 1;
  if (off <= side) return 1 + (dim - 1) * (off - sharp) / (side - sharp);
  if (off <= behind) return dim + (edge - dim) * (off - side) / (behind - side);
  return 0;
}
/** Attention on someone `distance` metres off at `angle`, allowing for arm's reach and for the one already being fought. */
export function botAttentionOn(angle: number, distance: number, tracking: boolean): number {
  return Math.max(botAttention(angle), distance < BOT_SENSES.close ? BOT_SENSES.closeAttention : 0, tracking ? BOT_SENSES.trackingAttention : 0,
    distance < BOT_SENSES.near && Math.abs(angle) <= BOT_SENSES.behind ? BOT_SENSES.nearAttention : 0);
}
/** The share of its usual wait before a first shot that a bot takes at `distance` metres. */
export function botCloseReaction(distance: number): number {
  const { from, to, share } = BOT_SENSES.quick;
  return share + (1 - share) * Math.max(0, Math.min(1, (distance - to) / (from - to)));
}
/** Whether footsteps `distance` metres off, `floors` metres above or below, at `speed` m/s, reach a bot's ears. */
export function botHearsSteps(distance: number, floors: number, speed: number, crouched: boolean): boolean {
  const { steps } = BOT_SENSES;
  if (Math.abs(floors) > steps.floors) return false;
  const reach = speed > steps.fastSpeed ? steps.fast : speed > steps.slowSpeed && !crouched ? steps.slow : 0;
  return reach > 0 && distance <= reach;
}
/** Seconds of surprise at a shot from someone unseen. */
export const botStartle = (random: () => number) => between(BOT_SENSES.startle, random);

export interface BotGlance {
  /** Radians its head is turned from the way it walks: 0 between looks. */
  offset: number;
  /** Seconds until the look starts or ends. */
  changeIn: number;
}
export const createBotGlance = (random: () => number): BotGlance => ({ offset: 0, changeIn: between(BOT_SENSES.glance.rest, random) });
/** One tick of a walking bot's looks to the side. Returns the radians to add to the way it faces. */
export function advanceBotGlance(glance: BotGlance, dt: number, random: () => number): number {
  glance.changeIn -= Math.max(0, dt);
  if (glance.changeIn <= 0) {
    const { rest, hold, turn } = BOT_SENSES.glance;
    if (glance.offset) { glance.offset = 0; glance.changeIn = between(rest, random); }
    else { glance.offset = (random() < .5 ? -1 : 1) * between(turn, random); glance.changeIn = between(hold, random); }
  }
  return glance.offset;
}
