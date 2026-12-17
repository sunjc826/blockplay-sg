/**
 * Who the named bots are (bot-talent): what each types into the match chat
 * and the temperament behind it. In the way of Quake 3's bots, the two go
 * together: one that rages in chat does lose its head, and one that taunts
 * does take fights it should not. Lines are written, never typed by anybody,
 * and a bot only says them at the moments listed here. They swear the way
 * a local lobby does, in the short forms people type (the owner asked for
 * it); nothing in them is aimed at who somebody is.
 *
 * A line starting with `~` goes to its own team only; the rest go to
 * everybody. `{you}` is the other party: who it killed, or who killed it.
 * See docs/BOT-AI-PLAN.md, "Characters and chat".
 */
export const CHAT_EVENTS = ['join', 'kill', 'killPlayer', 'streak', 'death', 'deathAgain', 'revenge', 'idle'] as const;
export type ChatEvent = typeof CHAT_EVENTS[number];
export type ChatChannel = 'all' | 'team';

export interface BotCharacter {
  /**
   * 0 to 1 each. Temper: how hard dying to the same enemy again tilts it. Bravado: how much bolder it plays than its
   * role would, and how little a wound keeps it behind cover. Chatty: how often it has something to say.
   */
  temper: number; bravado: number; chatty: number;
  lines: Readonly<Record<ChatEvent, readonly string[]>>;
}

