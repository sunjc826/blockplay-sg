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
 * everybody. `{you}` is the other party: who it killed, who killed it, the
 * teammate it is flaming, or whoever is flaming it.
 * See docs/BOT-AI-PLAN.md, "Characters and chat".
 */
/**
 * Moments with one pool of lines. `defend` is stepping in for a teammate being flamed (`{you}` is that teammate);
 * `leading` and `trailing` are about the score; `won` and `lost` are typed as the match ends.
 */
export const CHAT_EVENTS = ['join', 'kill', 'killPlayer', 'death', 'revenge', 'idle', 'defend', 'leading', 'trailing', 'won', 'lost'] as const;
/**
 * Moments that build: each has a pool for every step, and past the last step the last pool goes round.
 * `deathAgain`: killed by the same enemy the 2nd, 3rd, 4th, 5th, and 6th time or more running.
 * `dominate`: killing the same enemy the 2nd, 3rd, 4th, and 5th time or more running.
 * `streak`: 3, 5 and 8 kills in one life.
 * `flame`: calling out the same feeding teammate the 1st, 2nd, and 3rd time or more; `flamed`: answering it.
 */
export const CHAT_LADDERS = ['deathAgain', 'dominate', 'streak', 'flame', 'flamed'] as const;
export type ChatLadder = typeof CHAT_LADDERS[number];
export type ChatEvent = typeof CHAT_EVENTS[number] | ChatLadder;
export type ChatChannel = 'all' | 'team';
type Pool = readonly string[];

export interface BotCharacter {
  /**
   * 0 to 1 each. Temper: how hard dying to the same enemy again tilts it, and how readily it flames a teammate.
   * Bravado: how much bolder it plays than its role would, and how little a wound keeps it behind cover.
   * Chatty: how often it has something to say.
   */
  temper: number; bravado: number; chatty: number;
  lines: Readonly<Record<typeof CHAT_EVENTS[number], Pool>>;
  ladders: Readonly<Record<ChatLadder, readonly Pool[]>>;
}

