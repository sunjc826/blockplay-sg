import { describe, expect, it } from 'vitest';
import { BOT_LOBBY, BOT_RATING, BOT_TALENTS, botRating, castBotLobby } from './bot-talent';
import { DEFAULT_BOT_LOBBY, normalizeBotLobby } from './bot-lobby-setting';

const rolls = Array.from({ length: 4000 }, (_, i) => (i + .5) / 4000);
const lobby = (roll: number, change: Partial<typeof DEFAULT_BOT_LOBBY> = {}) => ({ ...DEFAULT_BOT_LOBBY, ...change, roll });
const count = (cast: ReturnType<typeof castBotLobby>) => { const all = [...cast.values()]; return { stars: all.filter(c => c.talent.level > 0), duds: all.filter(c => c.talent.level === 0) }; };

describe('the odd bot out', () => {
  it('leaves everybody ordinary without a lobby, or in a match too small to have an odd one out', () => {
    expect(castBotLobby(undefined, 16).size).toBe(0);
    expect(castBotLobby(lobby(Number.NaN), 16).size).toBe(0);
    for (const roll of rolls.slice(0, 200)) expect(castBotLobby(lobby(roll, { star: 1, dud: 1 }), BOT_LOBBY.fewest - 1).size).toBe(0);
  });
  it('gives the same cast for the same lobby', () => {
    for (const roll of rolls.slice(0, 200)) expect([...castBotLobby(lobby(roll), 8)]).toEqual([...castBotLobby(lobby(roll), 8)]);
  });
  it('by default has a star in about four matches in ten, a dud likewise, and never two of either', () => {
    let stars = 0, duds = 0;
    const levels = [0, 0, 0, 0];
    for (const roll of rolls) {
      const cast = castBotLobby(lobby(roll), 8), found = count(cast);
      expect(found.stars.length).toBeLessThanOrEqual(1); expect(found.duds.length).toBeLessThanOrEqual(1);
      for (const [index, c] of cast) { expect(index).toBeGreaterThanOrEqual(0); expect(index).toBeLessThan(8); expect(c.talent.names).toContain(c.name); levels[c.talent.level]++; }
      stars += found.stars.length; duds += found.duds.length;
    }
    expect(stars / rolls.length).toBeGreaterThan(.34); expect(stars / rolls.length).toBeLessThan(.46);
    expect(duds / rolls.length).toBeGreaterThan(.34); expect(duds / rolls.length).toBeLessThan(.46);
    // The top level is the rare one.
    expect(levels[1]).toBeGreaterThan(levels[2]); expect(levels[2]).toBeGreaterThan(levels[3]); expect(levels[3]).toBeGreaterThan(0);
  });
  it('follows the settings: how many, how often and how good', () => {
    for (const roll of rolls.slice(0, 400)) {
      expect(castBotLobby(lobby(roll, { stars: 0, duds: 0, star: 1, dud: 1 }), 16).size).toBe(0);
      expect(castBotLobby(lobby(roll, { star: 0, dud: 0, stars: 4, duds: 4 }), 16).size).toBe(0);
      const full = count(castBotLobby(lobby(roll, { star: 1, dud: 1, stars: 3, duds: 2 }), 16));
      expect([full.stars.length, full.duds.length]).toEqual([3, 2]);
      // Two of a sort go by different names while there are names to go round.
      expect(new Set(full.duds.map(c => c.name)).size).toBe(2);
      for (const top of [1, 2] as const) for (const c of count(castBotLobby(lobby(roll, { star: 1, stars: 4, top }), 16)).stars) expect(c.talent.level).toBeLessThanOrEqual(top);
      // However many are asked for, half the match at least stays ordinary.
      expect(castBotLobby(lobby(roll, { star: 1, dud: 1, stars: 4, duds: 4 }), 4).size).toBeLessThanOrEqual(2);
    }
  });
  it('makes each level of star quicker, steadier and sharper-eyed than the one below, and a dud worse than ordinary', () => {
    const [dud, ...stars] = BOT_TALENTS;
    expect(dud.reaction).toBeGreaterThan(1); expect(dud.aim).toBeGreaterThan(1); expect(dud.notice).toBeLessThan(1);
    let before = { reaction: 1, aim: 1, notice: 1, lead: 0 };
    for (const star of stars) {
      expect(star.reaction).toBeLessThan(before.reaction); expect(star.aim).toBeLessThan(before.aim);
      expect(star.notice).toBeGreaterThan(before.notice); expect(star.lead).toBeGreaterThan(before.lead);
      before = star;
    }
    expect(new Set(BOT_TALENTS.flatMap(t => t.names)).size).toBe(BOT_TALENTS.flatMap(t => t.names).length);
  });
  it('rates a bot by its rank and by whether it is a star or a dud', () => {
    expect(botRating(2, undefined)).toBe(BOT_RATING.base);
    expect(botRating(undefined, undefined)).toBe(BOT_RATING.base);
    expect(botRating(1, undefined)).toBeLessThan(botRating(2, undefined));
    expect(botRating(3, undefined)).toBeGreaterThan(botRating(2, undefined));
    // Every star outrates every ordinary bot, each level the one below, and a dud is under them all.
    expect(botRating(BOT_TALENTS[1].grade, 1)).toBeGreaterThan(botRating(3, undefined));
    expect(botRating(3, 3)).toBeGreaterThan(botRating(3, 2));
    expect(botRating(1, 0)).toBeLessThan(botRating(1, undefined));
  });
  it('makes usable settings of whatever was saved', () => {
    expect(normalizeBotLobby(undefined)).toEqual(DEFAULT_BOT_LOBBY);
    expect(normalizeBotLobby({ star: 7, dud: -1, stars: 99, duds: 1.6, top: 0 })).toEqual({ star: 1, dud: 0, stars: 4, duds: 2, top: 1 });
    expect(normalizeBotLobby({ star: 'often', top: 2 })).toEqual({ ...DEFAULT_BOT_LOBBY, top: 2 });
  });
});