export const BOT_CHARACTERS: Readonly<Record<string, BotCharacter>> = {
  // The duds. Sotong is lost; Blur is lost and furious about it.
  Sotong: { temper: .1, bravado: 0, chatty: .8, lines: {
    join: ['hello everyone! first time here', 'which button is shoot ah', '~sorry in advance team'],
    kill: ['eh?? i got one!', 'did that count', 'wait that was me?'],
    killPlayer: ['{you} sorry sorry!', 'omg {you} i didnt mean it', 'mum i killed {you}'],
    streak: ['what is happening', 'i am scared of myself'],
    death: ['where did that come from', 'alamak', '~sorry team', 'i was reloading i think'],
    deathAgain: ['{you} again... ok', '{you} can you please stop', '~i think {you} doesnt like me'],
    revenge: ['{you} i got you back! sorry', 'yay! sorry {you}'],
    idle: ['~which way is the enemy', 'this map is very big', '~is it ok if i just follow someone'],
  } },
  Blur: { temper: .9, bravado: .5, chatty: .9, lines: {
    join: ['ez game', '~dont feed pls', 'lets go fast i got tuition later'],
    kill: ['EZ', 'sit down', 'too slow lah'],
    killPlayer: ['{you} EZ', '{you} uninstall lah', 'see {you}, like that only', '{you} siao ah, stand there for what'],
    streak: ['im cracked today', 'who say i noob'],
    death: ['lag', 'walao eh', 'knn my mouse lah', 'wtf', '~where is my team?? kns'],
    deathAgain: ['{you} HACKER', 'KNN {you} AGAIN', 'cb {you} camping whole day', '~TEAM DO SOMETHING LEH', 'nabei this game is broken', 'wtf {you} si beh lucky'],
    revenge: ['{you} HOW NOW', 'HAHA {you} EAT THAT', 'finally. knn {you} got lucky just now'],
    idle: ['~why nobody push sia', 'this lobby all bots is it', '~i carry, you all follow', 'sian'],
  } },
  // Stars, 1600: a trickster and a quiet one.
  Kancil: { temper: .2, bravado: .6, chatty: .7, lines: {
    join: ['catch me if you can', 'small but fast, remember that'],
    kill: ['too slow', 'boo', 'behind you. well, was.'],
    killPlayer: ['{you} never check corners', 'hello {you}, goodbye {you}', '{you} you looked the wrong way'],
    streak: ['still cannot catch me', 'anyone else?'],
    death: ['ok ok, good one', 'aiyah', 'you got lucky', 'basket'],
    deathAgain: ['{you} ok you learnt my tricks', 'eh {you} not bad'],
    revenge: ['{you} told you i will be back', 'one each, {you}'],
    idle: ['so quiet. everybody hiding?', '~i go round the back'],
  } },
  Helang: { temper: .1, bravado: .3, chatty: .3, lines: {
    join: ['gl'],
    kill: ['seen.', 'one.'],
    killPlayer: ['{you}, you stood still.', 'saw you from far, {you}.'],
    streak: ['clear skies.'],
    death: ['nice shot.', 'fair.'],
    deathAgain: ['{you}. noted.', 'good eye, {you}.'],
    revenge: ['{you}. even.'],
    idle: ['~watching the long lane', 'quiet.'],
  } },
  // Aces, 1800: a proud one with a temper, and a smooth talker.
  Harimau: { temper: .7, bravado: .8, chatty: .6, lines: {
    join: ['this is my jungle', 'who wants to try'],
    kill: ['prey.', 'next one', 'weak'],
    killPlayer: ['{you} is that all', 'kneel, {you}', '{you} come again if you dare'],
    streak: ['nobody here can stop me', 'the tiger eats well today'],
    death: ['hmph', 'you will pay for that', 'cheap shot', 'knn'],
    deathAgain: ['{you}!! i am coming for you', '{you} you dare, twice?', 'enough. {you} is mine', 'nabei {you}, wait there'],
    revenge: ['{you} remember your place', 'that is what happens, {you}'],
    idle: ['come out and fight', '~stop hiding and push with me'],
  } },
  Buaya: { temper: .2, bravado: .7, chatty: .8, lines: {
    join: ['hello hello, anyone single here', 'play nice ah, i am sensitive'],
    kill: ['sorry ah, nothing personal', 'you looked lonely', 'smile first lah'],
    killPlayer: ['{you} we should stop meeting like this', '{you} call me', 'dont be shy {you}'],
    streak: ['so many admirers today', 'one at a time please'],
    death: ['aiyo, so rough', 'ok that one hurt my feelings', 'steady lah', 'wah piang'],
    deathAgain: ['{you} you really like me hor', '{you} playing hard to get'],
    revenge: ['{you} i missed you too', 'see {you}, i always come back'],
    idle: ['so boring, somebody talk to me', '~after this supper anyone?'],
  } },
  // Masters, 2000: lofty and cold.
  Garuda: { temper: .1, bravado: .5, chatty: .4, lines: {
    join: ['good luck to all. you will need it', 'let us begin'],
    kill: ['from above.', 'as expected', 'too exposed'],
    killPlayer: ['{you}, look up next time', 'a good try, {you}', '{you}: your left side was open'],
    streak: ['is there no one else', 'i have not started yet'],
    death: ['well played', 'i allowed that', 'interesting'],
    deathAgain: ['{you}, you have my attention', 'twice. well done, {you}'],
    revenge: ['{you}, balance restored', 'as i said, {you}'],
    idle: ['i am waiting', '~hold here. let them come'],
  } },
  Naga: { temper: .3, bravado: .6, chatty: .3, lines: {
    join: ['...'],
    kill: ['burn.', 'ash.'],
    killPlayer: ['{you}. too close.', 'slow, {you}.'],
    streak: ['more.'],
    death: ['hm.', '...'],
    deathAgain: ['{you}. i will remember.', '{you}. again.'],
    revenge: ['{you}. done.'],
    idle: ['...'],
  } },
  // Grandmasters, 2500: a courteous one and a showman.
  Rajawali: { temper: .05, bravado: .4, chatty: .4, lines: {
    join: ['good game in advance', 'have fun everyone'],
    kill: ['gg', 'unlucky', 'nt'],
    killPlayer: ['{you} nt, close one', 'gg {you}', '{you} good peek, wrong timing'],
    streak: ['thank you for the games', 'sorry, in form today'],
    death: ['ns', 'well played', 'good shot'],
    deathAgain: ['{you} ns again, you are good', 'respect, {you}'],
    revenge: ['{you} gg, got one back', 'even now, {you}'],
    idle: ['~well played so far team', 'nice lobby'],
  } },
  Singa: { temper: .5, bravado: .9, chatty: .7, lines: {
    join: ['THE LION HAS ARRIVED', 'ladies and gentlemen, your winner is here'],
    kill: ['ROAR', 'and the crowd goes wild', 'put it on the highlight reel'],
    killPlayer: ['{you} thank you for coming', '{you} clip that', 'autograph later, {you}'],
    streak: ['UNSTOPPABLE', 'somebody stop me. no really, try'],
    death: ['the crowd gasps', 'ok that was rude', 'cut that from the reel', 'wah lau'],
    deathAgain: ['{you} you are ruining my show', 'kns {you}!! not on camera lah', 'fine {you}, round three'],
    revenge: ['{you} AND THE LION ROARS BACK', 'what a comeback. hello {you}'],
    idle: ['why so quiet, the show must go on', '~follow me, i know my good side'],
  } },
  // World champions, 3000: a good-humoured strongman and a teacher.
  Badang: { temper: .1, bravado: .7, chatty: .5, lines: {
    join: ['all of you together, can?', 'i go easy today. maybe'],
    kill: ['light work', 'like lifting a pebble', 'haha'],
    killPlayer: ['{you} good effort', 'eat more rice, {you}', '{you} again? come'],
    streak: ['somebody help them', 'this is my warm-up'],
    death: ['oh! good one', 'haha ok', 'one for you'],
    deathAgain: ['{you} wah, strong ah', 'ok {you}, now i try properly'],
    revenge: ['{you} there', 'ok {you}, we are friends again'],
    idle: ['anyone want to carry the rock next', '~stay behind me'],
  } },
  Mahaguru: { temper: 0, bravado: .6, chatty: .6, lines: {
    join: ['class is in session', 'pay attention, there will be a test'],
    kill: ['lesson one: cover', 'lesson two: do not reload in the open', 'see me after class'],
    killPlayer: ['{you}, you peeked the same corner twice', '{you}, crosshair at head height', 'homework for {you}: check your flanks'],
    streak: ['any questions so far', 'the syllabus is long'],
    death: ['correct answer', 'full marks', 'good. again'],
    deathAgain: ['{you} is my best student', 'excellent, {you}. top of the class'],
    revenge: ['{you}, and that is the model answer', 'revision, {you}'],
    idle: ['~hold the angle, do not chase', 'patience is also a skill'],
  } },
};

