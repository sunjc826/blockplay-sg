import { describe, expect, it } from 'vitest';
import { arriveBotSearch, beginBotSearch, botFlankPoints, botSearchGaze, botSearchPoints, continueBotSearch, finishBotFlank, setBotFlank } from './bot-tactics';
import { BOT_TACTICS, advanceBotTactics, botComfortRange, botHearsShot, botTacticMovement, createBotTactics, decideBotTactic, frightenBot, suppressBot, type BotTacticContext } from './bot-tactics';
import { getArenaRole } from './arena-roles';

const calm: BotTacticContext = { visible: true, trail: false, wounded: false, magazine: 1, reloading: false, targetWeak: false, allies: 0, foes: 1 };
/** A stream that always answers `value`: 0 passes every roll, .999 fails every roll. */
const always = (value: number) => () => value;
const bot = (aggression = .5) => ({ ...createBotTactics(always(.5)), aggression });

describe('bot tactics', () => {
  it('draws a temperament between timid and bold', () => {
    expect(createBotTactics(always(0)).aggression).toBeCloseTo(.2);
    expect(createBotTactics(always(.999)).aggression).toBeCloseTo(.8, 1);
  });

  it('patrols with nothing to go on, fights what it sees and follows what it lost', () => {
    const state = bot();
    expect(decideBotTactic(state, { ...calm, visible: false }, always(.999))).toBe('patrol');
    expect(decideBotTactic(state, calm, always(.999))).toBe('fight');
    expect(decideBotTactic(state, { ...calm, visible: false, trail: true }, always(.999))).toBe('hunt');
    expect(decideBotTactic(bot(), { ...calm, visible: false, trail: true }, always(0))).toBe('push');
  });

  it('sets the next decision between the two bounds', () => {
    const state = bot();
    decideBotTactic(state, calm, always(0));
    expect(state.decideIn).toBeCloseTo(BOT_TACTICS.decide[0]);
    decideBotTactic(state, calm, always(.999));
    expect(state.decideIn).toBeCloseTo(BOT_TACTICS.decide[1], 2);
  });

  it('presses a target that is hurt or reloading, the bold more readily than the timid', () => {
    expect(decideBotTactic(bot(.8), { ...calm, targetWeak: true }, always(.6))).toBe('push');
    expect(decideBotTactic(bot(.2), { ...calm, targetWeak: true }, always(.6))).toBe('fight');
    expect(decideBotTactic(bot(.8), calm, always(.6))).toBe('fight');
  });

  it('falls back when hurt, when dry and when reloading, whatever its temperament', () => {
    for (const pressed of [{ wounded: true }, { magazine: .2 }, { reloading: true }])
      expect(decideBotTactic(bot(.95), { ...calm, ...pressed }, always(.999))).toBe('fallback');
  });

  it('stays back while the reason holds, and then comes out', () => {
    const state = bot();
    decideBotTactic(state, { ...calm, reloading: true }, always(.999));
    advanceBotTactics(state, 5);
    expect(decideBotTactic(state, { ...calm, visible: false, trail: true, reloading: true }, always(.999))).toBe('fallback');
    expect(decideBotTactic(state, { ...calm, visible: false, trail: true }, always(.999))).toBe('hunt');
  });

  it('does not hide for ever', () => {
    const state = bot();
    decideBotTactic(state, { ...calm, wounded: true }, always(.999));
    advanceBotTactics(state, BOT_TACTICS.longest + .1);
    decideBotTactic(state, { ...calm, wounded: true }, always(.999));
    // Still hurt, so it falls back again, but as a fresh decision that looks for somewhere new.
    expect(state.since).toBe(0);
  });

  it('a bot that chose to fall back stays a while, the bold less long than the timid', () => {
    const timid = bot(0), bold = bot(1);
    for (const state of [timid, bold]) { state.tactic = 'fallback'; state.since = 2; }
    expect(decideBotTactic(timid, calm, always(.999))).toBe('fallback');
    expect(decideBotTactic(bold, calm, always(.999))).toBe('fight');
  });

  it('only the shaken fall back by choice, and not again straight after coming back', () => {
    const shaken = bot(.2);
    for (let i = 0; i < 14; i++) suppressBot(shaken);
    expect(shaken.suppression).toBe(BOT_TACTICS.suppression.max);
    expect(decideBotTactic(shaken, calm, always(0))).toBe('fallback');
    expect(decideBotTactic(bot(.2), calm, always(0))).toBe('push');
    const back = bot(.2);
    for (let i = 0; i < 14; i++) suppressBot(back);
    back.rested = 1;
    expect(decideBotTactic(back, calm, always(0))).not.toBe('fallback');
  });

  it('wounds frighten by the share of health they took, and both feelings drain', () => {
    const state = bot();
    frightenBot(state, 50, 100);
    expect(state.fear).toBeCloseTo(.7);
    frightenBot(state, 500, 100);
    expect(state.fear).toBe(BOT_TACTICS.fear.max);
    suppressBot(state);
    advanceBotTactics(state, 1);
    expect(state.fear).toBeCloseTo(BOT_TACTICS.fear.max - BOT_TACTICS.fear.decay);
    expect(state.suppression).toBe(0);
  });

  it('gives way when outnumbered', () => {
    expect(decideBotTactic(bot(), { ...calm, foes: 4, allies: 1 }, always(0))).toBe('fallback');
    expect(decideBotTactic(bot(), { ...calm, foes: 3, allies: 1 }, always(.999))).toBe('fight');
  });

  it('forgets its shelter when it stops falling back, and rests after', () => {
    const state = bot();
    decideBotTactic(state, { ...calm, reloading: true }, always(.999));
    state.shelter = { x: 1, y: 2, z: 3 };
    advanceBotTactics(state, 9);
    decideBotTactic(state, calm, always(.999));
    expect(state.shelter).toBeUndefined();
    expect(state.rested).toBe(0);
  });

  it('keeps to the way it chose to follow a lost contact', () => {
    const state = bot();
    decideBotTactic(state, { ...calm, visible: false, trail: true }, always(.999));
    expect(decideBotTactic(state, { ...calm, visible: false, trail: true }, always(0))).toBe('hunt');
  });
});

