/**
 * The odd soldier who is better or worse than the rest, whatever job it is
 * doing. Nearly every bot is ordinary: its role says what it does and its
 * rank what it was issued, and that is all there is to know about it. Now and
 * then a match has one who goes by a name of its own: a star, at one of five
 * levels from a good shot to a world champion, or a dud. The name stays with
 * it all match, so it can be learned and looked out for. A star is a star
 * with a rifle, a machine gun or a scope.
 *
 * A star has nothing a player has not. The lower levels are quicker and
 * steadier; the upper ones are no quicker than a very good human and win by
 * what they do with it: the head, a held burst, a steady aim on the move, a
 * cool head under fire, sharp ears. See docs/BOT-AI-PLAN.md, "Talent".
 */
import type { ArenaSide } from './arena-factions';
import { BOT_LOBBY_LIMITS, normalizeBotLobby, type BotLobbySettings, type BotSideSettings } from './bot-lobby-setting';

export interface BotTalent {
  /** 0 for a dud, 1 to 5 for a star. */
  level: number;
  /** What it is called on the scoreboard, and the rating shown beside its name. */
  title: string; rating: number;
  /**
   * Before a star's name on its label and in the feed, in place of its rank's title: every star holds the top rank,
   * so the rank's title would say the same of all five. Forces go on up the SAF ladder past the sergeants. Short
   * enough to fit the label with the longest name. A dud has none and goes by its rank like anybody else.
   */
  prefix?: Readonly<Record<ArenaSide, string>>;
  /** Multiplier on the seconds between first sight of a target and the first shot. */
  reaction: number;
  /** Multiplier on aim error. */
  aim: number;
  /** Multiplier on how fast it makes out what is in front of it. */
  notice: number;
  /** Added to its rank's share of a moving target's travel it aims ahead by. */
  lead: number;
  /** The rank it holds all match: 1 recruit to 3 veteran. */
  grade: 1 | 2 | 3;
  /** Chance that a burst is aimed at the head and not the chest. */
  head: number;
  /** Share of its weapon's recoil that opens its aim through a burst, and of its own movement that spoils it. */
  control: number; moving: number;
  /** Share of the usual suppression and flinch it suffers when shot at and hit. */
  nerve: number;
  /** Multiplier on how far off it hears footsteps. */
  ears: number;
  /** Shoots at a player without waiting its turn among the others shooting at them. */
  eager: boolean;
  /** The names soldiers of this sort go by. */
  names: readonly string[];
}
const ORDINARY = { head: 0, control: 1, moving: 1, nerve: 1, ears: 1, eager: false } as const;
export const BOT_TALENTS: readonly BotTalent[] = [
  { ...ORDINARY, level: 0, title: 'Dud', rating: 750, reaction: 1.4, aim: 1.5, notice: .7, lead: -.2, grade: 1, nerve: 1.5, names: ['Sotong', 'Blur'] },
  { ...ORDINARY, level: 1, title: 'Star', prefix: { forces: 'SSG', opposition: 'Star' }, rating: 1600, reaction: .7, aim: .7, notice: 1.5, lead: .15, grade: 3, names: ['Kancil', 'Helang'] },
  { ...ORDINARY, level: 2, title: 'Ace', prefix: { forces: 'MSG', opposition: 'Ace' }, rating: 1800, reaction: .55, aim: .55, notice: 2, lead: .2, grade: 3, control: .8, moving: .8, names: ['Harimau', 'Buaya'] },
  { ...ORDINARY, level: 3, title: 'Master', prefix: { forces: '2WO', opposition: 'Master' }, rating: 2000, reaction: .45, aim: .45, notice: 2.3, lead: .25, grade: 3, head: .3, control: .6, moving: .6, nerve: .75, names: ['Garuda', 'Naga'] },
  { ...ORDINARY, level: 4, title: 'Grandmaster', prefix: { forces: '1WO', opposition: 'GM' }, rating: 2500, reaction: .4, aim: .4, notice: 2.6, lead: .3, grade: 3, head: .5, control: .45, moving: .35, nerve: .45, ears: 1.5, eager: true, names: ['Rajawali', 'Singa'] },
  { ...ORDINARY, level: 5, title: 'World champion', prefix: { forces: 'MWO', opposition: 'WC' }, rating: 3000, reaction: .35, aim: .35, notice: 3, lead: .35, grade: 3, head: .7, control: .3, moving: .15, nerve: .2, ears: 2, eager: true, names: ['Badang', 'Mahaguru'] },
];
export const BOT_LOBBY = {
  /** How common each level of star is beside the others, first to fifth, among the levels allowed. */
  levels: [.4, .27, .18, .1, .05],
  /** A match with fewer bots than this has neither: one in three being a star is not an odd one out. */
  fewest: 4,
  /** At most this share of a side's bots are out of the ordinary, whatever is asked for. */
  share: .5,
  /** A bot sore at the player takes a place on the other side with chance `come` plus `comes` of how sore it is. */
  come: .35, comes: .6,
} as const;

