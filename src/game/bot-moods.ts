/**
 * What a mood does to a named bot. There are two: sore, at somebody who keeps getting the better of it (bot-memory),
 * and full of itself. Either changes how well it plays as well as what it does, and for some of them that is for the
 * better (the owner's decision, 2026-12-25): the backstories (bot-profiles) say who. Harimau is about as good as he
 * says he is, and twice as dangerous with something to prove; Blur's aim is honestly not bad, until he is angry.
 *
 * Nobody gets more health, speed or damage out of a mood, and no star gets as good as the next one up.
 * docs/TROPES.md, "Bots that remember you".
 */
export interface MoodPlay {
  /** Multipliers on aim error, on the time to the first shot, and on how fast it makes out what is in front of it. */
  aim: number; reaction: number; notice: number;
  /** Added to how bold it is. */
  bold: number;
  /** Does not go behind anything. */
  open?: true;
  /** Walks where it would have run. */
  stroll?: true;
  /** Shoots at nobody further off than this many metres: it wants to be closer. */
  within?: number;
  /** One shot at a time, at the head. */
  lesson?: true;
}
const PLAIN: MoodPlay = { aim: 1, reaction: 1, notice: 1, bold: 0 };

/** What makes a bot full of itself. The match host works out which of these has happened. */
export type PrideCause = 'kill' | 'unseen' | 'far' | 'close' | 'watched' | 'leading' | 'high' | 'answered';
/** What takes it down again: any hit, a round close by, its side no longer well ahead, or some seconds of nothing. */
export type PrideEnd = 'hurt' | 'shotAt' | 'level' | 'ignored';
export interface BotMoods {
  sore: MoodPlay; proud: MoodPlay;
  /** What sets it off, how many of those in one life, and what ends it besides dying. */
  cause: PrideCause; count: number; ends: readonly PrideEnd[];
  /** The share of it that is left after dying. */
  survives: number;
}
export const BOT_MOODS: Readonly<Record<string, BotMoods>> = {
  // Scared of whoever did it, and hopeless when frightened. Pleased, he forgets there is a match on.
  Sotong: { sore: { ...PLAIN, aim: 1.25, reaction: 1.2, bold: -.4 }, proud: { ...PLAIN, aim: 1.1, reaction: 1.5, notice: .7 }, cause: 'kill', count: 2, ends: ['hurt', 'shotAt'], survives: 0 },
  // "The aim is honestly not bad; it is everything he does between shots."
  Blur: { sore: { ...PLAIN, aim: 1.5, reaction: .75, bold: .45 }, proud: { ...PLAIN, aim: 1.3, reaction: .8, bold: .4 }, cause: 'kill', count: 1, ends: [], survives: 0 },
  // Thinks better with something to get even for: more careful, and she sees more.
  Kancil: { sore: { ...PLAIN, aim: .95, notice: 1.2, bold: -.15 }, proud: { ...PLAIN, reaction: .9, aim: 1.1, bold: .15 }, cause: 'unseen', count: 1, ends: ['hurt'], survives: 0 },
  // Patience is all he has, and either mood gives him more of it.
  Helang: { sore: { ...PLAIN, aim: .86, reaction: 1.05, bold: -.2 }, proud: { ...PLAIN, aim: .95, reaction: 1.6, bold: -.1 }, cause: 'far', count: 2, ends: ['hurt'], survives: 0 },
  // "Usually about as good as he says." Better the angrier he is; it is winning that makes him careless.
  Harimau: { sore: { ...PLAIN, aim: .83, reaction: .83, notice: 1.1, bold: .35 }, proud: { ...PLAIN, aim: 1.2, bold: .45, open: true }, cause: 'leading', count: 1, ends: ['level'], survives: .5 },
  // Hardly minds. Flattered, he pays more attention to the chat than to the match.
  Buaya: { sore: { ...PLAIN, bold: .1 }, proud: { ...PLAIN, reaction: 1.5, notice: .7, open: true }, cause: 'answered', count: 1, ends: ['ignored'], survives: .5 },
  // Keeps his head down for once, and shoots the better for it. Left alone up there, he stops looking.
  Garuda: { sore: { ...PLAIN, aim: .93, notice: 1.1, bold: -.25 }, proud: { ...PLAIN, reaction: 1.35, notice: .75, stroll: true }, cause: 'high', count: 1, ends: ['hurt', 'shotAt'], survives: 0 },
  // Says nothing about it. Pleased, it wants to be nearer than it needs to be.
  Naga: { sore: { ...PLAIN, aim: .92, notice: 1.1, bold: .1 }, proud: { ...PLAIN, bold: .2, within: 14 }, cause: 'unseen', count: 2, ends: ['hurt'], survives: 0 },
  // Never sore. Well ahead, she leaves the shot to somebody who needs it more.
  Rajawali: { sore: PLAIN, proud: { ...PLAIN, reaction: 2 }, cause: 'leading', count: 1, ends: ['level'], survives: 1 },
  // "A far better player than the act needs him to be": the act is what suffers from either.
  Singa: { sore: { ...PLAIN, aim: 1.4, reaction: .9, bold: .45, open: true }, proud: { ...PLAIN, aim: 1.15, bold: .4, open: true }, cause: 'watched', count: 1, ends: [], survives: 0 },
  // Losing is what he trains for: straight back through the front door, and a little better each time.
  Badang: { sore: { ...PLAIN, aim: .8, reaction: .9, bold: .35 }, proud: { ...PLAIN, bold: .3, open: true, stroll: true }, cause: 'close', count: 2, ends: [], survives: 0 },
  // Somebody who can kill him has his full attention. Somebody who cannot gets a lesson.
  Mahaguru: { sore: { ...PLAIN, aim: .9, notice: 1.1 }, proud: { ...PLAIN, reaction: 1.5, lesson: true }, cause: 'leading', count: 1, ends: ['hurt', 'level'], survives: 0 },
};

