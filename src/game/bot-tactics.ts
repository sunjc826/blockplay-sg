/**
 * What a bot has decided to do about the fight it is in, held for a second or
 * so at a time. The arena owns what a bot sees and its role owns how it stands
 * and shoots at its own range; this owns the choice between standing, closing
 * in, falling back and following a lost contact, made from how the bot is
 * doing and not from distance alone.
 *
 * Pure and seeded: the arena hands in what it knows and a random stream, and
 * steers the feet from the answer. See docs/BOT-AI-PLAN.md, step 1.
 */
export type BotTactic = 'patrol' | 'fight' | 'push' | 'fallback' | 'hunt';

export const BOT_TACTICS = {
  /** Seconds between decisions, drawn between the two. A fresh sighting decides at once. */
  decide: [.6, 1.2],
  /** Rounds passing close build pressure that drains away when the fire stops. */
  suppression: { round: .12, max: 1.5, decay: .45, pinned: 1.1, held: 1.2 },
  /** Wounds build fear by the share of health they took; it drains more slowly than pressure. */
  fear: { perHealth: 1.4, max: 2, decay: .3, afraid: 1 },
  /** Metres within which friends and enemies are counted, and how many more enemies than friends is too many. */
  nearby: 22, outnumbered: 2,
  /** Share of a magazine at or below which a bot wants to reload, and below which it tops up once out of sight. */
  lowMagazine: .25, topUp: .6,
  /** A target at or below this share of health, or reloading, is worth pressing. */
  weak: .5,
  /** Seconds a bot that fell back by choice stays back, timid to bold, and the longest anyone does. */
  stay: [3.5, 1.6], longest: 8,
  /** Seconds after coming back before a bot falls back again by choice. */
  rest: 5,
  /** Beyond this many metres a bot may choose to fight from cover, and how often the most timid do. */
  position: { beyond: 16, chance: .18 },
  /** Share of its pace a careful bot keeps over the last metres to where it lost a contact, and how many metres that is. */
  huntPace: .75, huntNear: 12,
  /** The nearest a push ever closes, whatever the role. */
  closest: 4,
  /** Metres from its shelter within which a bot counts as behind it. */
  sheltered: 1.2,
  /**
   * Gunfire a bot with nothing else to go on walks toward: how far an unsuppressed shot carries, how fresh it must
   * be, how long the bot remembers it beyond the walk there (and the longest it ever does), how near counts as
   * having got there, how often it listens, and how far off its guess of the place is (metres,
   * plus metres per metre of distance), and how near its
   * first guess a later shot must sound to count as the same fight.
   */
  /**
   * A bot walking straight at somewhere out of sight that gets less than `progress` of each step for `after`
   * seconds is against something: it takes a route there for `route` seconds instead. Blocked once more within
   * `again` seconds, it steps out for `sidestep` seconds to one side, then the other, then backs straight off
   * for `backstep` seconds, and round again.
   */
  blocked: { progress: .2, after: 1, route: 8, again: 6, sidestep: .9, backstep: 1.6 },
  hearing: { range: 55, fresh: 1.5, memory: 8, longest: 50, arrive: 3, every: .5, error: 3, perMetre: .12, sameFight: 15 },
} as const;

export interface BotTacticPoint { x: number; y: number; z: number }
export interface BotTacticState {
  tactic: BotTactic;
  /** Seconds to the next decision, in the tactic, and since it last came back from falling back. */
  decideIn: number; since: number; rested: number;
  suppression: number; fear: number;
  /** This life's temperament, 0 timid to 1 bold. */
  aggression: number;
  /** Whether it had an enemy in view at the last tick, so a fresh sighting decides at once. */
  engaged: boolean;
  /** The contact it lost was hurt or reloading: worth pressing. */
  lostWeak: boolean;
  /** Where it is falling back to, when somewhere near breaks the line. */
  shelter?: BotTacticPoint;
  /**
   * It fell back only to fight from a better place, not because it had to: with no cover to be had it fights
   * where it stands.
   */
  positioning: boolean;
}
export interface BotTacticContext {
  /** An enemy on foot is in view. */
  visible: boolean;
  /** No enemy in view, but somewhere to look for one: a last known position or a report. */
  trail: boolean;
  /** Hurt, carrying a dressing and wanting to break the line to use it. */
  wounded: boolean;
  /** Share of the magazine left, and whether a reload is under way. */
  magazine: number; reloading: boolean;
  /** The enemy in view is hurt or reloading. */
  targetWeak: boolean;
  /** Living friends and enemies within BOT_TACTICS.nearby, not counting itself. */
  allies: number; foes: number;
  /** Metres to the enemy in view. */
  distance?: number;
}

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const finite = (value: number, fallback: number) => Number.isFinite(value) ? value : fallback;