describe('tactic movement', () => {
  const intent = { approach: 0, strafe: .8 };
  it('leaves the role alone when standing and fighting', () => {
    expect(botTacticMovement('fight', intent, true, 12, 8)).toEqual({ approach: 0, strafe: .8, pace: 1 });
    expect(botTacticMovement('patrol', intent, false, 12, 8)).toEqual({ approach: 0, strafe: .8, pace: 1 });
  });
  it('closes to the near edge of the role’s range on a push, and no further', () => {
    expect(botTacticMovement('push', intent, true, 12, 8)).toMatchObject({ approach: 1, strafe: .4 });
    expect(botTacticMovement('push', { approach: -.65, strafe: .8 }, true, 6, 8).approach).toBe(-.65);
  });
  it('backs away when falling back in view, and walks the end of a hunt', () => {
    expect(botTacticMovement('fallback', intent, true, 12, 8).approach).toBe(-1);
    expect(botTacticMovement('hunt', { approach: 1, strafe: .3 }, false, 30, 8)).toEqual({ approach: 1, strafe: .3, pace: 1 });
    expect(botTacticMovement('hunt', { approach: 1, strafe: .3 }, false, 9, 8).pace).toBe(BOT_TACTICS.huntPace);
  });
  it('reads each role’s nearest standing range off its own reflex', () => {
    expect(botComfortRange(getArenaRole('assault')!)).toBe(8);
    expect(botComfortRange(getArenaRole('sniper')!)).toBe(27);
    expect(botComfortRange(getArenaRole('heavy')!)).toBe(12);
    expect(botComfortRange(getArenaRole('tank')!)).toBe(BOT_TACTICS.closest);
  });
});

describe('hearing gunfire', () => {
  const here = { x: 0, z: 0 };
  it('places a shot near where it was fired, further off the further away it was', () => {
    expect(botHearsShot(here, { x: 10, z: 0 }, 1, always(0))).toEqual({ x: 10, z: 0 });
    const near = botHearsShot(here, { x: 10, z: 0 }, 1, always(.999))!, far = botHearsShot(here, { x: 50, z: 0 }, 1, always(.999))!;
    const miss = (guess: { x: number; z: number }, x: number) => Math.hypot(guess.x - x, guess.z);
    expect(miss(near, 10)).toBeCloseTo(BOT_TACTICS.hearing.error + 10 * BOT_TACTICS.hearing.perMetre, 1);
    expect(miss(far, 50)).toBeGreaterThan(miss(near, 10) * 2);
  });
  it('does not hear a shot out of range, and a quiet muzzle carries less far', () => {
    expect(botHearsShot(here, { x: BOT_TACTICS.hearing.range + 1, z: 0 }, 1, always(0))).toBeUndefined();
    expect(botHearsShot(here, { x: 30, z: 0 }, 1, always(0))).toBeDefined();
    expect(botHearsShot(here, { x: 30, z: 0 }, .3, always(0))).toBeUndefined();
  });
});

