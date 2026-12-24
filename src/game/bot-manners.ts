/**
 * The bad manners of the named bots, borrowed from real players: quitting in a rage and coming back, standing in the
 * way of a teammate, and putting a round into one's back. What each of them does, how readily, and what it types.
 * The match host carries it out (arena-rules). docs/TROPES.md, "Borrowed from real players".
 *
 * On a player's own side these may annoy but must not lose the match: each is short and rare, one at a time in a match,
 * never while the teammate is hurt or fighting, and shooting whoever is in the way ends it.
 */
/** What a bot can be caught doing. The Pros fills a line in for each one the player has seen (bot-habits-seen). */
export const BOT_HABITS = ['stab-body', 'dance', 'knife', 'quit', 'block', 'nudge'] as const;
export type BotHabit = typeof BOT_HABITS[number];
export const isBotHabit = (value: unknown): value is BotHabit => (BOT_HABITS as readonly unknown[]).includes(value);

type Lines = readonly string[];
export const RAGE_QUIT = {
  /** Who leaves, after how many deaths with no kill between them, and what each types going and coming back. */
  who: {
    Blur: { deaths: 3, going: ['KNN I QUIT', 'trash game, bye', 'ok i uninstall already', 'fk this lah i go play other game'], back: ['ok ok i back', 'cannot get ban again', 'my internet drop only', 'my mother say cannot quit halfway'] },
    Harimau: { deaths: 4, going: ['i do not play with people like this. bye', 'this team does not deserve me', 'call me when you find four real players'], back: ['fine. i will save you all', 'you see what happens without me', 'the king is back. say thank you'] },
  } as Readonly<Record<string, { deaths: number; going: Lines; back: Lines }>>,
  chance: .7,
  /** Seconds away, drawn between the two, and how much faster they pass while its side is losing ground without it. */
  away: [22, 38], hurry: 2,
  /** Never with less than this many seconds left, or this share of the winning score already made. */
  late: 75, near: .8,
} as const;

export const BLOCKING = {
  /** Who does it, whether to a teammate who plays badly or one who plays too well, and what it types; and when it is shot for it. */
  who: {
    Harimau: { at: 'bad', says: ['~{you} no. you are not going out there again like that', '~{you} sit. watch me first', '~{you} where you think you are going'], shot: ['~{you} YOU SHOT ME??', '~{you} i am the one who carry you and this is my thanks'] },
    Mahaguru: { at: 'bad', says: ['~{you}, before you go: what did we learn', '~{you}, one moment. we are not finished', '~{you}, stay behind after class'], shot: ['~{you}, violence is not an argument', '~{you}, that is going in your report'] },
    Singa: { at: 'good', says: ['~{you} excuse me, you are blocking my light', '~{you} they came to see me, not you', '~{you} nice try. now watch the star'], shot: ['~{you} not the costume!', '~{you} jealous. so jealous'] },
    Blur: { at: 'good', says: ['~{you} eh i carry this team not you', '~{you} my kill all you take', '~{you} so good for what, tryhard'], shot: ['~{you} OI', '~wtf {you} shoot me for what', '~{you} team killer REPORT'] },
  } as Readonly<Record<string, { at: 'bad' | 'good'; says: Lines; shot: Lines }>>,
  /** Playing too well: this many kills, this many more than the bot itself, and nobody on the side with more. */
  good: { kills: 5, ahead: 3 },
  /** Metres within which it takes offence, how far in front it stands, and how far it follows. */
  within: 14, front: 1.1, follow: 18,
  /** Seconds it stands there, and at most in all with the walk over. */
  stands: 4.5, longest: 11,
  /** Speed of the hop aside when somebody shoots it out of the way. */
  hop: 3.4,
} as const;

export const NUDGE = {
  /** Who does it on purpose: to somebody who is not moving, or to whoever has just finished what it started. */
  who: {
    Harimau: { at: 'still', says: ['~{you} wake up', '~{you} this is not a park. move', '~{you} standing there like a lamp post'] },
    Singa: { at: 'thief', says: ['~{you} that one was MINE', '~{you} you do not steal a scene from me', '~{you} thief!'] },
  } as Readonly<Record<string, { at: 'still' | 'thief'; says: Lines }>>,
  /** One of them does it by accident, and says so; anybody hot enough does it back, once. */
  accident: { name: 'Blur', says: ['~{you} walk in front of me for what', '~{you} oops. your fault', '~{you} eh who ask you stand there'] },
  back: ['~{you} oops', '~{you} now we are even', '~{you} you first'], hot: .5,
  /** Metres, the nearest and furthest; seconds somebody has not moved; and seconds in which a stolen kill still hurts. */
  within: [3, 25], still: 6, sour: 8, stolen: 4,
  longest: 3,
} as const;

export const MANNERS = {
  /** Chance at each look that it does it, given a reason; at most this many times each in a match. */
  chance: .5, most: 2,
  /** Seconds between any two in the whole match, and into it before the first. */
  rest: 30, first: 20,
  /**
   * Seconds since either of the two last had an enemy in view or fired, and since either was hurt, and the share of its
   * health each must have. Short, since a match hardly ever leaves anybody alone for longer.
   */
  calm: 1, unhurt: 3, healthy: .7,
  /** Seconds a bot is shown as doing something, for whoever is there to see it. */
  shown: 6,
} as const;