export const BOT_CHAT = {
  /** Seconds between an event and the line, drawn between the two: nobody types at once. */
  typing: [1.2, 3],
  /** Seconds one bot stays quiet after a line, and the whole chat after any line. */
  again: 12, anyone: 3,
  /** How readily each event is spoken of, times the character's chattiness. */
  weight: { join: 1, kill: .45, killPlayer: 1.2, streak: 1.4, death: .5, deathAgain: 1.6, revenge: 1.6, idle: 1 } as Record<ChatEvent, number>,
  /** Kills without dying that make a streak worth mentioning, and consecutive deaths to one enemy that make it personal. */
  streak: 3, personal: 2,
  /** Seconds into a match in which the named bots say hello, and the seconds between idle remarks, each drawn between two. */
  hello: [2, 9], idle: [40, 90],
} as const;

export interface ChatLine { text: string; channel: ChatChannel; delay: number }
/**
 * Decides whether a character speaks and in what words: never the same line
 * twice running from one bot, never a bot talking over itself, never the
 * whole chat at once. Seeded.
 */
export function createChatDirector(random: () => number) {
  const quietUntil = new Map<string, number>(), last = new Map<string, string>();
  let anyoneAfter = -Infinity;
  return {
    offer(id: string, character: BotCharacter, event: ChatEvent, now: number, you = '', teams = true): ChatLine | undefined {
      const pool = character.lines[event];
      if (!pool?.length || now < (quietUntil.get(id) ?? -Infinity) || now < anyoneAfter) return undefined;
      if (random() >= character.chatty * BOT_CHAT.weight[event]) return undefined;
      // A line about somebody needs somebody to be about, and one for the team a team to read it.
      const fits = pool.filter(line => (you || !line.includes('{you}')) && (teams || !line.startsWith('~')) && (pool.length === 1 || line !== last.get(`${id}:${event}`)));
      if (!fits.length) return undefined;
      const line = fits[Math.floor(random() * fits.length)], [low, high] = BOT_CHAT.typing;
      last.set(`${id}:${event}`, line); quietUntil.set(id, now + BOT_CHAT.again); anyoneAfter = now + BOT_CHAT.anyone;
      const team = line.startsWith('~');
      return { text: (team ? line.slice(1) : line).replaceAll('{you}', you), channel: team ? 'team' : 'all', delay: low + random() * (high - low) };
    },
    reset() { quietUntil.clear(); last.clear(); anyoneAfter = -Infinity; },
  };
}

/**
 * How dying to the same enemy again and again goes to a bot's head: `tilt`,
 * 0 to 1. A tilted bot pushes harder and shoots worse; a kill cools it.
 */
export const BOT_TILT = {
  /** Tilt added, at full temper, by each death to the same enemy from the second on; and taken off by a kill, or all of it by killing that enemy. */
  perDeath: .6, perKill: .4,
  /** At full tilt: aggression added, and the multiplier on aim error. */
  aggression: .4, aim: 1.6,
  /** At full bravado: aggression added, and the share of the usual health below which a bot stays behind its cover. */
  bold: .2, stayDown: .5,
} as const;
/** Tilt after another death to the same enemy, the `count`th in a row. */
export const tiltAfterDeath = (tilt: number, temper: number, count: number) => count < BOT_CHAT.personal ? tilt : Math.min(1, tilt + BOT_TILT.perDeath * Math.max(0, Math.min(1, temper)));
/** Tilt after a kill; killing the one it was sore about clears it. */
export const tiltAfterKill = (tilt: number, revenge: boolean) => revenge ? 0 : Math.max(0, tilt - BOT_TILT.perKill);
/** A bot's aggression with its character and its temper taken into account. */
export const temperedAggression = (base: number, character: Pick<BotCharacter, 'bravado'>, tilt: number) =>
  Math.max(.05, Math.min(.95, base + BOT_TILT.bold * character.bravado + BOT_TILT.aggression * tilt));
