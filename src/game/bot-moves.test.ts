import { describe, expect, it } from 'vitest';
import { BOT_PACE, botPace, type BotPaceContext } from './bot-moves';
import { INFANTRY_SPEED } from './fps-movement';
import { BOT_JIGGLES, BOT_MOVES, advanceBotFooting, balkBotFooting, botJiggle, botJiggleSide, chooseBotFightMove, createBotFooting, flinchBotFooting, type BotFootingContext } from './bot-moves';

/** A stream that hands out the given answers in turn, then repeats the last. */
const rolls = (...values: number[]) => { let i = 0; return () => values[Math.min(i++, values.length - 1)]; };
const open: BotFootingContext = { distance: 15, left: BOT_MOVES.probe, right: BOT_MOVES.probe, agility: .85 };

describe('feet in a firefight', () => {
  it('sidesteps the way it fancies when there is room, the other way when there is not, and stops when boxed in', () => {
    expect(chooseBotFightMove(createBotFooting(), open, rolls(.9, .9, 0))).toBe('strafe');
    const right = createBotFooting(); chooseBotFightMove(right, open, rolls(.9, .9, 0)); expect(right.side).toBe(1);
    const turned = createBotFooting(); chooseBotFightMove(turned, { ...open, right: .4 }, rolls(.9, .9, 0)); expect(turned).toMatchObject({ move: 'strafe', side: -1 });
    const boxed = createBotFooting(); expect(chooseBotFightMove(boxed, { ...open, left: .3, right: .4 }, rolls(.9, .9, 0))).toBe('stop'); expect(boxed.side).toBe(0);
  });
  it('sometimes just stops to shoot', () => {
    const footing = createBotFooting();
    expect(chooseBotFightMove(footing, open, rolls(.1, .9, 0))).toBe('stop');
    expect(footing.changeIn).toBeCloseTo(BOT_MOVES.stop[0]);
  });
  it('goes back and forth only up close, with room both ways, and if its role moves at all', () => {
    const close = { ...open, distance: 8 };
    expect(chooseBotFightMove(createBotFooting(), close, rolls(.4, .9, 0))).toBe('jiggle');
    expect(chooseBotFightMove(createBotFooting(), open, rolls(.4, .9, 0))).toBe('strafe');
    expect(chooseBotFightMove(createBotFooting(), { ...close, left: .5 }, rolls(.4, .9, 0))).toBe('strafe');
    expect(chooseBotFightMove(createBotFooting(), { ...close, agility: .1 }, rolls(.4, .9, 0))).toBe('strafe');
  });
  it('kneels at long range now and then, and a marksman always does', () => {
    expect(chooseBotFightMove(createBotFooting(), { ...open, distance: 40 }, rolls(.3, .9, 0))).toBe('crouch');
    expect(chooseBotFightMove(createBotFooting(), { ...open, distance: 40 }, rolls(.9, .9, 0))).toBe('strafe');
    expect(chooseBotFightMove(createBotFooting(), { ...open, distance: 8, marksman: true }, rolls(.9, .9, 0))).toBe('crouch');
  });
  it('turns a back-and-forth round every second or so and says when a new move is due', () => {
    const footing = createBotFooting();
    chooseBotFightMove(footing, { ...open, distance: 8 }, rolls(.4, .9, 0));
    const first = footing.side;
    expect(advanceBotFooting(footing, BOT_MOVES.turn[0] + .01, rolls(0))).toBe(false);
    expect(footing.side).toBe(-first);
    expect(advanceBotFooting(footing, 5, rolls(0))).toBe(true);
  });
  it('a star changes side quicker the better it is, an ordinary bot as it always did, and a dud never goes back and forth', () => {
    expect(botJiggle()).toMatchObject({ turn: BOT_MOVES.turn, within: BOT_MOVES.close, upTo: BOT_MOVES.jiggles, committed: false, breaks: 0, flinch: false });
    for (let level = 2; level <= 5; level++) {
      expect(botJiggle(level).turn[0], `${level}`).toBeLessThan(botJiggle(level - 1).turn[0]);
      expect(botJiggle(level).turn[1], `${level}`).toBeLessThan(botJiggle(level - 1).turn[1]);
      expect(botJiggle(level).within, `${level}`).toBeGreaterThan(botJiggle(level - 1).within);
    }
    expect(botJiggle(1).turn[1]).toBeLessThan(BOT_MOVES.turn[1]);
    // Nobody changes side faster than a player taps left and right.
    expect(Math.min(...BOT_JIGGLES.map(style => style.turn[0]))).toBeGreaterThanOrEqual(.15);
    // The lower two stars do it for a shorter spell than anyone.
    expect(botJiggle(1).lasts[1]).toBeLessThan(BOT_MOVES.jiggle[1]); expect(botJiggle(2).lasts[1]).toBeLessThan(BOT_MOVES.jiggle[1]);
    const close = { ...open, distance: 8 };
    expect(chooseBotFightMove(createBotFooting(), { ...close, jiggle: botJiggle(0) }, rolls(.4, .9, 0))).toBe('strafe');
    // A world champion does it from further off than an ordinary bot can.
    expect(chooseBotFightMove(createBotFooting(), { ...open, distance: 18, jiggle: botJiggle(5) }, rolls(.4, .9, 0))).toBe('jiggle');
    expect(chooseBotFightMove(createBotFooting(), { ...open, distance: 18 }, rolls(.4, .9, 0))).toBe('strafe');
    const footing = createBotFooting();
    chooseBotFightMove(footing, { ...close, jiggle: botJiggle(5) }, rolls(.4, .9, 0));
    const first = footing.side;
    advanceBotFooting(footing, .16, rolls(.99), botJiggle(5));
    expect(footing.side).toBe(-first);
  });
  it('on an objective only an ace or better goes back and forth, and nothing else is done with its feet', () => {
    const close = { ...open, distance: 8, committed: true };
    expect(BOT_JIGGLES.map(style => style.committed)).toEqual([false, false, true, true, true, true]);
    expect(chooseBotFightMove(createBotFooting(), { ...close, jiggle: botJiggle(3) }, rolls(.4, .9, 0))).toBe('jiggle');
    for (const roll of [.1, .95]) expect(chooseBotFightMove(createBotFooting(), { ...close, jiggle: botJiggle(3) }, rolls(roll, .9, 0))).toBe('stop');
    expect(chooseBotFightMove(createBotFooting(), { ...close, distance: 40, jiggle: botJiggle(3) }, rolls(.3, .9, 0))).toBe('stop');
  });
  it('a grandmaster sometimes stands a beat instead of changing side, and a world champion changes side on a near round', () => {
    const footing = createBotFooting(), style = botJiggle(4);
    chooseBotFightMove(footing, { ...open, distance: 8, jiggle: style }, rolls(.4, .9, 0));
    const first = footing.side;
    // A break, down on one knee: it goes neither way.
    advanceBotFooting(footing, style.turn[1] + .01, rolls(0), style);
    expect(footing.pause).toBe(2); expect(botJiggleSide(footing)).toBe(0);
    // Then on, the other way.
    advanceBotFooting(footing, style.turn[1] + .01, rolls(.99), style);
    expect(footing.pause).toBe(0); expect(botJiggleSide(footing)).toBe(-first);
    const best = botJiggle(5), dancing = createBotFooting();
    chooseBotFightMove(dancing, { ...open, distance: 8, jiggle: best }, rolls(.4, .9, .99));
    const side = dancing.side;
    // Not inside its own quickest change, or a burst would hold it still.
    expect(flinchBotFooting(dancing, rolls(0), best)).toBe(false);
    advanceBotFooting(dancing, .1, rolls(.99), best); advanceBotFooting(dancing, .06, rolls(.99), best);
    const before = dancing.side;
    expect(flinchBotFooting(dancing, rolls(0), best)).toBe(true);
    expect(dancing.side).toBe(-before); expect([side, -side]).toContain(dancing.side);
    expect(flinchBotFooting(dancing, rolls(0), best)).toBe(false);
    // Nobody below the best does.
    const master = createBotFooting();
    chooseBotFightMove(master, { ...open, distance: 8, jiggle: botJiggle(3) }, rolls(.4, .9, 0));
    advanceBotFooting(master, .2, rolls(.99), botJiggle(3));
    expect(flinchBotFooting(master, rolls(0), botJiggle(3))).toBe(false);
  });
  it('gives up a sidestep that is getting nowhere, but not a stop', () => {
    const footing = createBotFooting();
    chooseBotFightMove(footing, open, rolls(.9, .9, 0));
    expect(balkBotFooting(footing, .1, .1, .2)).toBe(false);
    expect(balkBotFooting(footing, .1, .01, .2)).toBe(false);
    expect(balkBotFooting(footing, .1, .01, .2)).toBe(true);
    expect(footing.changeIn).toBe(0);
    const still = createBotFooting();
    chooseBotFightMove(still, open, rolls(.1, .9, 0));
    expect(balkBotFooting(still, .1, 0, 5)).toBe(false);
  });
});