export const BOT_PRIDE = {
  /** Chance that it comes when its cause does, and how strong it is when it comes, least and most. */
  comes: .75, strength: [.6, 1],
  /** Metres that make a kill a far or a close one, and within which somebody else saw it. */
  far: 35, close: 12, watched: 20,
  /** Up high: this many metres above the ground around, for this many seconds without being hit. */
  high: 4, highFor: 25,
  /** Seconds without a word before somebody who wants one gives up. */
  ignored: 25,
  /** Suppression that counts as a round close by, 0 to 1. */
  shotAt: .25,
  /** Seconds between looks at the causes and ends that no single kill settles. */
  every: 1,
  /** Below this there is nothing left of it. */
  over: .2,
} as const;

/** The mood a bot is in, as one set of numbers: each part by how much of that mood there is. */
export function moodPlay(name: string | undefined, sore: number, proud: number): MoodPlay {
  const moods = name ? BOT_MOODS[name] : undefined;
  if (!moods || sore <= 0 && proud <= 0) return PLAIN;
  const s = Math.max(0, Math.min(1, sore)), p = Math.max(0, Math.min(1, proud)), a = moods.sore, b = moods.proud;
  const both = (of: 'aim' | 'reaction' | 'notice') => (1 + (a[of] - 1) * s) * (1 + (b[of] - 1) * p);
  // The habits are had or not had. Being sore comes first: nobody strolls about teaching lessons to whoever keeps killing it.
  const habits = s >= .5 ? a : p > 0 ? b : PLAIN;
  return { aim: both('aim'), reaction: both('reaction'), notice: both('notice'), bold: a.bold * s + b.bold * p,
    ...(habits.open ? { open: true as const } : {}), ...(habits.stroll ? { stroll: true as const } : {}), ...(habits.lesson ? { lesson: true as const } : {}), ...(habits.within ? { within: habits.within } : {}) };
}

/**
 * Something a bot goes and does whatever else is going on, on the way to it with nothing in its hands that shoots:
 * over to a body, with the knife or to crouch up and down over it, or after somebody with the knife. It is an opening,
 * and meant to be one.
 */
/** Or, to one of its own side: stand in the way (`block`), or put a round into their back (`nudge`, `answer` when it is in return). */
export interface BotErrand { kind: 'stab-body' | 'dance' | 'knife' | 'block' | 'nudge' | 'loot'; answer?: true; at: { x: number; y: number; z: number }; id: string; life: number; since: number; until: number; done: number; next: number }
export const BOT_ERRANDS = {
  /** Who does what, and how readily. A body is only for somebody it is sore at. */
  stabBody: { name: 'Harimau', chance: 1, sore: .2, within: 40, jabs: 2 },
  dance: { names: ['Blur', 'Singa'], chance: .6, within: 14, bobs: 6, every: .22 },
  /** The knife for somebody nearly dead: Naga only from behind and without being heard, Blur from much too far. */
  knife: { Naga: { chance: .8, within: 14, behind: true }, Blur: { chance: .5, within: 28, behind: false } } as Readonly<Record<string, { chance: number; within: number; behind: boolean }>>,
  /** Share of its health, or less, that is nearly dead. */
  weak: .4,
  /** Seconds before it gives up, and how near it has to get to a body. */
  longest: 7, arrive: 1.1,
} as const;