export const BOT_CHARACTERS: Readonly<Record<string, BotCharacter>> = {
  // The duds. Sotong is lost; Blur is lost and furious about it.
  Sotong: { temper: .1, bravado: 0, chatty: .8, lines: {
    join: ['hello everyone! first time here', 'which button is shoot ah', '~sorry in advance team'],
    kill: ['eh?? i got one!', 'did that count', 'wait that was me?'],
    killPlayer: ['{you} sorry sorry!', 'omg {you} i didnt mean it', 'mum i killed {you}'],
    death: ['where did that come from', 'alamak', '~sorry team', 'i was reloading i think'],
    revenge: ['{you} i got you back! sorry', 'yay! sorry {you}'],
    idle: ['~which way is the enemy', 'this map is very big', '~is it ok if i just follow someone'],
    defend: ['~dont scold {you} lah, scold me'],
    leading: ['we are winning?? how', '~wah team so good'],
    trailing: ['~is it my fault', '~sorry team, i think it is me', 'they are very good hor'],
    won: ['we won! i helped! a bit', 'gg! what does gg mean'],
    lost: ['gg sorry everyone', 'next time i will try the other buttons'],
  }, ladders: {
    deathAgain: [
      ['{you} again... ok', 'oh hi {you}'],
      ['{you} can you please stop', '~i think {you} doesnt like me'],
      ['{you} what did i do to you', 'four times {you}. i counted'],
      ['{you} i just want to walk around', '{you} are you ok? you seem angry'],
      ['hello {you}, me again', '{you} at least say hi first', 'i think {you} and i are friends now'],
    ],
    dominate: [
      ['{you} sorry, again', 'eh {you} same person?'],
      ['{you} i really am sorry', '{you} are you letting me?'],
      ['{you} i think i am getting good', 'is {you} ok'],
      ['{you} maybe try a different way? sorry', 'i feel bad for {you} now'],
    ],
    streak: [['what is happening', 'i am scared of myself'], ['somebody check my account', 'i am not pressing anything different'], ['mum come see', 'is everyone ok today']],
    flame: [['~{you} its ok, i also die a lot'], ['~{you} we both noob, no shame'], ['~{you} want to hide together']],
    flamed: [['~sorry {you} sorry', '~{you} i am trying my best'], ['~ok {you} i go hide', '~{you} please dont be angry'], ['~{you} i am telling my mum', '~...ok']],
  } },
  Blur: { temper: .9, bravado: .5, chatty: .9, lines: {
    join: ['ez game', '~dont feed pls', 'lets go fast i got tuition later'],
    kill: ['EZ', 'sit down', 'too slow lah'],
    killPlayer: ['{you} EZ', '{you} uninstall lah', 'see {you}, like that only', '{you} siao ah, stand there for what'],
    death: ['lag', 'walao eh', 'knn my mouse lah', 'wtf', '~where is my team?? kns'],
    revenge: ['{you} HOW NOW', 'HAHA {you} EAT THAT', 'finally. knn {you} got lucky just now'],
    idle: ['~why nobody push sia', 'this lobby all bots is it', '~i carry, you all follow', 'sian'],
    defend: ['~eh leave {you} alone, flame me la, see what happens'],
    leading: ['EZ GAME EZ LIFE', 'told you i carry'],
    trailing: ['~team so useless', 'knn my team all sleeping', '~report all of you'],
    won: ['gg ez', 'too easy, next'],
    lost: ['team diff', 'kns game, i got no team', 'gg my team all bots'],
  }, ladders: {
    deathAgain: [
      ['walao {you} again', '{you} lucky only', 'wtf {you}'],
      ['KNN {you} AGAIN', 'cb {you} camping whole day', '{you} HACKER'],
      ['nabei {you} WALLHACK CONFIRM', 'REPORT {you}', 'wtf {you} si beh lucky, 4 times??'],
      ['{you} KNNBCCB', 'THIS GAME IS BROKEN', '{you} NO LIFE IS IT', '~TEAM DO SOMETHING LEH'],
      ['...', 'whatever {you}', 'i not even trying already', '{you} happy now?', 'asdfghjkl'],
    ],
    dominate: [
      ['{you} again, EZ', '{you} free kill'],
      ['{you} my personal ATM', '{you} 3 times liao, still come'],
      ['{you} uninstall confirm', 'wah {you} really cannot is it'],
      ['{you} i own you', '{you} go play masak-masak lah', 'somebody help {you}, so sad'],
    ],
    streak: [['im cracked today', 'who say i noob'], ['UNSTOPPABLE', 'all of you trash'], ['IM THE BEST IN SINGAPORE', 'clip it. CLIP IT']],
    flame: [
      ['~{you} can dont feed or not', '~wtf {you} how many times already'],
      ['~knn {you} die again', '~{you} uninstall pls', '{you} is on my team, thats why we losing'],
      ['~{you} REPORTED', '~cb {you} just stay in spawn lah', '~{you} you working for them is it'],
    ],
    flamed: [['~{you} you say who', '~{you} check your own score first lah'], ['~cb {you} i carrying ok', '~{you} 1v1 me now'], ['~{you} BLOCKED', '~knn {you} talk somemore']],
  } },
  // Stars, 1600: a trickster and a quiet one.
  Kancil: { temper: .2, bravado: .6, chatty: .7, lines: {
    join: ['catch me if you can', 'small but fast, remember that'],
    kill: ['too slow', 'boo', 'behind you. well, was.'],
    killPlayer: ['{you} never check corners', 'hello {you}, goodbye {you}', '{you} you looked the wrong way'],
    death: ['ok ok, good one', 'aiyah', 'you got lucky', 'basket'],
    revenge: ['{you} told you i will be back', 'one each, {you}'],
    idle: ['so quiet. everybody hiding?', '~i go round the back'],
    defend: ['~eh {you} is trying, give chance'],
    leading: ['cannot catch us', 'so far so easy'],
    trailing: ['ok ok, time to play properly', '~never mind, we sneak back'],
    won: ['gg, too slow', 'hehe gg'],
    lost: ['gg, you caught me this time', 'ok lah gg'],
  }, ladders: {
    deathAgain: [
      ['{you} ok you learnt my tricks', 'eh {you} not bad'],
      ['{you} you following me is it', 'three. ok {you}, i see you'],
      ['{you} stop reading my mind', 'i need new tricks for {you}'],
      ['{you} teach me lah', 'ok {you} wins, i change route'],
      ['{you} is the mousedeer now', 'i give up hiding from {you}', 'yes yes {you}, very clever'],
    ],
    dominate: [
      ['{you} same corner again', 'two for me, {you}'],
      ['{you} still not checking', 'hat-trick on {you}'],
      ['{you} i can do this all day', '{you} want a hint?'],
      ['{you} ok i feel bad. no i dont', 'poor {you}', '{you} try looking behind'],
    ],
    streak: [['still cannot catch me', 'anyone else?'], ['five and counting', 'too easy to hide here'], ['eight! somebody look behind you', 'ok now i am showing off']],
    flame: [['~{you} you running into them on purpose?'], ['~{you} try going round, not through'], ['~{you} follow me lah, i show you the way']],
    flamed: [['~relax {you}, it is a game'], ['~{you} catch me first then talk'], ['~ok {you}, noted, bye']],
  } },
  Helang: { temper: .1, bravado: .3, chatty: .3, lines: {
    join: ['gl'],
    kill: ['seen.', 'one.'],
    killPlayer: ['{you}, you stood still.', 'saw you from far, {you}.'],
    death: ['nice shot.', 'fair.'],
    revenge: ['{you}. even.'],
    idle: ['~watching the long lane', 'quiet.'],
    defend: ['~enough. leave {you}.'],
    leading: ['ahead.'],
    trailing: ['~focus.', 'behind.'],
    won: ['gg.'],
    lost: ['gg. well shot.'],
  }, ladders: {
    deathAgain: [['{you}. noted.'], ['good eye, {you}.'], ['{you}. you see further than me.'], ['{you}. respect.'], ['{you}.']],
    dominate: [['{you}. again.'], ['{you}. move.'], ['{you}. same spot.'], ['{you}. learn.']],
    streak: [['clear skies.'], ['five.'], ['eight. nothing moves.']],
    flame: [['~{you}. stop peeking that lane.'], ['~{you}. again.'], ['~{you}. stay back.']],
    flamed: [['~noted, {you}.'], ['~heard, {you}.'], ['~.']],
  } },
  // Aces, 1800: a proud one with a temper, and a smooth talker.
  Harimau: { temper: .7, bravado: .8, chatty: .6, lines: {
    join: ['this is my jungle', 'who wants to try'],
    kill: ['prey.', 'next one', 'weak'],
    killPlayer: ['{you} is that all', 'kneel, {you}', '{you} come again if you dare'],
    death: ['hmph', 'you will pay for that', 'cheap shot', 'knn'],
    revenge: ['{you} remember your place', 'that is what happens, {you}'],
    idle: ['come out and fight', '~stop hiding and push with me'],
    defend: ['~{you} is under my protection. shut up'],
    leading: ['as it should be', 'bow'],
    trailing: ['~useless, all of you. follow me', 'this is not over'],
    won: ['gg. know your place', 'the jungle is mine'],
    lost: ['hmph. my team failed me', 'next time. remember this'],
  }, ladders: {
    deathAgain: [
      ['{you} you dare, twice?', 'luck, {you}. nothing more'],
      ['{you}!! i am coming for you', 'enough. {you} is mine'],
      ['nabei {you}, wait there', '{you} FIGHT ME PROPERLY'],
      ['{you} I WILL FIND YOU', 'knn {you} stand still'],
      ['...{you}.', 'this jungle is cursed', '{you}, who taught you', 'i do not want to talk about {you}'],
    ],
    dominate: [
      ['{you} again. weak', '{you} twice now'],
      ['{you} you are my meal today', 'stay down, {you}'],
      ['{you} still coming? brave. stupid', '{you} learn fear'],
      ['{you} i am getting bored of you', '{you} send someone stronger', 'even prey runs, {you}'],
    ],
    streak: [['nobody here can stop me', 'the tiger eats well today'], ['five. is that all of you', 'kneel'], ['EIGHT. THIS IS MY JUNGLE', 'none of you are worthy']],
    flame: [
      ['~{you} you are embarrassing me', '~{you} stay behind me if you cannot fight'],
      ['~nabei {you}, die somewhere else', '~{you} again?? useless'],
      ['~{you} do not speak to me', '~{you} you fight for them now is it'],
    ],
    flamed: [['~{you} watch your mouth', '~say that again {you}'], ['~{you} i have more kills than you have steps'], ['~{you}. after this match. outside']],
  } },
  Buaya: { temper: .2, bravado: .7, chatty: .8, lines: {
    join: ['hello hello, anyone single here', 'play nice ah, i am sensitive'],
    kill: ['sorry ah, nothing personal', 'you looked lonely', 'smile first lah'],
    killPlayer: ['{you} we should stop meeting like this', '{you} call me', 'dont be shy {you}'],
    death: ['aiyo, so rough', 'ok that one hurt my feelings', 'steady lah', 'wah piang'],
    revenge: ['{you} i missed you too', 'see {you}, i always come back'],
    idle: ['so boring, somebody talk to me', '~after this supper anyone?'],
    defend: ['~eh dont bully {you} lah, come {you} sit with me'],
    leading: ['winning and good looking, what to do', 'too smooth'],
    trailing: ['~never mind team, we are still prettier', 'ok ok i stop flirting and play'],
    won: ['gg, drinks on the losers', 'gg, call me'],
    lost: ['gg, you all play so rough', 'lost the game, won some hearts'],
  }, ladders: {
    deathAgain: [
      ['{you} you really like me hor', '{you} playing hard to get'],
      ['{you} three dates already, where is this going', 'aiyo {you} so clingy'],
      ['{you} ok this is getting serious', '{you} meet my parents first lah'],
      ['{you} i need some space', 'it is not me {you}, it is you'],
      ['{you} we are basically married', 'fine {you}, you win, i am yours', '{you} at least buy me dinner'],
    ],
    dominate: [
      ['{you} back so soon? miss me?', '{you} second date'],
      ['{you} cannot stay away hor', '{you} so keen'],
      ['{you} people will talk', 'slow down {you}, i am blushing'],
      ['{you} this is a bit much even for me', '{you} i will write to you', 'ok {you}, we should see other people'],
    ],
    streak: [['so many admirers today', 'one at a time please'], ['five hearts broken', 'i am on fire, somebody hold me'], ['eight! i am too much', 'take a number, all of you']],
    flame: [['~{you} darling, the enemy is that way'], ['~{you} you die so much i getting worried'], ['~{you} sayang, maybe just watch']],
    flamed: [['~aiyo {you} dont be like that'], ['~{you} so fierce, i like'], ['~ok {you}, we talk after the game']],
  } },
  // Masters, 2000: lofty and cold.
  Garuda: { temper: .1, bravado: .5, chatty: .4, lines: {
    join: ['good luck to all. you will need it', 'let us begin'],
    kill: ['from above.', 'as expected', 'too exposed'],
    killPlayer: ['{you}, look up next time', 'a good try, {you}', '{you}: your left side was open'],
    death: ['well played', 'i allowed that', 'interesting'],
    revenge: ['{you}, balance restored', 'as i said, {you}'],
    idle: ['i am waiting', '~hold here. let them come'],
    defend: ['~{you} will learn. let them be'],
    leading: ['as expected', 'the view is good from up here'],
    trailing: ['a temporary matter', '~steady. it turns now'],
    won: ['well played. it was never in doubt', 'gg'],
    lost: ['well played. you earned it', 'gg. interesting'],
  }, ladders: {
    deathAgain: [
      ['{you}, you have my attention', 'twice. well done, {you}'],
      ['{you}. three. i was wrong about you', 'curious, {you}'],
      ['{you}, who are you', 'i did not allow that one, {you}'],
      ['{you}. i concede you are good', 'the sky is yours today, {you}'],
      ['{you}. again. of course', 'i have stopped counting, {you}', 'teach me, {you}'],
    ],
    dominate: [
      ['{you}, again from above', 'twice, {you}'],
      ['{you}, you do not look up', 'a pattern, {you}'],
      ['{you}, i take no pleasure in this', '{you}: change something'],
      ['{you}, this is beneath us both', 'go well, {you}', '{you}. please. another route'],
    ],
    streak: [['is there no one else', 'i have not started yet'], ['five. the air is clear', 'still waiting for a challenge'], ['eight. come, all of you at once', 'this is the view from the top']],
    flame: [['~{you}, you are giving them points'], ['~{you}, hold a position. any position'], ['~{you}. sit this one out']],
    flamed: [['~i heard you, {you}'], ['~you forget yourself, {you}'], ['~we will not speak of this again, {you}']],
  } },
  Naga: { temper: .3, bravado: .6, chatty: .3, lines: {
    join: ['...'],
    kill: ['burn.', 'ash.'],
    killPlayer: ['{you}. too close.', 'slow, {you}.'],
    death: ['hm.', '...'],
    revenge: ['{you}. done.'],
    idle: ['...'],
    defend: ['~{you} stays.'],
    leading: ['burning.'],
    trailing: ['hm.'],
    won: ['gg.'],
    lost: ['...gg.'],
  }, ladders: {
    deathAgain: [['{you}. again.'], ['{you}. i will remember.'], ['{you}. four.'], ['{you}. enough.'], ['{you}...', '.']],
    dominate: [['{you}. twice.'], ['{you}. ash again.'], ['{you}. stay away.'], ['{you}. nothing left to burn.']],
    streak: [['more.'], ['five. more.'], ['eight. all of it burns.']],
    flame: [['~{you}. enough dying.'], ['~{you}. again.'], ['~{you}. go.']],
    flamed: [['~...'], ['~{you}. careful.'], ['~{you}.']],
  } },
  // Grandmasters, 2500: a courteous one and a showman.
  Rajawali: { temper: .05, bravado: .4, chatty: .4, lines: {
    join: ['good game in advance', 'have fun everyone'],
    kill: ['gg', 'unlucky', 'nt'],
    killPlayer: ['{you} nt, close one', 'gg {you}', '{you} good peek, wrong timing'],
    death: ['ns', 'well played', 'good shot'],
    revenge: ['{you} gg, got one back', 'even now, {you}'],
    idle: ['~well played so far team', 'nice lobby'],
    defend: ['~hey, go easy on {you}', '~{you} is doing fine, we win as a team'],
    leading: ['good work team', 'nice round everyone'],
    trailing: ['~still winnable, heads up', '~gl team, one at a time', 'well played so far, you are ahead'],
    won: ['gg wp all', 'good game, thank you'],
    lost: ['gg wp, deserved', 'well played, good game'],
  }, ladders: {
    deathAgain: [
      ['{you} ns again, you are good', 'respect, {you}'],
      ['{you} three, very clean', 'you have my number today {you}'],
      ['{you} are you on a team? seriously good', 'ok {you}, i am studying you now'],
      ['{you} add me after this', 'i have no answer for {you} today'],
      ['{you} gg, i mean it', 'honour to lose to you, {you}', '{you} wp, again'],
    ],
    dominate: [
      ['{you} unlucky again', 'sorry {you}, gg'],
      ['{you} nt, you are getting closer', 'three, sorry {you}'],
      ['{you} try the other angle, honestly', 'hang in there {you}'],
      ['{you} no hard feelings', '{you} you will get me soon', 'gg {you}, respect for coming back'],
    ],
    streak: [['thank you for the games', 'sorry, in form today'], ['five, good fights all', 'feeling it today'], ['eight. sorry everyone', 'best game in a while, thanks all']],
    flame: [['~{you} no worries, try holding with me'], ['~{you} unlucky, stick together next one'], ['~{you} stay on me, i will cover you']],
    flamed: [['~fair point {you}, my bad'], ['~sorry {you}, will do better'], ['~understood {you}. lets just play']],
  } },
  Singa: { temper: .5, bravado: .9, chatty: .7, lines: {
    join: ['THE LION HAS ARRIVED', 'ladies and gentlemen, your winner is here'],
    kill: ['ROAR', 'and the crowd goes wild', 'put it on the highlight reel'],
    killPlayer: ['{you} thank you for coming', '{you} clip that', 'autograph later, {you}'],
    death: ['the crowd gasps', 'ok that was rude', 'cut that from the reel', 'wah lau'],
    revenge: ['{you} AND THE LION ROARS BACK', 'what a comeback. hello {you}'],
    idle: ['why so quiet, the show must go on', '~follow me, i know my good side'],
    defend: ['~leave {you} alone, every show needs extras'],
    leading: ['WHAT A PERFORMANCE', 'the crowd loves us'],
    trailing: ['every good show has a comeback', '~ok team, cue the music'],
    won: ['THANK YOU, THANK YOU, YOU HAVE BEEN A WONDERFUL AUDIENCE', 'gg, autographs at the exit'],
    lost: ['the critics will be kind', 'gg, bad lighting today'],
  }, ladders: {
    deathAgain: [
      ['{you} you are ruining my show', 'fine {you}, round three'],
      ['kns {you}!! not on camera lah', '{you} who is the star here'],
      ['{you} STOP UPSTAGING ME', 'somebody cut the feed. {you} again'],
      ['{you} this was supposed to be MY episode', 'knn {you}, my sponsors are watching'],
      ['and now a word from {you}, apparently', 'the {you} show, starring {you}', 'i need a new agent'],
    ],
    dominate: [
      ['{you} encore!', '{you} back for the sequel'],
      ['{you} the trilogy', 'they love it when i do that to {you}'],
      ['{you} my best supporting actor', '{you} we should tour'],
      ['{you} season finale', '{you} thank you for your service to my reel', 'give {you} a hand, everyone'],
    ],
    streak: [['UNSTOPPABLE', 'somebody stop me. no really, try'], ['FIVE. THE CROWD IS ON ITS FEET', 'are you not entertained'], ['EIGHT! RETIRE THE JERSEY', 'this is the greatest show on earth']],
    flame: [['~{you} you are ruining my highlight reel'], ['~{you} stop dying in my shot', '~walao {you}, the audience is watching'], ['~{you} you are fired from the show']],
    flamed: [['~{you} jealous is it'], ['~{you} talk to my agent'], ['~security, remove {you}']],
  } },
  // World champions, 3000: a good-humoured strongman and a teacher.
  Badang: { temper: .1, bravado: .7, chatty: .5, lines: {
    join: ['all of you together, can?', 'i go easy today. maybe'],
    kill: ['light work', 'like lifting a pebble', 'haha'],
    killPlayer: ['{you} good effort', 'eat more rice, {you}', '{you} again? come'],
    death: ['oh! good one', 'haha ok', 'one for you'],
    revenge: ['{you} there', 'ok {you}, we are friends again'],
    idle: ['anyone want to carry the rock next', '~stay behind me'],
    defend: ['~eh {you} is small only, give chance'],
    leading: ['light work', 'easy day'],
    trailing: ['ok, now i lift properly', '~never mind, i carry'],
    won: ['gg, good exercise', 'haha gg, thank you'],
    lost: ['gg! strong, all of you', 'haha ok gg, tomorrow again'],
  }, ladders: {
    deathAgain: [
      ['{you} wah, strong ah', 'ok {you}, now i try properly'],
      ['{you} three! what you eat?', 'haha {you}, ok ok'],
      ['{you} you lift also is it', 'eh {you}, serious now'],
      ['{you} come, we arm wrestle after', 'wah {you}. i bow'],
      ['{you} is the strong one today', 'ok {you} carries the rock', 'haha {you}, enough lah'],
    ],
    dominate: [
      ['{you} again? come', '{you} two, haha'],
      ['{you} rest first lah', '{you} drink water'],
      ['{you} i hold back, you still come', '{you} brave. i like'],
      ['{you} sit down, i buy you kopi', 'ok {you}, i use one hand', '{you} never give up, good'],
    ],
    streak: [['somebody help them', 'this is my warm-up'], ['five, like pebbles', 'still easy'], ['eight. ok now i am awake', 'who is next, come']],
    flame: [['~{you} eat first, then come back'], ['~{you} haha, again? stand behind me lah'], ['~{you} hold my shield, dont move']],
    flamed: [['~haha ok {you}'], ['~{you} you want to carry the rock or not'], ['~ok {you}, ok']],
  } },
  Mahaguru: { temper: 0, bravado: .6, chatty: .6, lines: {
    join: ['class is in session', 'pay attention, there will be a test'],
    kill: ['lesson one: cover', 'lesson two: do not reload in the open', 'see me after class'],
    killPlayer: ['{you}, you peeked the same corner twice', '{you}, crosshair at head height', 'homework for {you}: check your flanks'],
    death: ['correct answer', 'full marks', 'good. again'],
    revenge: ['{you}, and that is the model answer', 'revision, {you}'],
    idle: ['~hold the angle, do not chase', 'patience is also a skill'],
    defend: ['~{you} is learning. so should you'],
    leading: ['the class is doing well', 'as taught'],
    trailing: ['~revision time. stay together', 'a teachable moment'],
    won: ['class dismissed', 'gg. full marks'],
    lost: ['gg. the students have surpassed the teacher', 'well done. class dismissed'],
  }, ladders: {
    deathAgain: [
      ['{you} is my best student', 'excellent, {you}'],
      ['{you}, top of the class', 'three. {you} has done the reading'],
      ['{you}, you may teach the next lesson', 'i am taking notes, {you}'],
      ['{you}, i have nothing left to teach you', 'the chair is yours, {you}'],
      ['professor {you}', 'yes, {you}. i know. again', 'i am the student now, {you}'],
    ],
    dominate: [
      ['{you}, the same mistake twice', '{you}, we covered this'],
      ['{you}, extra class for you', 'three. {you}, are you revising at all'],
      ['{you}, i will go slower', '{you}: stop. look. then walk'],
      ['{you}, i am calling your parents', '{you}, repeat the year', 'attendance is not enough, {you}'],
    ],
    streak: [['any questions so far', 'the syllabus is long'], ['five. pop quiz', 'this will be in the exam'], ['eight. class average is concerning', 'lecture hall is quiet today']],
    flame: [['~{you}, see me after class'], ['~{you}, the same mistake five times is a choice'], ['~{you}: stop, look, then walk. write it down']],
    flamed: [['~a bold answer, {you}. wrong, but bold'], ['~{you}, detention'], ['~{you}, out of my classroom']],
  } },
};