export function createBotTactics(random: () => number): BotTacticState {
  return { tactic: 'patrol', decideIn: 0, since: 0, rested: BOT_TACTICS.rest, suppression: 0, fear: 0,
    aggression: clamp(.5 + (random() - .5) * .6, .05, .95), engaged: false, lostWeak: false, positioning: false };
}

/** One tick of time: pressure and fear drain, and the clocks run. */
export function advanceBotTactics(state: BotTacticState, dt: number) {
  const step = Math.max(0, finite(dt, 0));
  state.suppression = Math.max(0, state.suppression - BOT_TACTICS.suppression.decay * step);
  state.fear = Math.max(0, state.fear - BOT_TACTICS.fear.decay * step);
  state.decideIn -= step; state.since += step; state.rested += step;
}
/**
 * Where a bot thinks a shot it heard came from: never the exact place, and further off the further away it was.
 * Returns nothing for a shot too far to hear; `flare` is the muzzle's signature, 1 for a bare barrel.
 */
export function botHearsShot(listener: { x: number; z: number }, shot: { x: number; z: number }, flare: number, random: () => number): { x: number; z: number } | undefined {
  const { hearing } = BOT_TACTICS, away = Math.hypot(shot.x - listener.x, shot.z - listener.z);
  if (!(away <= hearing.range * clamp(finite(flare, 1), .3, 1))) return undefined;
  const angle = random() * Math.PI * 2, off = (hearing.error + away * hearing.perMetre) * Math.sqrt(random());
  return { x: shot.x + Math.cos(angle) * off, z: shot.z + Math.sin(angle) * off };
}
/** A round passed close, or landed. */
export function suppressBot(state: BotTacticState) {
  state.suppression = Math.min(BOT_TACTICS.suppression.max, state.suppression + BOT_TACTICS.suppression.round);
}
/** A wound of `damage` against `healthMax`. */
export function frightenBot(state: BotTacticState, damage: number, healthMax: number) {
  if (!(damage > 0) || !(healthMax > 0)) return;
  state.fear = Math.min(BOT_TACTICS.fear.max, state.fear + BOT_TACTICS.fear.perHealth * damage / healthMax);
}

/**
 * Chooses the tactic and restarts the decision clock. A bot that fell back
 * stays back while the reason holds and for a while after; one following a
 * lost contact keeps to the way it chose to follow.
 */