describe('going round', () => {
  const lostFor = (seconds: number, aggression = .5) => { const state = bot(aggression); state.tactic = 'hunt'; state.lost = seconds; return state; };
  const trail = { ...calm, visible: false, trail: true };
  it('is thought about once per lost contact, after a moment, and not while enough friends already are', () => {
    expect(decideBotTactic(lostFor(.5), trail, always(0))).toBe('hunt');
    const state = lostFor(2);
    expect(decideBotTactic(state, trail, always(0))).toBe('flank');
    expect(decideBotTactic(lostFor(2), { ...trail, flankers: 2 }, always(0))).toBe('hunt');
    const declined = lostFor(2);
    expect(decideBotTactic(declined, trail, always(.999))).toBe('hunt');
    expect(decideBotTactic(declined, trail, always(0))).toBe('hunt');
    decideBotTactic(declined, calm, always(.999));
    expect(declined.flankTried).toBe(false);
  });
  it('is given up once the chase is cold', () => {
    expect(decideBotTactic(lostFor(BOT_TACTICS.chase + 1), trail, always(0))).toBe('hunt');
  });
  it('offers points to either side of its own bearing, at a flank’s distance', () => {
    const from = { x: 0, z: 0 }, target = { x: 20, z: 0 };
    for (const roll of [0, .3, .6, .999]) for (const p of botFlankPoints(from, target, always(roll))) {
      const reach = Math.hypot(p.x - target.x, p.z - target.z), round = Math.abs(Math.atan2(p.z - target.z, p.x - target.x) - Math.PI);
      expect(reach).toBeGreaterThanOrEqual(BOT_TACTICS.flank.near - 1e-6); expect(reach).toBeLessThanOrEqual(BOT_TACTICS.flank.far + 1e-6);
      expect(Math.min(round, Math.PI * 2 - round)).toBeGreaterThanOrEqual(BOT_TACTICS.flank.least - 1e-6);
    }
  });
  it('keeps to its way round while the chase lasts, becomes a hunt on arrival, and is a hunt with nowhere to go', () => {
    const state = lostFor(2);
    decideBotTactic(state, trail, always(0));
    setBotFlank(state, { x: 1, y: 2, z: 3 });
    expect(decideBotTactic(state, { ...trail, trail: false }, always(.999))).toBe('flank');
    finishBotFlank(state);
    expect(state).toMatchObject({ tactic: 'hunt', goal: undefined });
    const nowhere = lostFor(2);
    decideBotTactic(nowhere, trail, always(0)); setBotFlank(nowhere, undefined);
    expect(nowhere.tactic).toBe('hunt');
  });
});

