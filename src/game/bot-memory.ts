/**
 * What a named bot holds against a player: how sore it is, 0 to 1. It grows inside a match as the player kills it
 * again and again, faster when they rub it in, and it follows the bot out of the match, so that it comes for them next
 * time. There are four ways out: it gets even, it comes out ahead in a match, matches pass, or a week does.
 *
 * The match host works soreness out (arena-rules). This browser remembers what the bots hold against the player here,
 * beside the records (bot-records), and tells the next match it hosts. Nothing of it is sent to the server.
 * docs/TROPES.md, "Bots that remember you".
 */
import type { ArenaSnapshot } from './arena-rules';
import { NAMED_BOTS, namedBot } from './bot-records';

export interface BotGrudgeNature {
  /** Soreness added by a player's first kill of it, and by each more before it gets them back. */
  first: number; again: number;
  /** Added when the one it was killed by taunts it or crouches up and down over it. Less than nothing cheers it up. */
  rubbed: number;
  /** The share left once it has killed that player, and once they have told it that was a nice shot. */
  even: number; praised: number;
  /** The share it takes out of a match, and below what it has forgotten the whole thing. */
  carry: number; forgets: number;
  /** On The Pros: how it stands, in its own terms, and what would settle it. */
  mood: string; settles: string;
  /** What it types on meeting that player again, and on coming out ahead of them. */
  back: readonly string[]; square: readonly string[];
}
const NATURE = { first: 0, again: .25, rubbed: .2, even: .3, praised: .7, carry: .5, forgets: .15 };
export const BOT_GRUDGES: Readonly<Record<string, BotGrudgeNature>> = {
  Sotong: { ...NATURE, praised: 0, mood: 'Scared of you', settles: 'one “nice shot”',
    back: ['oh no {you} is here', '{you} please aim at somebody else', 'hi {you}... please be nice today'], square: ['{you} i did better than you today?? sorry', 'ok {you} not scared already. a bit only'] },
  Blur: { ...NATURE, first: .35, again: .35, rubbed: .4, even: 0, mood: 'Furious with you', settles: 'killing you once',
    back: ['{you} AGAIN?? today you die', 'eh {you} i remember you', '{you} last time was lag. today no lag'], square: ['{you} see? last time was lag', 'I WIN {you} already. ok bye'] },
  Kancil: { ...NATURE, mood: 'Planning something for you', settles: 'one good trick',
    back: ['hello {you}. watch your back ah', 'i thought of something for you, {you}', '{you} long time no see. well, you wont see'], square: ['{you} ok we are even', 'tricked you back, {you}. all good'] },
  Helang: { ...NATURE, rubbed: .1, mood: 'Has you in mind', settles: 'one clean shot',
    back: ['{you}. good.', '{you}. i was waiting.'], square: ['{you}. settled.', 'even, {you}.'] },
  Harimau: { ...NATURE, rubbed: .5, mood: 'Hunting you', settles: 'one kill that everybody hears about',
    back: ['{you}. you came back. mistake', 'nobody touch {you}. mine', '{you} run now, save me the time'], square: ['{you} remember this', 'everybody see that? {you} is finished with'] },
  Buaya: { ...NATURE, again: .15, rubbed: -.3, mood: 'A little hurt', settles: 'some attention',
    back: ['{you}, you never call', 'sayang, {you} is back. i was so sad'], square: ['{you}, all is forgiven', 'see {you}, i knew you missed me'] },
  Garuda: { ...NATURE, forgets: .3, mood: 'Ruffled, not that he would say so', settles: 'the next match',
    back: ['{you}. i had forgotten you. almost', '{you}, look up now and then'], square: ['{you}. order is restored', 'as expected, {you}'] },
  Naga: { ...NATURE, again: .15, rubbed: .05, forgets: .07, mood: 'Has not said anything about it', settles: 'time, and more of it than the others need',
    back: ['{you}.', '{you}. still here.'], square: ['{you}. done.'] },
  Rajawali: { ...NATURE, again: 0, rubbed: 0, mood: '', settles: '', back: [], square: [] },
  Singa: { ...NATURE, rubbed: .45, mood: 'Wounded, and wants an audience', settles: 'one good kill with people watching',
    back: ['ladies and gentlemen, {you} has returned. so have i', '{you}! the rematch the people wanted'], square: ['{you}, take your bow. i will take mine', 'and that, {you}, is how a story ends'] },
  Badang: { ...NATURE, rubbed: .1, mood: 'Wants another round', settles: 'winning one up close',
    back: ['{you}! again. front door, same as before', 'eh {you}, i trained'], square: ['good one {you}, now we are friends', '{you} kopi on me'] },
  // It takes one kill to have the teacher's full attention, and the bell to lose it.
  Mahaguru: { ...NATURE, first: .3, carry: 0, mood: 'Taking you seriously', settles: 'the end of the match', back: [], square: [] },
};

