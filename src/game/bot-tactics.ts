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
export type BotTactic = 'patrol' | 'fight' | 'push' | 'fallback' | 'hunt' | 'flank' | 'search';

/**
 * How a role tends to fight, beyond the range it stands at. A marksman keeps its distance: it picks cover well back
 * and often, stays in it longer, and neither closes in nor goes round. A rusher closes in more readily and takes
 * cover near the enemy. A holder finds itself a spot and stays about there: it neither closes in, nor follows, nor goes
 * round.
 */
export type BotStyle = 'marksman' | 'rusher' | 'holder';
export interface BotProfile {
  /** Where the role's temperament centres, 0 timid to 1 bold; each life varies a little round it. */
  aggression: number;
  style?: BotStyle;
  /** Chance of going round once a contact is lost, in place of what its boldness gives it. */
  flank?: number;
}
export const BOT_STYLES = {
  /** How far a life's temperament strays from its role's. */
  spread: .15,
  marksman: { position: .45, stay: 5 },
  rusher: { push: .2 },
  holder: { stay: 6 },
} as const;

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
  /** Seconds after losing sight of an enemy it fought that a bot still goes after them. */
  chase: 13,
  /**
   * Going round: not before `after` seconds out of sight, at most `most` of a side at once, to a point `near` to
   * `far` metres from where the enemy was and `least` to `widest` radians round from the bot's own bearing.
   */
  flank: { after: 1.2, most: 2, near: 7, far: 13, least: 1.1, widest: 1.9, arrive: 1.8, tries: 8 },
  /**
   * Looking for someone who was not where they were last seen: up to `spots` places `near` to `far` metres from
   * there, at least `apart` from one already looked at; a look round first (seconds, and radians each way) and a
   * shorter one at each place.
   */
  search: { spots: 3, near: 2.5, far: 9, apart: 3, arrive: 1.2, pace: .75, first: [1.6, 2.2], later: [1, 1.4], arc: [1.7, 1.2] },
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
  /** This life's temperament, 0 timid to 1 bold, and its role's style. */
  aggression: number; style?: BotStyle; flank?: number;
  /** Whether it had an enemy in view at the last tick, so a fresh sighting decides at once. */
  engaged: boolean;
  /** The contact it lost was hurt or reloading: worth pressing. */
  lostWeak: boolean;
  /** Where it is falling back to, when somewhere near breaks the line. */
  shelter?: BotTacticPoint;
  /** Seconds since it last had an enemy in view. */
  lost: number;
  /** It has already thought about going round this lost contact, and already looked for it. */
  flankTried: boolean; searched: boolean;
  /** Where it is making for on a flank or a search. */
  goal?: BotTacticPoint;
  /** A search under way: where the contact was lost, the places looked at, how many are left, and the look round in progress. */
  search?: { centre: BotTacticPoint; looked: BotTacticPoint[]; left: number; sweep: number; sweepFor: number; yaw: number; arc: number };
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
  /** Friends already going round. */
  flankers?: number;
}

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const finite = (value: number, fallback: number) => Number.isFinite(value) ? value : fallback;

export function createBotTactics(random: () => number, profile?: Readonly<BotProfile>): BotTacticState {
  return { tactic: 'patrol', decideIn: 0, since: 0, rested: BOT_TACTICS.rest, suppression: 0, fear: 0, style: profile?.style, flank: profile?.flank,
    // A role with a profile varies a little round it; one without draws from the whole middle of the range.
    aggression: profile ? clamp(finite(profile.aggression, .5) + (random() - .5) * 2 * BOT_STYLES.spread, .05, .95) : clamp(.5 + (random() - .5) * .6, .05, .95), engaged: false, lostWeak: false, positioning: false, lost: Infinity, flankTried: false, searched: false };
}

/** One tick of time: pressure and fear drain, and the clocks run. */
export function advanceBotTactics(state: BotTacticState, dt: number) {
  const step = Math.max(0, finite(dt, 0));
  state.suppression = Math.max(0, state.suppression - BOT_TACTICS.suppression.decay * step);
  state.fear = Math.max(0, state.fear - BOT_TACTICS.fear.decay * step);
  state.decideIn -= step; state.since += step; state.rested += step; state.lost += step;
}
/**
 * Where a bot thinks a shot it heard came from: never the exact place, and further off the further away it was.
 * Returns nothing for a shot too far to hear; `flare` is the muzzle's signature, 1 for a bare barrel.
 */
