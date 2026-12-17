import { describe, expect, it } from 'vitest';
import { BOT_SENSES, botCloseReaction, advanceBotGlance, botAttention, botAttentionOn, botHearsSteps, botStartle, createBotGlance } from './bot-senses';
import { spottingGain, type SpottingCandidate } from './bot-spotting';

const always = (value: number) => () => value;

describe('a bot’s eyes', () => {
  it('are sharp ahead, dim to the sides and blind behind, the same either way', () => {
    expect(botAttention(0)).toBe(1);
    expect(botAttention(BOT_SENSES.sharp)).toBe(1);
    expect(botAttention(BOT_SENSES.side)).toBeCloseTo(BOT_SENSES.dim);
    expect(botAttention(BOT_SENSES.behind)).toBeCloseTo(BOT_SENSES.edge);
    expect(botAttention(BOT_SENSES.behind + .01)).toBe(0);
    expect(botAttention(Math.PI)).toBe(0);
    expect(botAttention(-.7)).toBeCloseTo(botAttention(.7));
    expect(botAttention(.7)).toBeLessThan(1); expect(botAttention(.7)).toBeGreaterThan(BOT_SENSES.dim);
  });
  it('still notice someone at arm’s reach, and keep hold of the one being fought', () => {
    expect(botAttentionOn(Math.PI, 20, false)).toBe(0);
    expect(botAttentionOn(Math.PI, 2, false)).toBe(BOT_SENSES.closeAttention);
    expect(botAttentionOn(Math.PI, 20, true)).toBe(BOT_SENSES.trackingAttention);
    expect(botAttentionOn(0, 20, false)).toBe(1);
  });
  it('spot more slowly out of the corner of the eye, and not at all behind', () => {
    const target: SpottingCandidate = { id: 'a', life: 0, position: { x: 0, y: 0, z: 0 }, distance: 20, referenceRange: 65, speed: 0, stance: 'stand' };
    const ahead = spottingGain(target, 0, .1);
    expect(spottingGain({ ...target, attention: 1 }, 0, .1)).toBeCloseTo(ahead);
    expect(spottingGain({ ...target, attention: BOT_SENSES.dim }, 0, .1)).toBeCloseTo(ahead * BOT_SENSES.dim);
    expect(spottingGain({ ...target, attention: 0 }, 0, .1)).toBe(0);
  });
});

describe('a bot’s ears', () => {
  it('hear a run from further than a careful step, and nothing from someone crouched, still or floors away', () => {
    expect(botHearsSteps(10, 0, 9, false)).toBe(true);
    expect(botHearsSteps(12, 0, 9, false)).toBe(false);
    expect(botHearsSteps(4, 0, 3.2, false)).toBe(true);
    expect(botHearsSteps(8, 0, 3.2, false)).toBe(false);
    expect(botHearsSteps(4, 0, 2.7, true)).toBe(false);
    expect(botHearsSteps(2, 0, 0, false)).toBe(false);
    expect(botHearsSteps(4, 5, 9, false)).toBe(false);
  });
});

describe('surprise and looking about', () => {
  it('a shot from nowhere takes a third to half a second to sink in', () => {
    expect(botStartle(always(0))).toBeCloseTo(BOT_SENSES.startle[0]);
    expect(botStartle(always(.999))).toBeCloseTo(BOT_SENSES.startle[1], 2);
  });
  it('a walking bot looks to one side for a moment, then ahead again', () => {
    const glance = createBotGlance(always(0));
    expect(advanceBotGlance(glance, .5, always(0))).toBe(0);
    const turned = advanceBotGlance(glance, 1, always(0));
    expect(Math.abs(turned)).toBeCloseTo(BOT_SENSES.glance.turn[0]);
    expect(advanceBotGlance(glance, .2, always(0))).toBe(turned);
    expect(advanceBotGlance(glance, .3, always(0))).toBe(0);
  });
  it('takes in anyone across a room in front or to the side, but still not from behind', () => {
    expect(botAttentionOn(1.5, BOT_SENSES.near - 1, false)).toBe(BOT_SENSES.nearAttention);
    expect(botAttentionOn(1.5, BOT_SENSES.near + 1, false)).toBeLessThan(.2);
    expect(botAttentionOn(Math.PI, BOT_SENSES.near - 1, false)).toBe(0);
    expect(botAttentionOn(0, BOT_SENSES.near - 1, false)).toBe(1);
  });
  it('waits less before a first shot the nearer the target, and its whole wait at range', () => {
    const { from, to, share } = BOT_SENSES.quick;
    expect(botCloseReaction(from + 20)).toBe(1);
    expect(botCloseReaction(to)).toBeCloseTo(share);
    expect(botCloseReaction(0)).toBeCloseTo(share);
    const middle = botCloseReaction((from + to) / 2);
    expect(middle).toBeGreaterThan(share); expect(middle).toBeLessThan(1);
  });
});
