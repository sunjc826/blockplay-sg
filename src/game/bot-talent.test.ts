import { describe, expect, it } from 'vitest';
import { BOT_LOBBY, BOT_RATING, BOT_TALENTS, botPrefix, botRating, botTitle, castBotLobby } from './bot-talent';
import { BOT_LOBBY_LIMITS, DEFAULT_BOT_LOBBY, DEFAULT_BOT_SIDE, normalizeBotLobby, type BotSideSettings } from './bot-lobby-setting';

const rolls = Array.from({ length: 4000 }, (_, i) => (i + .5) / 4000);
const NONE = { stars: 0, duds: 0 };
/** A lobby with the same change made to both sides, or one to each. */
const lobby = (roll: number, enemy: Partial<BotSideSettings> = {}, friendly: Partial<BotSideSettings> = enemy) => ({ enemy: { ...DEFAULT_BOT_SIDE, ...enemy }, friendly: { ...DEFAULT_BOT_SIDE, ...friendly }, roll });
const ffa = (bots: number) => ({ friendly: 0, enemy: bots }), teams = (size: number) => ({ friendly: size, enemy: size });
const count = (cast: ReturnType<typeof castBotLobby>) => { const all = [...cast.values()]; return { stars: all.filter(c => c.talent.level > 0), duds: all.filter(c => c.talent.level === 0) }; };