/**
 * What a match is told about its odd bots: `roll`, a number the game draws
 * once for the match, 0 to 1, and the player's settings (bot-lobby-setting).
 * `sore` is who the bots are sore at from matches before, the player `by`,
 * and how much, 0 to 1, by name (bot-memory).
 */
export interface BotLobby extends BotLobbySettings { roll: number; sore?: { by: string; bots: Readonly<Record<string, number>> } }

/**
 * The settings for a match whose named bots are all on the player's side: those the other side was to have come over,
 * so as many are looked for as both sides were asked for together, each as likely as before, at the levels asked for
 * wherever stars were. With nobody asked for on either, nobody comes.
 */
export function togetherLobby(settings: BotLobbySettings): BotLobbySettings {
  const { enemy, friendly } = normalizeBotLobby(settings), sides = [friendly, enemy];
  const starred = sides.filter(s => s.stars > 0 && s.star > 0), ranged = starred.length ? starred : sides;
  const places = (most: 'stars' | 'duds') => sides.reduce((sum, s) => sum + s[most], 0);
  const chance = (most: 'stars' | 'duds', of: 'star' | 'dud') => sides.reduce((sum, s) => sum + s[most] * s[of], 0) / Math.max(1, places(most));
  const both: BotSideSettings = { stars: places('stars'), star: chance('stars', 'star'), duds: places('duds'), dud: chance('duds', 'dud'),
    from: Math.min(...ranged.map(s => s.from)), to: Math.max(...ranged.map(s => s.to)) };
  return { friendly: both, enemy };
}

export interface BotCasting { name: string; talent: BotTalent }
/**
 * Who in a match is out of the ordinary, by the order they are signed up in:
 * the first `friendly` bots are the host's own side, the next `enemy` the
 * other. On each side, each of the `stars` places for a star is filled with
 * chance `star`, at a level between `from` and `to`; each of the `duds`
 * places with chance `dud`. The same lobby always gives the same cast, and it
 * is settled before the match starts: the bots a match starts with are the
 * bots it ends with. Without a lobby everybody is ordinary.
 *
 * One who is sore at the player is likelier to be given a place it could
 * have had anyway, on the other side: never a place more than the settings
 * allow, nor a level they rule out. It does not turn up on the player's own.
 */