describe('searching', () => {
  const centre = { x: 10, y: 1.75, z: 10 };
  const searching = () => { const state = bot(); state.tactic = 'hunt'; state.lost = 3; beginBotSearch(state, centre, 0, always(0)); return state; };
  it('starts with a look round where the contact was lost, swinging each way and ending where it began', () => {
    const state = searching();
    expect(state).toMatchObject({ tactic: 'search', searched: true });
    const sweep = state.search!.sweepFor;
    expect(sweep).toBeCloseTo(BOT_TACTICS.search.first[0]);
    const quarter = botSearchGaze(state, sweep / 4)!, half = botSearchGaze(state, sweep / 4)!;
    expect(Math.abs(quarter)).toBeCloseTo(BOT_TACTICS.search.arc[0]);
    expect(half).toBeCloseTo(0);
    botSearchGaze(state, sweep);
    expect(botSearchGaze(state, .1)).toBeUndefined();
  });
  it('offers places near, toward where the contact was running, and none it has looked at', () => {
    const state = searching(), from = { x: 10, z: 10 };
    const points = botSearchPoints(state, from, { x: 5, z: 0 }, always(.5));
    expect(points.length).toBeGreaterThan(4);
    expect(points[0].x).toBeGreaterThan(centre.x);
    for (const p of points) { const reach = Math.hypot(p.x - centre.x, p.z - centre.z); expect(reach).toBeGreaterThanOrEqual(BOT_TACTICS.search.near); expect(reach).toBeLessThanOrEqual(BOT_TACTICS.search.far); }
    continueBotSearch(state, { ...points[0], y: 1.75 });
    expect(botSearchPoints(state, from, undefined, always(.5)).some(p => Math.hypot(p.x - points[0].x, p.z - points[0].z) < BOT_TACTICS.search.apart)).toBe(false);
  });
  it('looks at a few places, with a shorter look round at each, then goes back to patrol', () => {
    const state = searching();
    for (let i = 0; i < BOT_TACTICS.search.spots; i++) {
      continueBotSearch(state, { x: 10 + i * 4, y: 1.75, z: 16 });
      expect(state.goal).toBeDefined();
      arriveBotSearch(state, 1, always(0));
      expect(state.goal).toBeUndefined();
      expect(state.search!.sweepFor).toBeCloseTo(BOT_TACTICS.search.later[0]);
    }
    continueBotSearch(state, { x: 30, y: 1.75, z: 16 });
    expect(state).toMatchObject({ tactic: 'patrol', search: undefined, goal: undefined });
  });
  it('outlasts its trail while the chase lasts, ends when it is cold, and drops everything for an enemy in view', () => {
    const state = searching(), nothing = { ...calm, visible: false, trail: false };
    expect(decideBotTactic(state, nothing, always(.999))).toBe('search');
    state.lost = BOT_TACTICS.chase + 1;
    expect(decideBotTactic(state, nothing, always(.999))).toBe('patrol');
    const seen = searching();
    expect(decideBotTactic(seen, calm, always(.999))).toBe('fight');
    expect(seen).toMatchObject({ search: undefined, searched: false });
  });
  it('walks while it looks', () => {
    expect(botTacticMovement('search', { approach: 1, strafe: 0 }, false, 5, 8).pace).toBe(BOT_TACTICS.search.pace);
  });
});

describe('role profiles', () => {
  it('centre a life’s temperament on its role’s, with a little of its own', () => {
    expect(createBotTactics(always(.5), { aggression: .8 }).aggression).toBeCloseTo(.8);
    expect(createBotTactics(always(0), { aggression: .8 }).aggression).toBeCloseTo(.65);
    expect(createBotTactics(always(.999), { aggression: .15, style: 'marksman' })).toMatchObject({ style: 'marksman' });
    expect(createBotTactics(always(.999), { aggression: .15 }).aggression).toBeLessThan(.31);
  });
  it('a marksman neither closes in nor goes round, and takes to cover at range far more often', () => {
    const marksman = () => createBotTactics(always(.5), { aggression: .15, style: 'marksman' });
    expect(decideBotTactic(marksman(), { ...calm, targetWeak: true }, always(0))).toBe('fight');
    const lost = marksman(); lost.tactic = 'hunt'; lost.lost = 3;
    expect(decideBotTactic(lost, { ...calm, visible: false, trail: true }, always(0))).toBe('hunt');
    const fresh = marksman();
    expect(decideBotTactic(fresh, { ...calm, visible: false, trail: true }, always(0))).toBe('hunt');
    expect(decideBotTactic(marksman(), { ...calm, distance: 40 }, always(.4))).toBe('fallback');
    expect(decideBotTactic(createBotTactics(always(.5), { aggression: .15 }), { ...calm, distance: 40 }, always(.4))).toBe('fight');
  });
  it('a marksman stays in cover longer', () => {
    const marksman = createBotTactics(always(.5), { aggression: .5, style: 'marksman' }), other = createBotTactics(always(.5), { aggression: .5 });
    for (const state of [marksman, other]) { state.tactic = 'fallback'; state.since = 4; }
    expect(decideBotTactic(marksman, calm, always(.999))).toBe('fallback');
    expect(decideBotTactic(other, calm, always(.999))).toBe('fight');
  });
  it('a rusher closes in more readily', () => {
    const rusher = createBotTactics(always(.5), { aggression: .5, style: 'rusher' }), other = createBotTactics(always(.5), { aggression: .5 });
    expect(decideBotTactic(rusher, calm, always(.3))).toBe('push');
    expect(decideBotTactic(other, calm, always(.3))).toBe('fight');
  });
});