export const BOT_CHAT = {
  /** Seconds between an event and the line, drawn between the two: nobody types at once. */
  typing: [1.2, 3],
  /** Seconds one bot stays quiet after a line, and the whole chat after any line. */
  again: 12, anyone: 3,
  /** How readily each event is spoken of, times the character's chattiness (a flame: times its temper). */
  weight: { join: 1, kill: .45, killPlayer: 1.2, streak: 1.4, death: .5, deathAgain: 1.6, dominate: 1.6, revenge: 1.6, idle: 1, flame: 2.5, flamed: 2, defend: 1.5, leading: 1, trailing: 1.2, won: 1.5, lost: 1.5 } as Record<ChatEvent, number>,
  /** Kills in one life at which a run is worth a word, a step of the ladder each. */
  streaks: [3, 5, 8],
  /** Consecutive deaths to one enemy that make it personal (the ladder's first step), and likewise kills of one. */
  personal: 2,
  /**
   * A teammate is feeding once it has died `deaths` times and that is more than `ratio` times its kills. The whole
   * chat flames at most once in `flameAgain` seconds. Only one with less temper than `cool` steps in for the one
   * flamed, and only one with a temper of `hot` or more flames at all.
   */
  feeding: { deaths: 4, ratio: 2 }, flameAgain: 25, cool: .25, hot: .15,
  /** A side is leading or trailing by this share of the score that ends the match; alone, by this many kills. */
  margin: .25, kills: 4,
  /** Seconds into a match in which the named bots say hello, and the seconds between idle remarks, each drawn between two. */
  hello: [2, 9], idle: [40, 90],
  /** At the end of a match, at most this many of them have a last word. */
  lastWords: 3,
} as const;