export function castBotLobby(lobby: Readonly<BotLobby> | undefined, bots: { friendly: number; enemy: number }): Map<number, BotCasting> {
  const cast = new Map<number, BotCasting>(), { friendly, enemy } = bots;
  if (!lobby || !Number.isFinite(lobby.roll) || !Number.isInteger(friendly) || !Number.isInteger(enemy) || friendly < 0 || enemy < 0 || friendly + enemy < BOT_LOBBY.fewest) return cast;
  const settings = normalizeBotLobby(lobby);
  let seed = Math.floor(Math.max(0, Math.min(1, lobby.roll)) * 4294967295) >>> 0;
  const next = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  // The low bits of this kind of stream are poor: a few turns before anything is read off it.
  for (let i = 0; i < 4; i++) next();
  const used = new Set<string>();
  // The sorest first. Those the other side has no place for are cast like anybody else.
  const foes = settings.enemy, callers = Object.entries(lobby.sore?.bots ?? {}).filter(([, sore]) => sore > 0).sort((a, b) => b[1] - a[1]).flatMap(([name, sore]) => {
    const talent = BOT_TALENTS.find(t => t.names.includes(name));
    return talent && (talent.level ? foes.star > 0 && foes.stars > 0 && talent.level >= foes.from && talent.level <= foes.to : foes.dud > 0 && foes.duds > 0) ? [{ name, talent, sore }] : [];
  });
  for (const [side, first, size] of [['friendly', 0, friendly], ['enemy', friendly, enemy]] as const) {
    const { star, dud, stars, duds, from, to } = settings[side], room = Math.floor(size * BOT_LOBBY.share);
    let placed = 0;
    // Nobody shares a name: each is one character all match. When a sort has no name left, nobody more of it is cast.
    const free = (talent: BotTalent) => talent.names.filter(name => !used.has(name) && (side === 'enemy' || !callers.some(caller => caller.name === name)));
    const place = (talent: BotTalent, wanted?: string) => {
      const names = wanted ? [wanted] : free(talent);
      if (!names.length) return;
      let index = first + Math.floor(next() * size);
      while (cast.has(index)) index = first + (index - first + 1) % size;
      const name = names[Math.floor(next() * names.length)];
      used.add(name); cast.set(index, { name, talent }); placed++;
    };
    /** Gives the place to a sore bot of this sort, if one comes. */
    const called = (stars: boolean) => {
      const caller = side === 'enemy' ? callers.find(c => c.talent.level > 0 === stars && !used.has(c.name)) : undefined;
      if (!caller || next() >= BOT_LOBBY.come + BOT_LOBBY.comes * Math.min(1, caller.sore)) return false;
      place(caller.talent, caller.name); return true;
    };
    const levels = BOT_LOBBY.levels.slice(from - 1, Math.min(to, BOT_LOBBY_LIMITS.levels)), all = levels.reduce((sum, weight) => sum + weight, 0);
    for (let i = 0; i < stars && placed < room; i++) {
      if (called(true) || next() >= star) continue;
      let pick = next() * all, level = 0;
      while (level < levels.length - 1 && (pick -= levels[level]) >= 0) level++;
      // The level drawn, or the nearest in the range that still has a name to go by.
      const choice = levels.map((_, l) => l).sort((x, y) => Math.abs(x - level) - Math.abs(y - level)).find(l => free(BOT_TALENTS[from + l]).length);
      if (choice !== undefined) place(BOT_TALENTS[from + choice]);
    }
    for (let i = 0; i < duds && placed < room; i++) if (!called(false) && next() < dud) place(BOT_TALENTS[0]);
  }
  return cast;
}

/**
 * A bot's rating, as a chess player's: a number that says how good it is, to
 * show on the scoreboard. It is a label, not kept or earned: an ordinary bot's
 * is read off its rank (1 recruit to 3 veteran), a star's or a dud's off
 * what it is.
 */
export const BOT_RATING = { base: 1000, rank: [-100, 0, 100] } as const;
export function botRating(rank: number | undefined, talent: number | undefined): number {
  return (talent === undefined ? undefined : BOT_TALENTS[talent]?.rating) ?? BOT_RATING.base + (BOT_RATING.rank[(rank ?? 2) - 1] ?? 0);
}
/** What a star or a dud is called, or nothing for an ordinary bot. */
export const botTitle = (talent: number | undefined) => talent === undefined ? undefined : BOT_TALENTS[talent]?.title;
/** The gold a star's marks are drawn in, on the label over its head and on its sleeve. */
export const STAR_GOLD = '#f2d78d';
/** What goes before a bot's name: a star's own prefix, else its rank's title. */
export const botPrefix = (rank: { title: Readonly<Record<ArenaSide, string>> }, talent: Pick<BotTalent, 'prefix'> | undefined, side: ArenaSide) => (talent?.prefix ?? rank.title)[side];