export const BOT_GRUDGE = {
  /** Seconds after a kill in which a taunt, or crouching over the body, is taken as meant for the one killed. */
  rubbing: 6,
  /** Standing up and down this many times, within this many metres of the body, is rubbing it in. */
  bobs: 4, over: 2,
  /** At most, how much nearer than they are the one it is sore at looks when it chooses whom to go for. */
  nearer: .5,
  /** Seconds between looks round for them while it is fighting somebody else. */
  look: 1,
  /** Days until it is all forgotten. */
  days: 7,
} as const;

const clamp = (value: number) => Math.max(0, Math.min(1, value));
export type GrudgeCause = 'first' | 'again' | 'rubbed' | 'even' | 'praised';
/** How sore a bot is after one more thing has happened between it and a player. */
export function soreAfter(name: string, sore: number, cause: GrudgeCause): number {
  const nature = BOT_GRUDGES[name];
  if (!nature) return 0;
  return clamp(cause === 'even' || cause === 'praised' ? sore * nature[cause] : sore + nature[cause]);
}
/** What is left of it once a match is over: nothing if the bot came out ahead of the player, or has forgotten. */
export function soreAfterMatch(name: string, sore: number, ahead = false): number {
  const nature = BOT_GRUDGES[name], left = nature && !ahead ? clamp(sore) * nature.carry : 0;
  return nature && left >= nature.forgets ? left : 0;
}
/** How many more matches it takes to forget, if nothing else settles it. */
export function matchesToForget(name: string, sore: number): number {
  let matches = 0;
  for (let left = sore; left > 0 && matches < 12; matches++) left = soreAfterMatch(name, left);
  return matches;
}

/** How sore each named bot is at the player here, and when it last was. */
export type BotMemory = Record<string, { sore: number; at: number }>;
export function normalizeBotMemory(value: unknown, now: number): BotMemory {
  const memory: BotMemory = {};
  if (!value || typeof value !== 'object') return memory;
  for (const name of NAMED_BOTS) {
    const saved = (value as Record<string, unknown>)[name] as { sore?: unknown; at?: unknown } | undefined;
    if (!saved || typeof saved !== 'object' || typeof saved.sore !== 'number' || typeof saved.at !== 'number' || !Number.isFinite(saved.sore) || !Number.isFinite(saved.at)) continue;
    // A clock that has been put back must not keep a bot sore for ever.
    if (saved.sore < BOT_GRUDGES[name].forgets || Math.abs(now - saved.at) > BOT_GRUDGE.days * 86400000) continue;
    memory[name] = { sore: clamp(saved.sore), at: saved.at };
  }
  return memory;
}
/** The memory after a finished match: what those in it now hold against `selfId`, and the rest a match calmer. */
export function rememberMatch(memory: BotMemory, snapshot: Pick<ArenaSnapshot, 'actors'>, selfId: string, now: number): BotMemory {
  const next: BotMemory = {}, seen = new Map(snapshot.actors.flatMap(actor => { const name = namedBot(actor); return name ? [[name, actor] as const] : []; }));
  for (const name of NAMED_BOTS) {
    const sore = seen.get(name)?.sore, before = memory[name];
    // The host has already taken off what the end of the match takes. A bot busy being sore at somebody else forgets like one who was not there.
    if (sore?.id === selfId) { if (sore.level > 0) next[name] = { sore: sore.level, at: now }; }
    else if (before && (!seen.has(name) || sore)) { const left = soreAfterMatch(name, before.sore); if (left) next[name] = { sore: left, at: before.at }; }
  }
  return next;
}

const KEY = 'blockplay-sg-bot-memory-v1';
const listeners = new Set<() => void>();
let current: BotMemory | undefined;
export function getBotMemory(): BotMemory {
  if (!current) {
    try { const saved = localStorage.getItem(KEY); current = normalizeBotMemory(saved ? JSON.parse(saved) : undefined, Date.now()); }
    catch { current = {}; }
  }
  return current;
}
function keep(memory: BotMemory) {
  current = memory;
  try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* Keep this session's when storage is blocked. */ }
  listeners.forEach(listener => listener());
}
export const saveMatchMemory = (snapshot: Pick<ArenaSnapshot, 'actors'>, selfId: string) => keep(rememberMatch(normalizeBotMemory(getBotMemory(), Date.now()), snapshot, selfId, Date.now()));
export const clearBotMemory = () => keep({});
export function subscribeBotMemory(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }

/** What a match this browser hosts is told: who is sore at `by`, the player here. */
export function soreLobby(by: string): { sore?: { by: string; bots: Record<string, number> } } {
  const bots = Object.fromEntries(Object.entries(normalizeBotMemory(getBotMemory(), Date.now())).map(([name, { sore }]) => [name, sore]));
  return Object.keys(bots).length ? { sore: { by, bots } } : {};
}
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five'];
/** The line on its card: how it feels about the player, how long that will last, and what would end it sooner. */
export function soreLine(name: string, sore: number | undefined): string | undefined {
  const nature = BOT_GRUDGES[name], matches = nature && sore ? matchesToForget(name, sore) : 0;
  return matches ? `${nature.mood}. ${COUNT[matches] ?? matches} more match${matches === 1 ? '' : 'es'}, or ${nature.settles}.` : undefined;
}