describe('the odd bot out', () => {
  it('leaves everybody ordinary without a lobby, or in a match too small to have an odd one out', () => {
    expect(castBotLobby(undefined, ffa(16)).size).toBe(0);
    expect(castBotLobby(lobby(Number.NaN), ffa(16)).size).toBe(0);
    for (const roll of rolls.slice(0, 200)) expect(castBotLobby(lobby(roll, { star: 1, dud: 1 }), ffa(BOT_LOBBY.fewest - 1)).size).toBe(0);
  });
  it('gives the same cast for the same lobby', () => {
    for (const roll of rolls.slice(0, 200)) expect([...castBotLobby(lobby(roll), teams(4))]).toEqual([...castBotLobby(lobby(roll), teams(4))]);
  });
  it('by default has a star among the enemy in about four matches in ten, a dud likewise, never two of either, and none above a master', () => {
    let stars = 0, duds = 0;
    const levels = BOT_TALENTS.map(() => 0);
    for (const roll of rolls) {
      const cast = castBotLobby(lobby(roll), ffa(8)), found = count(cast);
      expect(found.stars.length).toBeLessThanOrEqual(1); expect(found.duds.length).toBeLessThanOrEqual(1);
      for (const [index, c] of cast) { expect(index).toBeGreaterThanOrEqual(0); expect(index).toBeLessThan(8); expect(c.talent.names).toContain(c.name); levels[c.talent.level]++; }
      stars += found.stars.length; duds += found.duds.length;
    }
    expect(stars / rolls.length).toBeGreaterThan(.34); expect(stars / rolls.length).toBeLessThan(.46);
    expect(duds / rolls.length).toBeGreaterThan(.34); expect(duds / rolls.length).toBeLessThan(.46);
    // The higher of the levels allowed is the rarer, and the top two have to be asked for.
    expect(levels[1]).toBeGreaterThan(levels[2]); expect(levels[2]).toBeGreaterThan(levels[3]); expect(levels[3]).toBeGreaterThan(0);
    expect(levels[4] + levels[5]).toBe(0);
  });
  it('follows the settings: how many, how often and between which levels', () => {
    const seen = new Set<number>();
    for (const roll of rolls.slice(0, 400)) {
      expect(castBotLobby(lobby(roll, { ...NONE, star: 1, dud: 1 }), ffa(16)).size).toBe(0);
      expect(castBotLobby(lobby(roll, { star: 0, dud: 0, stars: 4, duds: 4 }), ffa(16)).size).toBe(0);
      const full = count(castBotLobby(lobby(roll, { star: 1, dud: 1, stars: 3, duds: 2 }), ffa(16)));
      expect([full.stars.length, full.duds.length]).toEqual([3, 2]);
      // Nobody shares a name, on one side or across the two: there are two duds to a match at most.
      expect(new Set(full.duds.map(c => c.name)).size).toBe(2);
      const crowd = [...castBotLobby(lobby(roll, { star: 1, dud: 1, stars: 4, duds: 4, from: 1, to: 2 }), teams(8)).values()];
      expect(new Set(crowd.map(c => c.name)).size).toBe(crowd.length);
      expect(crowd.filter(c => c.talent.level === 0).length).toBe(2); expect(crowd.filter(c => c.talent.level > 0).length).toBe(4);
      for (const c of count(castBotLobby(lobby(roll, { star: 1, stars: 4, from: 2, to: 4 }), ffa(16))).stars) { expect(c.talent.level).toBeGreaterThanOrEqual(2); expect(c.talent.level).toBeLessThanOrEqual(4); seen.add(c.talent.level); }
      // A range of one level is always that level: a world champion every match, if that is what is asked for.
      expect(count(castBotLobby(lobby(roll, { star: 1, stars: 1, duds: 0, from: 5, to: 5 }), ffa(8))).stars.map(c => [c.talent.title, c.talent.rating])).toEqual([['World champion', 3000]]);
      // However many are asked for, half of a side at least stays ordinary.
      expect(castBotLobby(lobby(roll, { star: 1, dud: 1, stars: 4, duds: 4 }), ffa(4)).size).toBeLessThanOrEqual(2);
    }
    expect([...seen].sort()).toEqual([2, 3, 4]);
  });
  it('casts each side by its own settings: the first bots signed up are the friendly side', () => {
    for (const roll of rolls.slice(0, 400)) {
      const ours = castBotLobby(lobby(roll, NONE, { star: 1, dud: 1, stars: 2, duds: 1, from: 4, to: 5 }), teams(8));
      expect(ours.size).toBe(3); for (const index of ours.keys()) expect(index).toBeLessThan(8);
      const theirs = castBotLobby(lobby(roll, { star: 1, dud: 1, stars: 2, duds: 1 }, NONE), teams(8));
      expect(theirs.size).toBe(3); for (const index of theirs.keys()) expect(index).toBeGreaterThanOrEqual(8);
      // In a free-for-all every bot is against the player, so the friendly settings touch nobody.
      expect(castBotLobby(lobby(roll, NONE, { star: 1, dud: 1, stars: 4, duds: 4 }), ffa(8)).size).toBe(0);
      const both = [...castBotLobby(lobby(roll, { star: 1, dud: 1, stars: 2, duds: 2 }), teams(4)).keys()];
      expect([both.filter(i => i < 4).length, both.filter(i => i >= 4).length]).toEqual([2, 2]);
    }
  });
  it('makes each level of star better than the one below in every way, none of them past a person, and a dud worse than ordinary', () => {
    const [dud, ...stars] = BOT_TALENTS;
    expect(stars.length).toBe(BOT_LOBBY_LIMITS.levels); expect(BOT_LOBBY.levels.length).toBe(stars.length);
    expect(dud.reaction).toBeGreaterThan(1); expect(dud.aim).toBeGreaterThan(1); expect(dud.notice).toBeLessThan(1); expect(dud.nerve).toBeGreaterThan(1);
    let before = { reaction: 1, aim: 1, notice: 1, lead: 0, head: 0, control: 1, moving: 1, nerve: 1, ears: 1, rating: 1100, level: 0 };
    for (const star of stars) {
      expect(star.level).toBe(before.level + 1); expect(star.rating).toBeGreaterThan(before.rating);
      expect(star.reaction).toBeLessThan(before.reaction); expect(star.aim).toBeLessThan(before.aim);
      expect(star.notice).toBeGreaterThan(before.notice); expect(star.lead).toBeGreaterThan(before.lead);
      for (const key of ['control', 'moving', 'nerve'] as const) expect(star[key]).toBeLessThanOrEqual(before[key]);
      expect(star.head).toBeGreaterThanOrEqual(before.head); expect(star.ears).toBeGreaterThanOrEqual(before.ears);
      // Still some error, some kick and some flinch: a very good player, not a machine.
      for (const key of ['reaction', 'aim', 'control', 'nerve'] as const) expect(star[key]).toBeGreaterThan(.1);
      expect(star.head).toBeLessThan(1);
      before = star;
    }
    expect(stars.map(s => s.rating)).toEqual([1600, 1800, 2000, 2500, 3000]);
    expect(new Set(BOT_TALENTS.flatMap(t => t.names)).size).toBe(BOT_TALENTS.flatMap(t => t.names).length);
  });
  it('rates an ordinary bot by its rank and a star or a dud by what it is', () => {
    expect(botRating(2, undefined)).toBe(BOT_RATING.base);
    expect(botRating(undefined, undefined)).toBe(BOT_RATING.base);
    expect(botRating(1, undefined)).toBeLessThan(botRating(2, undefined));
    expect(botRating(3, undefined)).toBeGreaterThan(botRating(2, undefined));
    expect(botRating(3, 1)).toBeGreaterThan(botRating(3, undefined));
    expect([1, 2, 3, 4, 5].map(level => botRating(3, level))).toEqual([1600, 1800, 2000, 2500, 3000]);
    expect(botRating(1, 0)).toBeLessThan(botRating(1, undefined));
    expect(botTitle(undefined)).toBeUndefined(); expect(botTitle(4)).toBe('Grandmaster'); expect(botTitle(0)).toBe('Dud');
  });
  it('puts a title of its own level before a star\'s name on each side, and leaves a dud and an ordinary bot their rank\'s', () => {
    const sergeant = { title: { forces: 'Sgt', opposition: 'Veteran' } }, stars = BOT_TALENTS.filter(t => t.level > 0);
    expect(stars.map(t => botPrefix(sergeant, t, 'opposition'))).toEqual(['Star', 'Ace', 'Master', 'GM', 'WC']);
    expect(stars.map(t => botPrefix(sergeant, t, 'forces'))).toEqual(['SSG', 'MSG', '2WO', '1WO', 'MWO']);
    expect(botPrefix(sergeant, BOT_TALENTS[0], 'forces')).toBe('Sgt'); expect(botPrefix(sergeant, undefined, 'opposition')).toBe('Veteran');
    // The label over a head holds twenty characters.
    for (const t of stars) for (const side of ['forces', 'opposition'] as const) for (const name of t.names) expect(`${t.prefix![side]} ${name}`.length).toBeLessThanOrEqual(20);
  });
  it('makes usable settings of whatever was saved', () => {
    expect(normalizeBotLobby(undefined)).toEqual(DEFAULT_BOT_LOBBY);
    expect(normalizeBotLobby({ enemy: { star: 7, dud: -1, stars: 99, duds: 1.6, from: 0, to: 9 } }).enemy).toEqual({ star: 1, dud: 0, stars: 4, duds: 2, from: 1, to: 5 });
    // A range given the wrong way round is read the right way round.
    expect(normalizeBotLobby({ friendly: { star: 'often', from: 4, to: 2 } }).friendly).toEqual({ ...DEFAULT_BOT_SIDE, from: 2, to: 4 });
    // The settings of the first version, which had one set for everybody, are not mistaken for these.
    expect(normalizeBotLobby({ star: 1, stars: 4, top: 3 })).toEqual(DEFAULT_BOT_LOBBY);
  });
});