const laddered = (event: ChatEvent): event is ChatLadder => (CHAT_LADDERS as readonly string[]).includes(event);
/** The pool a character draws from for an event; `step` counts from 0 up a ladder and stays on its last rung. */
export function chatPool(character: BotCharacter, event: ChatEvent, step = 0): Pool {
  if (!laddered(event)) return character.lines[event] ?? [];
  const rungs = character.ladders[event] ?? [];
  return rungs[Math.max(0, Math.min(rungs.length - 1, Math.floor(step)))] ?? [];
}
/** Whether somebody with this score is feeding the other side. */
export const isFeeding = (kills: number, deaths: number) => deaths >= BOT_CHAT.feeding.deaths && deaths > kills * BOT_CHAT.feeding.ratio;

export interface ChatLine { text: string; channel: ChatChannel; delay: number }
export interface ChatOffer {
  /** The other party's name, for `{you}`. */
  you?: string;
  /** Whether the match has teams: without them no line is addressed to one. */
  teams?: boolean;
  /** How far up the event's ladder this is, from 0. */
  step?: number;
  /** A line in an exchange already under way: it does not wait for the chat to go quiet. */
  answer?: boolean;
  /** Typed at once, as the match ends. */
  now?: boolean;
}
/**
 * Decides whether a character speaks and in what words: never the same line
 * twice running from one bot, never a bot talking over itself, never the
 * whole chat at once. Seeded.
 */