describe('a bot’s three paces', () => {
  const base: BotPaceContext = { tactic: 'fight', engaged: true, committed: false, fleeing: false, posted: false, distance: 20, comfort: 8, tacticPace: 1 };
  it('stand to its fighting pace as a player’s walk and sprint stand to moving with the sights up', () => {
    expect(BOT_PACE.walk).toBeCloseTo(INFANTRY_SPEED.walk / INFANTRY_SPEED.aim);
    expect(BOT_PACE.sprint).toBeCloseTo(INFANTRY_SPEED.sprint / INFANTRY_SPEED.aim);
    expect(BOT_PACE.sprint).toBeGreaterThan(BOT_PACE.walk);
    // An assault bot's 3.1 m/s becomes about the player's own sprint.
    expect(3.1 * BOT_PACE.sprint).toBeCloseTo(8.68, 1);
  });
  it('fights at its own pace', () => {
    expect(botPace(base)).toEqual({ pace: 1, sprinting: false });
    expect(botPace({ ...base, tactic: 'push' })).toEqual({ pace: 1, sprinting: false });
  });
  it('sprints after a lost enemy, round a flank, to cover and out from under fire', () => {
    expect(botPace({ ...base, engaged: false, tactic: 'push' }).sprinting).toBe(true);
    expect(botPace({ ...base, engaged: false, tactic: 'push', distance: 4 }).sprinting).toBe(false);
    expect(botPace({ ...base, engaged: false, tactic: 'flank' }).sprinting).toBe(true);
    expect(botPace({ ...base, tactic: 'fallback', shelter: 6 }).sprinting).toBe(true);
    expect(botPace({ ...base, tactic: 'fallback', shelter: 2 }).sprinting).toBe(false);
    expect(botPace({ ...base, tactic: 'fallback' }).sprinting).toBe(false);
    expect(botPace({ ...base, fleeing: true })).toEqual({ pace: BOT_PACE.sprint, sprinting: true });
  });
  it('walks a trail and a match patrol, and slows for the last of a careful hunt', () => {
    expect(botPace({ ...base, engaged: false, tactic: 'hunt', distance: 30 })).toEqual({ pace: BOT_PACE.walk, sprinting: false });
    expect(botPace({ ...base, engaged: false, tactic: 'hunt', distance: 8, tacticPace: .75 })).toEqual({ pace: .75, sprinting: false });
    expect(botPace({ ...base, engaged: false, tactic: 'patrol' }).pace).toBe(BOT_PACE.walk);
    expect(botPace({ ...base, engaged: false, tactic: 'search', tacticPace: .75 }).pace).toBe(.75);
  });
  it('a rusher sprints at an enemy in view that is well beyond where it likes to fight, and nobody else does', () => {
    expect(botPace({ ...base, tactic: 'push', rusher: true, distance: 30 }).sprinting).toBe(true);
    expect(botPace({ ...base, tactic: 'push', rusher: true, distance: 12 }).sprinting).toBe(false);
    expect(botPace({ ...base, tactic: 'push', distance: 30 }).sprinting).toBe(false);
  });
  it('a bot with ground to keep walks its beat as it always did, and one on an objective keeps its fighting pace', () => {
    expect(botPace({ ...base, engaged: false, tactic: 'patrol', posted: true }).pace).toBe(1);
    expect(botPace({ ...base, engaged: false, tactic: 'push', committed: true })).toEqual({ pace: 1, sprinting: false });
    expect(botPace({ ...base, fleeing: true, committed: true })).toEqual({ pace: 1, sprinting: false });
  });
});