export function botHearsShot(listener: { x: number; z: number }, shot: { x: number; z: number }, flare: number, random: () => number, carries = 1): { x: number; z: number } | undefined {
  const { hearing } = BOT_TACTICS, away = Math.hypot(shot.x - listener.x, shot.z - listener.z);
  if (!(away <= hearing.range * clamp(finite(flare, 1), .3, 1) * carries)) return undefined;
  const angle = random() * Math.PI * 2, off = (hearing.error + away * hearing.perMetre) * Math.sqrt(random());
  return { x: shot.x + Math.cos(angle) * off, z: shot.z + Math.sin(angle) * off };
}
/** A round passed close, or landed. */
export function suppressBot(state: BotTacticState, share = 1) {
  state.suppression = Math.min(BOT_TACTICS.suppression.max, state.suppression + BOT_TACTICS.suppression.round * Math.max(0, share));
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
      state.tactic = tactic; state.since = 0; state.shelter = undefined; state.positioning = false; state.goal = undefined; state.search = undefined;
    }
    return tactic;
  };
  const { suppression, fear } = BOT_TACTICS, bold = state.aggression, marksman = state.style === 'marksman', rusher = state.style === 'rusher', holder = state.style === 'holder';
  const pressed = context.wounded || context.reloading || context.magazine <= BOT_TACTICS.lowMagazine;
  const chasing = state.lost < BOT_TACTICS.chase;
  if (context.visible) { state.flankTried = false; state.searched = false; }
  // A search or a way round outlasts the trail that started it, for as long as the chase does.
  if (!context.visible && !pressed && chasing && (state.tactic === 'search' && state.search || state.tactic === 'flank' && state.goal)) return state.tactic;
  if (!context.visible && !context.trail) return set('patrol');
  if (state.tactic === 'fallback' && state.since < BOT_TACTICS.longest && !(context.visible && context.targetWeak && !pressed)) {
    const stay = BOT_TACTICS.stay[0] + (BOT_TACTICS.stay[1] - BOT_TACTICS.stay[0]) * bold + (marksman ? BOT_STYLES.marksman.stay : holder ? BOT_STYLES.holder.stay : 0);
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
    if (rested && state.tactic !== 'fallback' && (context.distance ?? 0) > BOT_TACTICS.position.beyond && random() < (marksman ? BOT_STYLES.marksman.position : BOT_TACTICS.position.chance * (1 - bold))) {
      set('fallback'); state.positioning = true; return 'fallback';
    }
    // A weak target is an invitation the bold take more often than the timid; a side that all charged at every reload ran away with the match.
    if (marksman || holder) return set('fight');
    return set(context.targetWeak && random() < .4 + bold * .5 || random() < bold * .35 + (rusher ? BOT_STYLES.rusher.push : 0) ? 'push' : 'fight');
  }
  if (pressed) return set('fallback');
  // They know where to find it.
  if (holder) { set('fallback'); state.positioning = true; return 'fallback'; }
  // Once per lost contact, some go round to where they can see the place it hid, the bold more often.
  if (!marksman && !state.flankTried && chasing && state.lost > BOT_TACTICS.flank.after) {
    state.flankTried = true;
    if ((context.flankers ?? 0) < BOT_TACTICS.flank.most && random() < (state.flank ?? .3 + bold * .35)) return set('flank');
  }
  if (state.tactic === 'push' || state.tactic === 'hunt') return state.tactic;
  return set(!marksman && random() < bold + (state.lostWeak ? .35 : 0) ? 'push' : 'hunt');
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
  if (tactic === 'search' && !visible) return { approach, strafe, pace: BOT_TACTICS.search.pace };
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

/** A bot that has seen somewhere better to fight from, and is rested enough to move, goes there of its own accord. */
export function takeBotPosition(state: BotTacticState): boolean {
  if (state.tactic === 'fallback' || state.rested < BOT_TACTICS.rest) return false;
  state.tactic = 'fallback'; state.since = 0; state.shelter = undefined; state.positioning = true; state.goal = undefined; state.search = undefined;
  return true;
}
/** A bot that only wanted a better place and found none stands and fights. */
export function abandonBotPosition(state: BotTacticState) {
  if (state.tactic === 'fallback' && state.positioning && !state.shelter) { state.tactic = 'fight'; state.since = 0; state.positioning = false; }
}