export function createChatDirector(random: () => number) {
  const quietUntil = new Map<string, number>(), last = new Map<string, string>();
  let anyoneAfter = -Infinity;
  return {
    offer(id: string, character: BotCharacter, event: ChatEvent, now: number, { you = '', teams = true, step = 0, answer = false, now: atOnce = false }: ChatOffer = {}): ChatLine | undefined {
      const pool = chatPool(character, event, step);
      if (!pool.length || !answer && (now < (quietUntil.get(id) ?? -Infinity) || now < anyoneAfter)) return undefined;
      // A flame is as likely as the bot is hot-tempered; anything else as it is talkative, and an answer at least evens.
      if (random() >= (event === 'flame' ? character.temper : Math.max(character.chatty, answer ? .5 : 0)) * BOT_CHAT.weight[event]) return undefined;
      // A line about somebody needs somebody to be about, and one for the team a team to read it.
      const key = `${id}:${event}`, fits = pool.filter(line => (you || !line.includes('{you}')) && (teams || !line.startsWith('~')) && (pool.length === 1 || line !== last.get(key)));
      if (!fits.length) return undefined;
      const line = fits[Math.floor(random() * fits.length)], [low, high] = BOT_CHAT.typing;
      last.set(key, line); quietUntil.set(id, now + BOT_CHAT.again); anyoneAfter = now + BOT_CHAT.anyone;
      const team = line.startsWith('~');
      return { text: (team ? line.slice(1) : line).replaceAll('{you}', you), channel: team ? 'team' : 'all', delay: atOnce ? 0 : low + random() * (high - low) };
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