export function decideBotTactic(state: BotTacticState, context: Readonly<BotTacticContext>, random: () => number): BotTactic {
  const [soonest, latest] = BOT_TACTICS.decide;
  state.decideIn = soonest + random() * (latest - soonest);
  const set = (tactic: BotTactic) => {
    // Reaching here while already fallen back means that stay ran out: a fresh one, somewhere new.
    if (tactic !== state.tactic || tactic === 'fallback') {
      if (state.tactic === 'fallback') state.rested = 0;
      state.tactic = tactic; state.since = 0; state.shelter = undefined; state.positioning = false;
    }
    return tactic;
  };
  const { suppression, fear } = BOT_TACTICS, bold = state.aggression;
  const pressed = context.wounded || context.reloading || context.magazine <= BOT_TACTICS.lowMagazine;
  if (!context.visible && !context.trail) return set('patrol');
  if (state.tactic === 'fallback' && state.since < BOT_TACTICS.longest && !(context.visible && context.targetWeak && !pressed)) {
    const stay = BOT_TACTICS.stay[0] + (BOT_TACTICS.stay[1] - BOT_TACTICS.stay[0]) * bold;
    if (pressed || state.suppression > suppression.held || state.since < stay) return 'fallback';
  }
  if (context.visible) {
    const rested = state.rested >= BOT_TACTICS.rest;
    // Falling back is a choice, not a reflex: hurt, dry, or shaken and not bold enough to shrug it off.
    const shaken = rested && (state.fear > fear.afraid && random() < .5 * (1 - bold * .6) ||
      state.suppression > suppression.pinned && random() < .35 * (1 - bold) ||
      context.foes > context.allies + BOT_TACTICS.outnumbered && random() < .6);
    if (pressed || shaken) return set('fallback');
    // At range, with no reason to move, the less bold sometimes pick somewhere better to fight from.
    if (rested && state.tactic !== 'fallback' && (context.distance ?? 0) > BOT_TACTICS.position.beyond && random() < BOT_TACTICS.position.chance * (1 - bold)) {
      set('fallback'); state.positioning = true; return 'fallback';
    }
    // A weak target is an invitation the bold take more often than the timid; a side that all charged at every reload ran away with the match.
    return set(context.targetWeak && random() < .4 + bold * .5 || random() < bold * .35 ? 'push' : 'fight');
  }
  if (pressed) return set('fallback');
  if (state.tactic === 'push' || state.tactic === 'hunt') return state.tactic;
  return set(random() < bold + (state.lostWeak ? .35 : 0) ? 'push' : 'hunt');
}

export interface BotTacticIntent { approach: number; strafe: number }
export interface BotTacticMovement extends BotTacticIntent {
  /** Share of the role's pace to move at. */
  pace: number;
}
/**
 * The role's own movement, bent by the tactic. Standing and fighting is the
 * role's reflex unchanged; a push closes to the near edge of the range the
 * role is comfortable at; falling back backs away; a hunt slows to a walk as it
 * nears where the contact was lost.
 */
export function botTacticMovement(tactic: BotTactic, intent: Readonly<BotTacticIntent>, visible: boolean, distance: number, near: number): BotTacticMovement {
  const approach = clamp(finite(intent.approach, 0), -1, 1), strafe = clamp(finite(intent.strafe, 0), -1, 1);
  if (tactic === 'push' && visible) return { approach: distance > near ? 1 : approach, strafe: strafe * .5, pace: 1 };
  if (tactic === 'fallback' && visible) return { approach: -1, strafe, pace: 1 };
  if (tactic === 'hunt' && !visible) return { approach, strafe, pace: distance < BOT_TACTICS.huntNear ? BOT_TACTICS.huntPace : 1 };
  return { approach, strafe, pace: 1 };
}

const ranges = new Map<string, number>();
/**
 * The nearest a role stands to a target in view without backing away, read off
 * its own `think`: 8 m for assault infantry, 27 m for a sniper. Never nearer
 * than BOT_TACTICS.closest.
 */
export function botComfortRange(role: { id: string; think(context: { distance: number; visible: boolean; healthFraction: number; strafeDirection: number }): { approach: number } }): number {
  const known = ranges.get(role.id);
  if (known !== undefined) return known;
  let near: number = BOT_TACTICS.closest;
  for (let distance = 120; distance >= BOT_TACTICS.closest; distance--) {
    const approach = role.think({ distance, visible: true, healthFraction: 1, strafeDirection: 1 }).approach;
    if (Number.isFinite(approach) && approach < 0) { near = distance + 1; break; }
  }
  ranges.set(role.id, near);
  return near;
}

/** A bot that only wanted a better place and found none stands and fights. */
export function abandonBotPosition(state: BotTacticState) {
  if (state.tactic === 'fallback' && state.positioning && !state.shelter) { state.tactic = 'fight'; state.since = 0; state.positioning = false; }
}