describe('lying down', () => {
  it('a marksman lies down at long range and kneels nearer; anyone else lies down only far off, and only sometimes', () => {
    expect(chooseBotFightMove(createBotFooting(), { ...open, distance: 50, marksman: true }, rolls(.9, .9, 0))).toBe('prone');
    expect(chooseBotFightMove(createBotFooting(), { ...open, distance: 28, marksman: true }, rolls(.9, .9, 0))).toBe('crouch');
    expect(chooseBotFightMove(createBotFooting(), { ...open, distance: 60 }, rolls(.1, .9, 0))).toBe('prone');
    expect(chooseBotFightMove(createBotFooting(), { ...open, distance: 60 }, rolls(.3, .9, 0))).toBe('crouch');
    expect(chooseBotFightMove(createBotFooting(), { ...open, distance: 40 }, rolls(.1, .9, 0))).toBe('crouch');
  });
  it('stays down for seconds at a time, and does not bob up to kneel while the range holds', () => {
    const footing = createBotFooting();
    chooseBotFightMove(footing, { ...open, distance: 60 }, rolls(.1, .9, 0));
    expect(footing.changeIn).toBeGreaterThanOrEqual(BOT_MOVES.prone[0]);
    expect(chooseBotFightMove(footing, { ...open, distance: 60 }, rolls(.3, .9, 0))).toBe('prone');
    expect(chooseBotFightMove(footing, { ...open, distance: 20 }, rolls(.3, .9, 0))).not.toBe('prone');
  });
  it('crawls at the share of its pace a player’s crawl is of theirs', () => {
    expect(BOT_PACE.crawl).toBeCloseTo(INFANTRY_SPEED.prone / INFANTRY_SPEED.aim);
    expect(BOT_PACE.crawl).toBeLessThan(.5);
  });
});