/** Places to go round to, for the arena to try in order: to either side of the bot's own bearing on where the enemy was. */
export function botFlankPoints(from: { x: number; z: number }, target: { x: number; z: number }, random: () => number): { x: number; z: number }[] {
  const { flank } = BOT_TACTICS, base = Math.atan2(from.z - target.z, from.x - target.x), points: { x: number; z: number }[] = [];
  for (let i = 0; i < flank.tries; i++) {
    const angle = base + (random() < .5 ? 1 : -1) * (flank.least + random() * (flank.widest - flank.least)), reach = flank.near + random() * (flank.far - flank.near);
    points.push({ x: target.x + Math.cos(angle) * reach, z: target.z + Math.sin(angle) * reach });
  }
  return points;
}
/** A flank with nowhere to go to is a hunt. */
export function setBotFlank(state: BotTacticState, goal: BotTacticPoint | undefined) {
  if (state.tactic !== 'flank') return;
  if (goal) state.goal = goal; else { state.tactic = 'hunt'; state.since = 0; }
}
/** Round at last: from here it goes for where the enemy was. */
export function finishBotFlank(state: BotTacticState) {
  if (state.tactic === 'flank') { state.tactic = 'hunt'; state.since = 0; state.goal = undefined; }
}
/** Arrived where the contact was lost and nobody there: a look round first, toward `yaw`, then the places near. */
export function beginBotSearch(state: BotTacticState, centre: BotTacticPoint, yaw: number, random: () => number) {
  const { search } = BOT_TACTICS, sweep = search.first[0] + random() * (search.first[1] - search.first[0]);
  state.tactic = 'search'; state.since = 0; state.goal = undefined; state.shelter = undefined; state.searched = true;
  state.search = { centre: { ...centre }, looked: [{ ...centre }], left: search.spots, sweep, sweepFor: sweep, yaw, arc: search.arc[0] * (random() < .5 ? -1 : 1) };
}
/**
 * Places worth a look near where a contact was lost, best first: near, not looked at already, and toward where
 * it was running. The arena puts first any it cannot see into from where the bot stands.
 */
export function botSearchPoints(state: Readonly<BotTacticState>, from: { x: number; z: number }, running: { x: number; z: number } | undefined, random: () => number): { x: number; z: number }[] {
  const found = state.search; if (!found) return [];
  const { search } = BOT_TACTICS, speed = running ? Math.hypot(running.x, running.z) : 0, scored: [number, { x: number; z: number }][] = [];
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 8; i++) {
    const angle = (i + ring * .5) * Math.PI / 4, reach = ring ? search.far - 2 : search.near + 1.5;
    const point = { x: found.centre.x + Math.cos(angle) * reach, z: found.centre.z + Math.sin(angle) * reach };
    if (Math.hypot(point.x - from.x, point.z - from.z) < search.near || found.looked.some(p => Math.hypot(p.x - point.x, p.z - point.z) < search.apart)) continue;
    const toward = speed > 1 ? (Math.cos(angle) * running!.x + Math.sin(angle) * running!.z) / speed : 0;
    scored.push([reach * .35 - toward * 2.5 - random() * 1.5, point]);
  }
  return scored.sort((a, b) => a[0] - b[0]).map(entry => entry[1]);
}
/** The look round is over (or the place reached): on to `next`, or nothing left and back to patrol. */
export function continueBotSearch(state: BotTacticState, next: BotTacticPoint | undefined) {
  const found = state.search; if (!found) return;
  if (next && found.left > 0) { found.left--; found.looked.push({ ...next }); state.goal = { ...next }; }
  else { state.tactic = 'patrol'; state.since = 0; state.goal = undefined; state.search = undefined; }
}
/** At the place it went to look: a shorter look round from here, the way it was facing. */
export function arriveBotSearch(state: BotTacticState, yaw: number, random: () => number) {
  const found = state.search; if (!found) return;
  const { search } = BOT_TACTICS, sweep = search.later[0] + random() * (search.later[1] - search.later[0]);
  state.goal = undefined; found.sweep = sweep; found.sweepFor = sweep; found.yaw = yaw; found.arc = search.arc[1] * (random() < .5 ? -1 : 1);
}
/** Where a searching bot is looking this tick, or nothing when it is walking. Runs the look round's clock. */
export function botSearchGaze(state: BotTacticState, dt: number): number | undefined {
  const found = state.search; if (!found || found.sweep <= 0) return undefined;
  found.sweep = Math.max(0, found.sweep - Math.max(0, dt));
  return found.yaw + Math.sin((1 - found.sweep / found.sweepFor) * Math.PI * 2) * found.arc;
}
