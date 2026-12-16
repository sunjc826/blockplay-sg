import { describe, expect, it } from 'vitest';
import { BOT_COVER, advanceBotCoverStance, botCoverPost, coverSpotAt, createBotCoverField, createBotCoverStance, rankBotCover, type BotCoverSpot } from './bot-cover';

const always = (value: number) => () => value;
const wall = { minX: 10, maxX: 11, minZ: -5, maxZ: 5 };
const low = { ...wall, maxY: 1.1 };

describe('cover spots', () => {
  it('finds the solid thing beside a spot, which way it is, and whether it can be fired over', () => {
    expect(coverSpotAt(9.5, 0, 0, [wall])).toMatchObject({ nx: 1, nz: 0, low: false });
    expect(coverSpotAt(9.5, 0, 0, [low])).toMatchObject({ nx: 1, nz: 0, low: true });
    expect(coverSpotAt(11.5, 0, 0, [low])).toMatchObject({ nx: -1, nz: 0, low: true });
  });
  it('ignores a kerb, open ground, water and something that starts overhead', () => {
    expect(coverSpotAt(9.5, 0, 0, [{ ...wall, maxY: .5 }])).toBeUndefined();
    expect(coverSpotAt(5, 0, 0, [wall])).toBeUndefined();
    expect(coverSpotAt(9.5, 0, 0, [{ ...wall, water: true }])).toBeUndefined();
    expect(coverSpotAt(9.5, 0, 0, [{ ...wall, minY: 2.4 }])).toBeUndefined();
  });
  it('measures height from the ground the spot stands on', () => {
    expect(coverSpotAt(9.5, 0, 2, [{ ...wall, maxY: 3.1 }])).toMatchObject({ low: true, y: 2 });
    expect(coverSpotAt(9.5, 0, 2, [{ ...wall, maxY: 2.5 }])).toBeUndefined();
  });
});

describe('cover field', () => {
  it('works a cell out once, on a chequerboard, and only where a body fits', () => {
    let looked = 0;
    const field = createBotCoverField(() => { looked++; return [wall]; }, () => 0, (x) => x < 10);
    const first = field.near(9, 1, 6);
    expect(first.length).toBeGreaterThan(0);
    expect(first.every(s => s.nx === 1 && s.x < 10)).toBe(true);
    const cells = new Set(first.map(s => `${Math.floor(s.x / BOT_COVER.grid) + Math.floor(s.z / BOT_COVER.grid)}`));
    expect([...cells].every(sum => Number(sum) % 2 === 0)).toBe(true);
    const before = looked;
    expect(field.near(9, 1, 6)).toEqual(first);
    expect(looked).toBe(before);
    field.reset();
    field.near(9, 1, 6);
    expect(looked).toBeGreaterThan(before);
  });
});

describe('choosing cover', () => {
  const spot = (x: number, z: number, more: Partial<BotCoverSpot> = {}): BotCoverSpot => ({ x, z, y: 0, nx: 1, nz: 0, low: true, ...more });
  const seeker = { id: 'me', x: 0, z: 0, y: 0 }, threat = { x: 40, z: 0 };
  it('takes the nearer of two alike, and one that faces the threat over one side-on to it', () => {
    expect(rankBotCover([spot(8, 0), spot(3, 0)], seeker, threat, [], 15, always(0))[0]).toMatchObject({ x: 3 });
    expect(rankBotCover([spot(3, 0, { nx: 0, nz: 1 }), spot(4, 0)], seeker, threat, [], 15, always(0)).map(s => s.x)).toEqual([4]);
  });
  it('leaves out what is taken, too far, on another level, or too near the threat', () => {
    const ranked = rankBotCover([spot(3, 0, { owner: 'other' }), spot(20, 0), spot(4, 0, { y: 3 }), spot(36, 0), spot(5, 0, { owner: 'me' })], { ...seeker }, threat, [], 15, always(0));
    expect(ranked.map(s => s.x)).toEqual([5]);
  });
  it('prefers a spot no friend is crowding, and a marksman one well back', () => {
    expect(rankBotCover([spot(3, 0), spot(6, 0)], seeker, threat, [{ x: 3.5, z: 0 }], 15, always(0))[0]).toMatchObject({ x: 6 });
    expect(rankBotCover([spot(-2, 0), spot(18, 0)], { ...seeker, prefers: 'far' }, threat, [], 30, always(0))[0]).toMatchObject({ x: -2 });
  });
  it('hands back only a shortlist', () => {
    const many = Array.from({ length: 20 }, (_, i) => spot(i * .5, 0));
    expect(rankBotCover(many, seeker, threat, [], 15, always(0))).toHaveLength(BOT_COVER.shortlist);
  });
});

describe('at cover', () => {
  it('goes out to fire and comes back, and stays down when it must', () => {
    const stance = createBotCoverStance(always(0));
    expect(stance.peeking).toBe(false);
    advanceBotCoverStance(stance, 1, false, always(0));
    expect(stance.peeking).toBe(true);
    expect(stance.changeIn).toBeCloseTo(BOT_COVER.peek[0]);
    advanceBotCoverStance(stance, .2, true, always(0));
    expect(stance.peeking).toBe(false);
    advanceBotCoverStance(stance, 5, true, always(0));
    expect(stance.peeking).toBe(false);
    advanceBotCoverStance(stance, 5, false, always(0));
    expect(stance.peeking).toBe(true);
  });
  it('crouches behind low cover and stands to fire over it', () => {
    const spot = { x: 0, z: 0, y: 0, nx: 1, nz: 0, low: true };
    expect(botCoverPost(spot, { peeking: false, changeIn: 1, side: 1 })).toEqual({ x: 0, z: 0, crouched: true });
    expect(botCoverPost(spot, { peeking: true, changeIn: 1, side: 1 })).toEqual({ x: 0, z: 0, crouched: false });
  });
  it('steps out along a wall to fire round it, either way', () => {
    const spot = { x: 0, z: 0, y: 0, nx: 1, nz: 0, low: false };
    expect(botCoverPost(spot, { peeking: false, changeIn: 1, side: 1 })).toEqual({ x: 0, z: 0, crouched: false });
    expect(botCoverPost(spot, { peeking: true, changeIn: 1, side: 1 })).toMatchObject({ x: 0, z: BOT_COVER.step });
    expect(botCoverPost(spot, { peeking: true, changeIn: 1, side: -1 })).toMatchObject({ x: 0, z: -BOT_COVER.step });
  });
});
