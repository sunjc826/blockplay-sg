/**
 * The bad manners of the named bots, borrowed from real players: quitting in a rage and coming back, standing in the
 * way of a teammate, and putting a round into one's back. What each of them does, how readily, and what it types.
 * The match host carries it out (arena-rules). docs/TROPES.md, "Borrowed from real players".
 *
 * On a player's own side these may annoy but must not lose the match: each is short and rare, one at a time in a match,
 * never while the teammate is hurt or fighting, and shooting whoever is in the way ends it.
 */
/** What a bot can be caught doing. The Pros fills a line in for each one the player has seen (bot-habits-seen). */
export const BOT_HABITS = ['stab-body', 'dance', 'knife', 'quit', 'block', 'nudge',
  'bait', 'steal', 'solo', 'hog', 'rush', 'hop', 'clock', 'toilet', 'doorway', 'reload', 'disguise', 'coach', 'compliment', 'accuse'] as const;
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

/**
 * How one of them is for the length of a life: drawn as it comes back, and never the same twice running when it has
 * more than one to draw from. Some lives it is nothing at all, unless it is full of itself.
 */
export type BotQuirk = 'bait' | 'steal' | 'solo' | 'hog' | 'rush' | 'hop' | 'reload' | 'doorway';
export const QUIRKS = {
  who: {
    Buaya: ['bait'], Singa: ['steal'], Blur: ['solo'], Harimau: ['hog'], Badang: ['rush'], Kancil: ['hop'], Sotong: ['reload', 'doorway'], Rajawali: ['doorway'],
  } as Readonly<Record<string, readonly BotQuirk[]>>,
  drawn: .65,
} as const;

/** One step behind somebody: metres back, how far off it looks for somebody to walk behind, and seconds of it that show. */
export const BAIT = { back: 3.5, within: 45, near: 8, shows: 6, thanks: 10,
  says: ['~{you} thank you ah, very brave of you', '~{you} your sacrifice will be remembered. by me', '~aiyo {you}. somebody had to go first'] } as const;
/** Finishing what a teammate started: the share of its health somebody is left with, how much nearer they look for it, and for how long. */
export const STEAL = { weak: .45, nearer: .45, within: 4,
  says: ['and Singa finishes it! as always', '~{you} thank you for warming them up', '~{you} the last bow is mine', 'did everyone see that? all me'] } as const;
/** Never on the Hardpoint station: seconds between complaints that nobody is. */
export const SOLO = { again: 60, after: 8,
  says: ['~why nobody on the station sia', '~STATION LAH all of you blind is it', '~i do everything here, somebody go station can'] } as const;
export const HOG = { says: ['mine. as it should be', '~that one is mine. do not even look at it', '~good weapon for the good player. next'] } as const;
/** Seconds between hops, evenly, which is what gives her away. */
export const HOP = { every: 1.15 } as const;
/** Well ahead with this many seconds left, his side stays at home. */
export const CLOCK = { left: 90, chance: .8, says: ['~we are ahead. let them come to us', '~no more running about. sit, and hold what we have', '~time is on our side. so is the score'] } as const;
/** Seconds he is away at the start, drawn between the two. */
export const TOILET = { name: 'Sotong', chance: .5, away: [8, 16],
  says: ['sorry i was in the toilet', 'ok back! did we start', 'sorry sorry my mum called me'], hurt: ['eh! i was in the toilet!', 'who shoot me, i not even here'] } as const;
/** Stopping in a doorway with somebody behind: how narrow, in metres of room to the two sides together, for how long, and how often. */
export const DOORWAY = { narrow: 1.5, probe: 1.2, mate: 9, stands: 3.5, again: 25,
  says: { Sotong: ['~{you} oh sorry am i in the way', '~{you} sorry sorry, go go'], Rajawali: ['~{you} all good? go ahead, i have your back', '~{you} just making sure you are all right'] } as Readonly<Record<string, Lines>> } as const;
/** Under an ordinary name and rating until this many kills, or the end of the match. Never when it has come for somebody. */
export const DISGUISE = { name: 'Naga', chance: .35, kills: 3, says: ['enough.', 'warm.', 'you may call me Naga.'] } as const;
/** One line after a teammate's death on what went wrong, the first of these that fits. */
export const COACH = { name: 'Mahaguru', chance: .7, again: 25, still: 2, far: 45, alone: 20,
  says: {
    behind: ['~{you}, you were shot from behind. look round before you settle', '~{you}: check your back. every time'],
    reloading: ['~{you}, never reload in the open. cover first, then reload', '~{you}: you had rounds left. you did not need that reload'],
    still: ['~{you}, you stood still. so did your target practice', '~{you}: move after you shoot. always'],
    far: ['~{you}, that range was theirs, not yours. close in or go round', '~{you}: too far. choose fights your gun can win'],
    alone: ['~{you}, you went alone. nobody can trade for you there', '~{you}: wait for one of us. two beat one'],
    other: ['~{you}, they saw you first. slower round the corners', '~{you}: a fair fight, lost. next time do not make it fair'],
  } } as const;
export type CoachRemark = keyof typeof COACH.says;
export function coachRemark(fact: { behind: boolean; reloading: boolean; still: number; far: number; alone: boolean }): CoachRemark {
  return fact.behind ? 'behind' : fact.reloading ? 'reloading' : fact.still >= COACH.still ? 'still' : fact.far >= COACH.far ? 'far' : fact.alone ? 'alone' : 'other';
}
/** Kind words nobody asked for, to a player it has just killed. */
export const COMPLIMENT = { chance: .5, who: {
  Buaya: ['{you} unlucky, dear', '{you} so close! really', '{you} good try, sayang. good try'],
  Garuda: ['{you}. unlucky', '{you}, a good effort. for down there', 'so close, {you}. no, not really'],
} as Readonly<Record<string, Lines>> } as const;
/** Killed by one enemy again and again, there can only be one reason; and somebody calmer on the team has another. */
export const ACCUSE = { name: 'Blur', deaths: 3, chance: .7,
  says: ['~{you} is cheating 100%', '~{you} HACKER confirm, everybody report', '~nobody aim like that. {you} got wallhack'],
  no: ['~no. {you} is just better than you', '~Blur, {you} is not cheating. you ran at them three times', '~that is called aiming, Blur'] } as const;
