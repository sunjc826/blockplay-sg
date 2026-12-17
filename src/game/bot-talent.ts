/**
 * The odd soldier who is better or worse than the rest, whatever job it is
 * doing. Nearly every bot is ordinary: its role says what it does and its
 * rank, drawn afresh each life, what it was issued, and that is all there is
 * to know about it. Now and then a match has one who goes by a name of its
 * own: a star, at one of three levels, or a dud. The name stays with it all
 * match, so it can be learned and looked out for. A star is a star with a
 * rifle, a machine gun or a scope. See docs/BOT-AI-PLAN.md, "Talent".
 */
import { normalizeBotLobby, type BotLobbySettings } from './bot-lobby-setting';

export interface BotTalent {
  /** 0 for a dud, 1 to 3 for a star. */
  level: 0 | 1 | 2 | 3;
  /** Multiplier on the seconds between first sight of a target and the first shot. */
  reaction: number;
  /** Multiplier on aim error. */
  aim: number;
  /** Multiplier on how fast it makes out what is in front of it. */
  notice: number;
  /** Added to its rank's share of a moving target's travel it aims ahead by. */
  lead: number;
  /** The rank it holds every life, where the rest draw theirs: 1 recruit to 3 veteran. */
  grade: 1 | 2 | 3;
  /** The names soldiers of this sort go by. */
  names: readonly string[];
}
export const BOT_TALENTS: readonly BotTalent[] = [
  { level: 0, reaction: 1.4, aim: 1.5, notice: .7, lead: -.2, grade: 1, names: ['Sotong', 'Blur'] },
  { level: 1, reaction: .8, aim: .85, notice: 1.25, lead: .1, grade: 2, names: ['Kancil', 'Helang'] },
  { level: 2, reaction: .65, aim: .7, notice: 1.5, lead: .2, grade: 3, names: ['Harimau', 'Buaya'] },
  { level: 3, reaction: .5, aim: .55, notice: 2, lead: .3, grade: 3, names: ['Garuda', 'Naga'] },
];
export const BOT_LOBBY = {
  /** Of the stars, the share at each level, first to third, when all three are allowed. */
  levels: [.5, .33, .17],
  /** A match with fewer bots than this has neither: one in three being a star is not an odd one out. */
  fewest: 4,
  /** At most this share of a match's bots are out of the ordinary, whatever is asked for. */
  share: .5,
} as const;

/**
 * What a match is told about its odd bots: `roll`, a number the game draws
 * once for the match, 0 to 1, and the player's settings (bot-lobby-setting).
 */
export interface BotLobby extends BotLobbySettings { roll: number }

export interface BotCasting { name: string; talent: BotTalent }
/**
 * Who in a match of `bots` bots is out of the ordinary, by the order they are
 * signed up in. Each of the `stars` places for a star is filled with chance
 * `star`, at a level no higher than `top`; each of the `duds` places with
 * chance `dud`. The same lobby always gives the same cast, and it is settled
 * before the match starts: the bots a match starts with are the bots it ends
 * with. Without a lobby everybody is ordinary.
 */
export function castBotLobby(lobby: Readonly<BotLobby> | undefined, bots: number): Map<number, BotCasting> {
  const cast = new Map<number, BotCasting>();
  if (!lobby || !Number.isFinite(lobby.roll) || !Number.isInteger(bots) || bots < BOT_LOBBY.fewest) return cast;
  const { star, dud, stars, duds, top } = normalizeBotLobby(lobby), room = Math.floor(bots * BOT_LOBBY.share);
  let seed = Math.floor(Math.max(0, Math.min(1, lobby.roll)) * 4294967295) >>> 0;
  const next = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  // The low bits of this kind of stream are poor: a few turns before anything is read off it.
  for (let i = 0; i < 4; i++) next();
  const used = new Set<string>();
  const place = (talent: BotTalent) => {
    let index = Math.floor(next() * bots);
    while (cast.has(index)) index = (index + 1) % bots;
    // Two of a sort in one match go by different names while there are names left.
    const free = talent.names.filter(name => !used.has(name)), from = free.length ? free : talent.names, name = from[Math.floor(next() * from.length)];
    used.add(name); cast.set(index, { name, talent });
  };
  const levels = BOT_LOBBY.levels.slice(0, top), all = levels.reduce((sum, share) => sum + share, 0);
  for (let i = 0; i < stars && cast.size < room; i++) {
    if (next() >= star) continue;
    let pick = next() * all, level = 0;
    while (level < levels.length - 1 && (pick -= levels[level]) >= 0) level++;
    place(BOT_TALENTS[level + 1]);
  }
  for (let i = 0; i < duds && cast.size < room; i++) if (next() < dud) place(BOT_TALENTS[0]);
  return cast;
}

/**
 * A bot's rating, as a chess player's: a number that says how good it is, to
 * show on the scoreboard. It is not kept or earned; it is read straight off
 * the two things that make one bot better than another whatever its role, its
 * rank (1 recruit to 3 veteran) and whether it is a star or a dud.
 */
export const BOT_RATING = { base: 1000, rank: [-100, 0, 100], talent: [-250, 200, 350, 500] } as const;
export function botRating(rank: number | undefined, talent: number | undefined): number {
  return BOT_RATING.base + (BOT_RATING.rank[(rank ?? 2) - 1] ?? 0) + (talent === undefined ? 0 : BOT_RATING.talent[talent] ?? 0);
}
