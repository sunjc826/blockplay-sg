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
 * `leading` and `trailing` are about the score; `won` and `lost` are typed as the match ends. `taunted`, `praised`
 * and `hushed` answer a player's callout: an insult, a compliment, and being told to shut up (`{you}` is the player).
 */
export const CHAT_EVENTS = ['join', 'kill', 'killPlayer', 'death', 'revenge', 'idle', 'defend', 'leading', 'trailing', 'won', 'lost', 'taunted', 'praised', 'hushed'] as const;
/**
 * Moments that build: each has a pool for every step, and past the last step the last pool goes round.
 * `deathAgain`: killed by the same enemy the 2nd, 3rd, 4th, 5th, and 6th time or more running.
 * `dominate`: killing the same enemy the 2nd, 3rd, 4th, and 5th time or more running.
 * `streak`: 3, 5 and 8 kills in one life.
 * `flame`: calling out the same feeding teammate the 1st, 2nd, and 3rd time or more; `flamed`: answering it.
 */
export const CHAT_LADDERS = ['deathAgain', 'dominate', 'streak', 'flame', 'flamed'] as const;
export type ChatLadder = typeof CHAT_LADDERS[number];
/** `rival` is a line from a rivalry (BOT_RIVALRIES), and `manners` one that goes with something it does (bot-manners): the pool comes with the offer. */
export type ChatEvent = typeof CHAT_EVENTS[number] | ChatLadder | 'rival' | 'manners';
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
    taunted: ['{you} sorry! what did i do', 'eh {you} dont scold me leh', '{you} ok ok i am bad, i know'],
    praised: ['{you} thank you!! really?', 'wah {you} said nice shot to ME', '{you} i screenshot this'],
    hushed: ['ok sorry {you}, i keep quiet', '{you} sorry sorry, shutting up'],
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
    join: ['ez lobby, all trash', '~dont feed pls, i not your babysitter', 'who here actually got hands', 'lets go fast i got tuition later'],
    kill: ['EZ', 'sit down lah trash', 'free', 'bot', 'so noob for what'],
    killPlayer: ['{you} EZ CLAP', '{you} uninstall lah', '{you} play with your feet is it', '{you} siao ah, stand there for what', '{you} your aim like my ah ma', '{you} your mother play better than you', '{you} go home ask your mother teach you'],
    death: ['lag', 'walao eh', 'knn my mouse lah', 'wtf', '~where is my team?? kns', 'ccb lucky shot', 'screen freeze lah nabei', 'fk your mom lah'],
    revenge: ['{you} HOW NOW BROWN COW', 'HAHA {you} EAT SHIT', 'knn {you} got lucky just now only', '{you} sit down and shut up', '{you} your mother say hi'],
    idle: ['~why nobody push sia, all scared is it', 'this lobby all bots is it', '~i carry, you all follow', 'sian, too easy', 'server full of noobs'],
    defend: ['~eh leave {you} alone, flame me la, see what happens'],
    leading: ['EZ GAME EZ LIFE', 'told you i carry', 'other team go back tutorial lah'],
    trailing: ['~team so useless', 'knn my team all sleeping', '~report all of you', 'i 1v9 here sia'],
    won: ['gg ez', 'too easy, next', 'ez noobs, go cry', 'gg ez, go cry to your mother'],
    lost: ['team diff', 'kns game, i got no team', 'gg my team all bots', 'whatever, trash game'],
    taunted: ['{you} talk so much, 1v1 lah', 'knn {you} say that to my face', '{you} check scoreboard before you bark', 'fk you {you}, noob also dare to talk', '{you} your mother lah'],
    praised: ['{you} obviously lah, i am cracked', 'finally {you} got eyes', '{you} watch and learn, noob'],
    hushed: ['{you} you shut up lah', 'knn {you} who are you to tell me', 'fine. mute me, still trash, {you}', '{you} cannot handle the truth is it'],
  }, ladders: {
    deathAgain: [
      ['walao {you} again', '{you} lucky only lah', 'wtf {you}'],
      ['KNN {you} AGAIN', 'ccb {you} camping whole day', '{you} HACKER', '{you} no life sweat', 'fk your mother {you}'],
      ['nabei {you} WALLHACK CONFIRM', 'REPORT {you}', 'wtf {you} si beh lucky, 4 times??', '{you} tryhard pcb'],
      ['{you} KNNBCCB', 'THIS GAME IS BROKEN', '{you} NO LIFE IS IT', '~TEAM DO SOMETHING LEH', 'FKING {you} EVERYWHERE', 'FK YOU AND FK YOUR MOTHER {you}'],
      ['...', 'whatever {you}', 'i not even trying already', '{you} happy now? go touch grass', 'asdfghjkl', 'knn i go play another game'],
    ],
    dominate: [
      ['{you} again, EZ', '{you} free kill', '{you} walk into bullet for what', '{you} i fk your mom, then i fk your kd'],
      ['{you} my personal ATM', '{you} 3 times liao, still come', '{you} you paying me is it'],
      ['{you} uninstall confirm', 'wah {you} really cannot is it', '{you} your keyboard spoil ah'],
      ['{you} i own you', '{you} go play masak-masak lah', 'somebody help {you}, so pathetic', '{you} just quit lah, save face', '{you} even your mother give up on you'],
    ],
    streak: [['im cracked today', 'who say i noob', 'all of you free'], ['UNSTOPPABLE', 'all of you trash', 'lobby full of bots sia'], ['IM THE BEST IN SINGAPORE', 'clip it. CLIP IT', 'all of you go uninstall']],
    flame: [
      ['~{you} can dont feed or not', '~wtf {you} how many times already', '~{you} you blind is it'],
      ['~knn {you} die again', '~{you} uninstall pls', '{you} is on my team, thats why we losing', '~{you} brain never download is it'],
      ['~{you} REPORTED', '~ccb {you} just stay in spawn lah', '~{you} you working for them is it', '~{you} useless until like that', '~{you} your mother know you play like this?'],
    ],
    flamed: [['~{you} you say who', '~{you} check your own score first lah'], ['~ccb {you} i carrying ok', '~{you} 1v1 me now, talk so much'], ['~{you} BLOCKED', '~knn {you} talk somemore', '~{you} shut up lah trash']],
  } },
  // Stars, 1600: a trickster and a quiet one.
  Kancil: { temper: .2, bravado: .6, chatty: .7, lines: {
    join: ['catch me if you can, slowpokes', 'small but fast. you all big and stupid'],
    kill: ['too slow', 'boo', 'behind you. well, was.', 'blind ah', 'so easy to sneak, paiseh'],
    killPlayer: ['{you} never check corners, deserve', 'hello {you}, goodbye {you}', '{you} eyes for decoration is it', '{you} headphones spoil ah', '{you} your mother never teach you look both ways?'],
    death: ['ok ok, good one', 'aiyah', 'you got lucky lah', 'basket', 'chey, i wasnt ready'],
    revenge: ['{you} told you i will be back', 'one each, {you}. dont get cocky', '{you} surprise, idiot'],
    idle: ['so quiet. everybody hiding like chickens?', '~i go round the back', 'you all walk so loud, like elephants'],
    defend: ['~eh {you} is trying, give chance'],
    leading: ['cannot catch us, too slow', 'so far so easy', 'they still looking the wrong way haha'],
    trailing: ['ok ok, time to play properly', '~never mind, we sneak back', 'enjoy it while it lasts'],
    won: ['gg, too slow', 'hehe gg, blind people', 'gg, check your corners next time'],
    lost: ['gg, you caught me this time', 'ok lah gg, lucky'],
    taunted: ['{you} big mouth, slow legs', 'say it again when you can find me, {you}', '{you} barking at the wrong bush'],
    praised: ['{you} thanks, you never saw it coming', 'hehe {you}, i know'],
    hushed: ['ok {you}, silent like always. you wont hear me coming', 'shh. fine, {you}'],
  }, ladders: {
    deathAgain: [
      ['{you} ok you learnt my tricks', 'eh {you} not bad, for once'],
      ['{you} you following me is it, stalker', 'three. ok {you}, i see you'],
      ['{you} stop reading my mind, creepy', 'i need new tricks for {you}'],
      ['{you} teach me lah', 'ok {you} wins, i change route', '{you} no life, memorise my path'],
      ['{you} is the mousedeer now', 'i give up hiding from {you}', 'yes yes {you}, very clever, clap clap'],
    ],
    dominate: [
      ['{you} same corner again, stupid', 'two for me, {you}'],
      ['{you} still not checking? really?', 'hat-trick on {you}, too free'],
      ['{you} i can do this all day', '{you} want a hint? turn around'],
      ['{you} ok i feel bad. no i dont', 'poor {you}, so blur', '{you} try looking behind, genius', '{you} i sneak past your mother also'],
    ],
    streak: [['still cannot catch me', 'anyone else? no?'], ['five and counting, all blind', 'too easy to hide from you people'], ['eight! somebody look behind you', 'ok now i am showing off']],
    flame: [['~{you} you running into them on purpose?'], ['~{you} try going round, not through, blur king'], ['~{you} follow me lah, you clearly cannot think']],
    flamed: [['~relax {you}, it is a game'], ['~{you} catch me first then talk'], ['~ok {you}, noted, bye, loser']],
  } },
  Helang: { temper: .1, bravado: .3, chatty: .3, lines: {
    join: ['gl'],
    kill: ['seen.', 'one.', 'slow.'],
    killPlayer: ['{you}, you stood still.', 'saw you from far, {you}.', '{you}. easy target.'],
    death: ['nice shot.', 'fair.'],
    revenge: ['{you}. even.'],
    idle: ['~watching the long lane', 'quiet.'],
    defend: ['~enough. leave {you}.'],
    leading: ['ahead.'],
    trailing: ['~focus.', 'behind.'],
    won: ['gg.'],
    lost: ['gg. well shot.'],
    taunted: ['{you}. noise.', '{you}. talk less. aim more.'],
    praised: ['{you}. thanks.', 'noted, {you}.'],
    hushed: ['{you}. gladly.', '.'],
  }, ladders: {
    deathAgain: [['{you}. noted.'], ['good eye, {you}.'], ['{you}. you see further than me.'], ['{you}. respect.'], ['{you}.']],
    dominate: [['{you}. again.'], ['{you}. move.'], ['{you}. same spot.'], ['{you}. learn.']],
    streak: [['clear skies.'], ['five.'], ['eight. nothing moves.']],
    flame: [['~{you}. stop peeking that lane.'], ['~{you}. again.'], ['~{you}. stay back.']],
    flamed: [['~noted, {you}.'], ['~heard, {you}.'], ['~.']],
  } },
  // Aces, 1800: a proud one with a temper, and a smooth talker.
  Harimau: { temper: .7, bravado: .8, chatty: .6, lines: {
    join: ['this is my jungle. you are all food', 'who wants to die first'],
    kill: ['prey.', 'next one', 'weak', 'pathetic', 'not even a snack'],
    killPlayer: ['{you} is that all? trash', 'kneel, {you}', '{you} come again if you dare, coward', '{you} you fight like a house cat', '{you} your mother hits harder'],
    death: ['hmph', 'you will pay for that', 'cheap shot, coward', 'knn', 'from behind. of course'],
    revenge: ['{you} remember your place, insect', 'that is what happens, {you}', '{you} now stay dead'],
    idle: ['come out and fight, cowards', '~stop hiding and push with me, useless', 'i smell fear'],
    defend: ['~{you} is under my protection. shut up'],
    leading: ['as it should be', 'bow, all of you', 'you are not worth my time'],
    trailing: ['~useless, all of you. follow me', 'this is not over', '~i am surrounded by idiots'],
    won: ['gg. know your place', 'the jungle is mine', 'weak, all of you'],
    lost: ['hmph. my team failed me', 'next time. remember this', 'carried by luck, all of you'],
    taunted: ['{you} you dare speak to me', '{you} i will make you eat those words', 'big talk from prey, {you}', 'fk your mother {you}, come here and say it'],
    praised: ['{you} of course it was', 'i know, {you}. kneel anyway'],
    hushed: ['{you} nobody silences the tiger', 'you will regret that, {you}', 'fine. i let my claws talk, {you}'],
  }, ladders: {
    deathAgain: [
      ['{you} you dare, twice?', 'luck, {you}. nothing more'],
      ['{you}!! i am coming for you', 'enough. {you} is mine', '{you} coward, face me'],
      ['nabei {you}, wait there', '{you} FIGHT ME PROPERLY', 'ccb {you} hiding like a rat'],
      ['{you} I WILL FIND YOU', 'knn {you} stand still', 'KNNBCCB {you}', 'FK YOUR MOTHER {you}'],
      ['...{you}.', 'this jungle is cursed', '{you}, who taught you', 'i do not want to talk about {you}'],
    ],
    dominate: [
      ['{you} again. weak', '{you} twice now, pathetic'],
      ['{you} you are my meal today', 'stay down, {you}'],
      ['{you} still coming? brave. stupid', '{you} learn fear'],
      ['{you} i am getting bored of you', '{you} send someone stronger', 'even prey runs, {you}. you are dumber than prey', '{you} send your mother next, she got more guts'],
    ],
    streak: [['nobody here can stop me', 'the tiger eats well today'], ['five. is that all of you', 'kneel, trash'], ['EIGHT. THIS IS MY JUNGLE', 'none of you are worthy']],
    flame: [
      ['~{you} you are embarrassing me', '~{you} stay behind me if you cannot fight'],
      ['~nabei {you}, die somewhere else', '~{you} again?? useless trash'],
      ['~{you} do not speak to me', '~{you} you fight for them now is it', '~{you} i have seen goats fight better'],
    ],
    flamed: [['~{you} watch your mouth', '~say that again {you}', '~fk you {you}'], ['~{you} i have more kills than you have brain cells'], ['~{you}. after this match. outside']],
  } },
  Buaya: { temper: .2, bravado: .7, chatty: .8, lines: {
    join: ['hello hello, anyone single here', 'play nice ah, i bruise easily'],
    kill: ['sorry ah, nothing personal', 'you looked lonely', 'was it good for you', 'next customer'],
    killPlayer: ['{you} we should stop meeting like this', '{you} call me', '{you} finish so fast? typical', '{you} dont worry, happens to everybody', '{you} say hi to your mother for me', '{you} your mother got my number'],
    death: ['aiyo, so rough', 'ok that one hurt my feelings', 'steady lah', 'wah piang', 'at least buy me a drink first'],
    revenge: ['{you} i missed you too', 'see {you}, i always come back', '{you} my turn on top', '{you} your mother said i will be back'],
    idle: ['so boring, somebody talk dirty to me', '~after this supper anyone?', 'this lobby got no chemistry'],
    defend: ['~eh dont bully {you} lah, come {you} sit with me'],
    leading: ['winning and good looking, what to do', 'too smooth', 'you all trying so hard, so cute'],
    trailing: ['~never mind team, we are still prettier', 'ok ok i stop flirting and play'],
    won: ['gg, drinks on the losers', 'gg, call me', 'gg, i was gentle', 'gg, tell your mothers i said hello'],
    lost: ['gg, you all play so rough', 'lost the game, won some hearts'],
    taunted: ['{you} so feisty, i like', 'aiyo {you}, flirt properly lah', '{you} your mother said the same thing last night'],
    praised: ['{you} stop, i am blushing', 'you too, {you}. call me'],
    hushed: ['{you} playing hard to get again', 'ok {you}, the silent treatment. kinky', 'fine, {you}. you will miss my voice'],
  }, ladders: {
    deathAgain: [
      ['{you} you really like me hor', '{you} playing hard to get'],
      ['{you} three dates already, where is this going', 'aiyo {you} so clingy'],
      ['{you} ok this is getting serious', '{you} obsessed with me is it'],
      ['{you} i need some space, psycho', 'it is not me {you}, it is you'],
      ['{you} we are basically married', 'fine {you}, you win, i am yours', '{you} at least buy me dinner'],
    ],
    dominate: [
      ['{you} back so soon? miss me?', '{you} second date'],
      ['{you} cannot stay away hor', '{you} so desperate'],
      ['{you} people will talk', '{you} no shame, keep coming back'],
      ['{you} this is a bit much even for me', '{you} have some self respect lah', 'ok {you}, we should see other people'],
    ],
    streak: [['so many admirers today', 'one at a time please'], ['five hearts broken', 'i am on fire, somebody hold me'], ['eight! i am too much for this lobby', 'take a number, all of you']],
    flame: [['~{you} darling, the enemy is that way'], ['~{you} you go down faster than my ex'], ['~{you} sayang, maybe just watch']],
    flamed: [['~aiyo {you} dont be like that'], ['~{you} so fierce, i like'], ['~ok {you}, jealous people talk the most']],
  } },
  // Masters, 2000: lofty and cold.
  Garuda: { temper: .1, bravado: .5, chatty: .4, lines: {
    join: ['good luck to all. you will need it', 'let us begin. try to last'],
    kill: ['from above.', 'as expected', 'too exposed', 'amateur', 'disappointing'],
    killPlayer: ['{you}, look up next time', '{you}: is this your first day', '{you}, i expected nothing and still', '{you}: your left side was open. so was the rest'],
    death: ['well played', 'i allowed that', 'interesting', 'enjoy it. it will not happen twice'],
    revenge: ['{you}, balance restored', 'as i said, {you}', '{you}, back to your level'],
    idle: ['i am waiting. bored', '~hold here. let them come', 'is anybody here actually good'],
    defend: ['~{you} will learn. let them be'],
    leading: ['as expected', 'the view is good from up here', 'you are all so far below'],
    trailing: ['a temporary matter', '~steady. it turns now', '~i cannot do everything myself'],
    won: ['well played. it was never in doubt', 'gg. you were adequate targets'],
    lost: ['well played. you earned it', 'gg. my team did not deserve me'],
    taunted: ['{you}, how quaint', 'i do not hear things from that far below, {you}', '{you}, is that the best you have'],
    praised: ['naturally, {you}', '{you}, you have taste at least'],
    hushed: ['{you}, as you wish. the results will speak', 'very well, {you}. silence suits the defeated'],
  }, ladders: {
    deathAgain: [
      ['{you}, you have my attention', 'twice. well done, {you}'],
      ['{you}. three. i was wrong about you', 'curious, {you}'],
      ['{you}, who are you', 'i did not allow that one, {you}'],
      ['{you}. i concede you are good', 'the sky is yours today, {you}'],
      ['{you}. again. of course', 'i have stopped counting, {you}', 'teach me, {you}'],
    ],
    dominate: [
      ['{you}, again from above', 'twice, {you}. try harder'],
      ['{you}, you do not look up. or think', 'a pattern, {you}'],
      ['{you}, i take no pleasure in this. a little', '{you}: change something. anything'],
      ['{you}, this is beneath us both', '{you}, perhaps another hobby', '{you}. please. you are embarrassing yourself'],
    ],
    streak: [['is there no one else', 'i have not started yet'], ['five. the air is clear', 'still waiting for a challenge'], ['eight. come, all of you at once', 'this lobby is beneath me']],
    flame: [['~{you}, you are giving them points'], ['~{you}, hold a position. any position'], ['~{you}. sit this one out. and the next']],
    flamed: [['~i heard you, {you}'], ['~you forget yourself, {you}'], ['~{you}, the ground is where you belong']],
  } },
  Naga: { temper: .3, bravado: .6, chatty: .3, lines: {
    join: ['...'],
    kill: ['burn.', 'ash.', 'nothing.', 'weak.'],
    killPlayer: ['{you}. too close.', 'slow, {you}.', '{you}. worthless.'],
    death: ['hm.', '...'],
    revenge: ['{you}. done.'],
    idle: ['...'],
    defend: ['~{you} stays.'],
    leading: ['burning.'],
    trailing: ['hm.'],
    won: ['gg. ash, all of you.'],
    lost: ['...gg.'],
    taunted: ['{you}. careful.', '{you}. burn.'],
    praised: ['{you}. hm.', '.'],
    hushed: ['{you}. ...', '...'],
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
    taunted: ['{you} all good, gl', 'haha fair, {you}. good luck'],
    praised: ['{you} thank you, you too', 'cheers {you}, wp'],
    hushed: ['{you} sure, sorry for the noise', 'understood {you}, gl hf'],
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
    join: ['THE LION HAS ARRIVED', 'ladies and gentlemen, your winner is here. the rest of you are extras'],
    kill: ['ROAR', 'and the crowd goes wild', 'put it on the highlight reel', 'another nobody', 'who was that? nobody cares'],
    killPlayer: ['{you} thank you for coming', '{you} clip that, tag your mother', 'autograph later, {you}', '{you} you just got famous for dying', '{you} your mother is my biggest fan'],
    death: ['the crowd gasps', 'ok that was rude', 'cut that from the reel', 'wah lau', 'kns who let the extra shoot'],
    revenge: ['{you} AND THE LION ROARS BACK', 'what a comeback. hello {you}', '{you} back to the audience where you belong'],
    idle: ['why so quiet, the show must go on', '~follow me, i know my good side', 'this lobby got no star power except me'],
    defend: ['~leave {you} alone, every show needs extras'],
    leading: ['WHAT A PERFORMANCE', 'the crowd loves us', 'other team, you are background actors'],
    trailing: ['every good show has a comeback', '~ok team, cue the music', '~my supporting cast is trash'],
    won: ['THANK YOU, THANK YOU, YOU HAVE BEEN A WONDERFUL AUDIENCE', 'gg, autographs at the exit', 'gg, losers pay for the afterparty'],
    lost: ['the critics will be kind', 'gg, bad lighting today', 'gg, i was carrying amateurs'],
    taunted: ['{you} a heckler! security!', '{you} buy a ticket before you talk', 'the audience may not speak to the star, {you}', '{you} your mother wants a refund on you'],
    praised: ['{you} THANK YOU, I KNOW', 'finally {you} recognises talent', '{you} tell your friends'],
    hushed: ['{you} YOU CANNOT SILENCE ART', 'fine {you}, the show goes on mute', '{you} everyone is a critic'],
  }, ladders: {
    deathAgain: [
      ['{you} you are ruining my show', 'fine {you}, round three'],
      ['kns {you}!! not on camera lah', '{you} who is the star here', 'fk your mom {you}, that was my close-up'],
      ['{you} STOP UPSTAGING ME', 'somebody cut the feed. {you} again', 'ccb {you} this is MY stage'],
      ['{you} this was supposed to be MY episode', 'knn {you}, my sponsors are watching'],
      ['and now a word from {you}, apparently', 'the {you} show, starring {you}', 'i need a new agent'],
    ],
    dominate: [
      ['{you} encore!', '{you} back for the sequel'],
      ['{you} the trilogy', 'they love it when i do that to {you}'],
      ['{you} my best supporting actor', '{you} professional victim'],
      ['{you} season finale', '{you} thank you for your service to my reel', 'give {you} a hand, everyone. so brave. so bad', '{you} your mother is watching, wave'],
    ],
    streak: [['UNSTOPPABLE', 'somebody stop me. no really, try'], ['FIVE. THE CROWD IS ON ITS FEET', 'are you not entertained, peasants'], ['EIGHT! RETIRE THE JERSEY', 'this is the greatest show on earth']],
    flame: [['~{you} you are ruining my highlight reel'], ['~{you} stop dying in my shot', '~walao {you}, the audience is watching'], ['~{you} you are fired from the show', '~{you} even the extras are laughing']],
    flamed: [['~{you} jealous is it'], ['~{you} talk to my agent'], ['~security, remove {you}']],
  } },
  // World champions, 3000: a good-humoured strongman and a teacher.
  Badang: { temper: .1, bravado: .7, chatty: .5, lines: {
    join: ['all of you together, can?', 'i go easy today. maybe'],
    kill: ['light work', 'like lifting a pebble', 'haha', 'so weak one', 'you never eat is it'],
    killPlayer: ['{you} good effort. still weak', 'eat more rice, {you}', '{you} again? come', '{you} skinny arms, cannot aim', '{you} your mother never feed you is it'],
    death: ['oh! good one', 'haha ok', 'one for you'],
    revenge: ['{you} there', 'ok {you}, we are friends again'],
    idle: ['anyone want to carry the rock next', '~stay behind me'],
    defend: ['~eh {you} is small only, give chance'],
    leading: ['light work, easy day', 'other team so light, like paper'],
    trailing: ['ok, now i lift properly', '~never mind, i carry'],
    won: ['gg, good exercise', 'haha gg, thank you'],
    lost: ['gg! strong, all of you', 'haha ok gg, tomorrow again'],
    taunted: ['{you} haha, small one talk big', '{you} come lah, i wait', '{you} so much energy, eat already ah'],
    praised: ['{you} haha thank you', '{you} you also not bad lah'],
    hushed: ['{you} ok ok, haha', 'ok {you}, i lift quietly'],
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
    join: ['class is in session', 'pay attention, there will be a test. most of you will fail'],
    kill: ['lesson one: cover', 'lesson two: do not reload in the open', 'see me after class', 'F.', 'did you even study'],
    killPlayer: ['{you}, you peeked the same corner twice', '{you}, crosshair at head height. your own head, apparently', 'homework for {you}: learn the game', '{you}, zero marks'],
    death: ['correct answer', 'full marks', 'good. again', 'even a broken clock'],
    revenge: ['{you}, and that is the model answer', 'revision, {you}', '{you}, sit back down'],
    idle: ['~hold the angle, do not chase', 'patience is also a skill. none of you have it', 'i have taught furniture that learned faster'],
    defend: ['~{you} is learning. so should you'],
    leading: ['the class is doing well', 'as taught', 'the other class is failing the year'],
    trailing: ['~revision time. stay together', 'a teachable moment', '~i cannot learn it for you'],
    won: ['class dismissed', 'gg. full marks', 'gg. remedial class for the losers'],
    lost: ['gg. the students have surpassed the teacher', 'well done. class dismissed'],
    taunted: ['{you}, hands up before you speak', '{you}, interesting theory. wrong', 'detention, {you}', '{you}, i taught your mother. she also failed'],
    praised: ['{you}, thank you. now take notes', 'correct, {you}. one mark'],
    hushed: ['{you}, the lesson continues in silence', 'very well, {you}. written exam then'],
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
      ['{you}, i will go slower. and use small words', '{you}: stop. look. then walk'],
      ['{you}, i am calling your parents', '{you}, repeat the year', '{you}, some people are just not academic', '{you}, your mother came for parent-teacher night. we both cried'],
    ],
    streak: [['any questions so far', 'the syllabus is long'], ['five. pop quiz', 'this will be in the exam'], ['eight. class average is concerning', 'lecture hall is quiet today']],
    flame: [['~{you}, see me after class'], ['~{you}, the same mistake five times is a choice'], ['~{you}: stop, look, then walk. write it down', '~{you}, i am lowering the class average for you']],
    flamed: [['~a bold answer, {you}. wrong, but bold'], ['~{you}, detention'], ['~{you}, out of my classroom']],
  } },
};

export const BOT_CHAT = {
  /** Seconds between an event and the line, drawn between the two: nobody types at once. */
  typing: [1.2, 3],
  /** Seconds one bot stays quiet after a line, and the whole chat after any line. */
  again: 12, anyone: 3,
  /** How readily each event is spoken of, times the character's chattiness (a flame: times its temper). */
  weight: { join: 1, kill: .45, killPlayer: 1.2, streak: 1.4, death: .5, deathAgain: 1.6, dominate: 1.6, revenge: 1.6, idle: 1, flame: 2.5, flamed: 2, defend: 1.5, leading: 1, trailing: 1.2, won: 1.5, lost: 1.5, taunted: 2, praised: 2, hushed: 2, rival: 2, manners: 20 } as Record<ChatEvent, number>,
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
  /** Told to shut up, at most this many answer back, and then nobody types for this many seconds or until asked to. */
  backchat: 2, hush: 240,
} as const;

const laddered = (event: ChatEvent): event is ChatLadder => (CHAT_LADDERS as readonly string[]).includes(event);
/** The pool a character draws from for an event; `step` counts from 0 up a ladder and stays on its last rung. */
export function chatPool(character: BotCharacter, event: ChatEvent, step = 0): Pool {
  if (event === 'rival' || event === 'manners') return [];
  if (!laddered(event)) return character.lines[event] ?? [];
  const rungs = character.ladders[event] ?? [];
  return rungs[Math.max(0, Math.min(rungs.length - 1, Math.floor(step)))] ?? [];
}
/**
 * Whether a line is crude: it swears or goes for somebody's mother. A player who has asked for a clean chat is not
 * shown these (bot-chat-setting); the banter around them stays.
 */
const CRUDE = /\b(knn\w*|ccb|pcb|nabei|kns|wtf|shit|fk\w*|mothers?|ah ma)\b/i;
export const isCrudeChat = (text: string) => CRUDE.test(text);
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
  /** The lines to draw from, in place of the character's own for the event: a rivalry's. */
  pool?: Pool;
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
    offer(id: string, character: BotCharacter, event: ChatEvent, now: number, { you = '', teams = true, step = 0, answer = false, now: atOnce = false, pool: given }: ChatOffer = {}): ChatLine | undefined {
      const pool = given ?? chatPool(character, event, step);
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
 * Pairs of the named who have it in for each other. When one kills the other, the killer has a line for exactly
 * that and the fallen an answer, in place of what either would say of anybody else. Each name is in one pair.
 */
export interface BotRivalry { pair: readonly [string, string]; lines: Readonly<Record<string, { kill: Pool; death: Pool }>> }
export const BOT_RIVALRIES: readonly BotRivalry[] = [
  // The mousedeer and the crocodile of the old story: one tricks, the other never learns.
  { pair: ['Kancil', 'Buaya'], lines: {
    Kancil: { kill: ['Buaya still counting your friends in the river?', 'tricked you again Buaya, every time', 'Buaya big mouth, small brain'], death: ['ok Buaya, even a log gets lucky', 'Buaya bit me?? cannot be'] },
    Buaya: { kill: ['Kancil, finally. come here, small one', 'who is counting now, Kancil', 'Kancil sayang, crocodiles are patient'], death: ['Kancil you little rat, wait', 'aiyo Kancil, same trick again'] },
  } },
  // Two big cats, one stage.
  { pair: ['Harimau', 'Singa'], lines: {
    Harimau: { kill: ['Singa, a circus cat. sit', 'there is one king here, Singa', 'roar now, Singa. go on'], death: ['Singa!! clown, that changes nothing', 'knn Singa, you and your stupid show'] },
    Singa: { kill: ['Harimau, the people have chosen', 'and the tiger goes down! Harimau, smile for the camera', 'Harimau stripes are so last season'], death: ['Harimau you brute, not the face', 'kns Harimau, no sense of theatre'] },
  } },
  // Sky and fire.
  { pair: ['Garuda', 'Naga'], lines: {
    Garuda: { kill: ['Naga. worms belong in the ground', 'the sky wins again, Naga', 'crawl back, Naga'], death: ['Naga. you were below me a moment ago', 'that fire was luck, Naga'] },
    Naga: { kill: ['Garuda. feathers burn.', 'Garuda. come down.', 'Garuda. ash falls too.'], death: ['Garuda. next time.', 'Garuda...'] },
  } },
  // Strength and brains.
  { pair: ['Badang', 'Mahaguru'], lines: {
    Badang: { kill: ['Mahaguru haha, books cannot block', 'Mahaguru teacher, lift this', 'Mahaguru i never do homework, still win'], death: ['wah Mahaguru, ok, one mark for you', 'Mahaguru read that in a book is it'] },
    Mahaguru: { kill: ['Badang, muscles are not a personality', 'Badang: think first. try it once', 'Badang, strong back, weak mind. textbook'], death: ['crude, Badang. effective, but crude', 'Badang, that was not in the syllabus'] },
  } },
  // The two worst players in the lobby, each sure the other is worse.
  { pair: ['Blur', 'Sotong'], lines: {
    Blur: { kill: ['Sotong HAHA even you i can kill', 'Sotong free kill, thanks ah', 'Sotong uninstall lah, embarrassing'], death: ['KNN SOTONG?? I DIE TO SOTONG??', 'fk lah Sotong, that one dont count', 'Sotong hacker confirm'] },
    Sotong: { kill: ['Blur sorry! oh it is you. less sorry', 'Blur i think i am better than you now', 'eh Blur i did it'], death: ['ok Blur, no need to shout', 'Blur why so angry always'] },
  } },
  // Two birds of prey: one says thank you, one says nothing.
  { pair: ['Rajawali', 'Helang'], lines: {
    Rajawali: { kill: ['Helang gg, always a pleasure', 'good duel Helang', 'Helang, close one, wp'], death: ['Helang ns, as usual', 'you are sharp today, Helang'] },
    Helang: { kill: ['Rajawali. too polite.', 'Rajawali. seen.', 'Rajawali. less talk.'], death: ['Rajawali. good.', 'Rajawali.'] },
  } },
];
const RIVAL = new Map(BOT_RIVALRIES.flatMap(r => [[r.pair[0], [r.pair[1], r] as const], [r.pair[1], [r.pair[0], r] as const]] as const));
/** What `name` says of its rival `other` at a kill or a death, or nothing if the two are not rivals. */
export const rivalLines = (name: string | undefined, other: string | undefined, moment: 'kill' | 'death'): Pool | undefined => {
  const found = name ? RIVAL.get(name) : undefined;
  return found && found[0] === other ? found[1].lines[name!]?.[moment] : undefined;
};

/**
 * How dying to the same enemy again and again goes to a bot's head: `tilt`,
 * 0 to 1. What it does to each of them is in bot-moods; a kill cools it.
 */
export const BOT_TILT = {
  /** Tilt added, at full temper, by each death to the same enemy from the second on; and taken off by a kill, or all of it by killing that enemy. */
  perDeath: .6, perKill: .4,
  /** At full bravado: aggression added, and the share of the usual health below which a bot stays behind its cover. */
  bold: .2, stayDown: .5,
} as const;
/** Tilt after another death to the same enemy, the `count`th in a row. */
export const tiltAfterDeath = (tilt: number, temper: number, count: number) => count < BOT_CHAT.personal ? tilt : Math.min(1, tilt + BOT_TILT.perDeath * Math.max(0, Math.min(1, temper)));
/** Tilt after a kill; killing the one it was sore about clears it. */
export const tiltAfterKill = (tilt: number, revenge: boolean) => revenge ? 0 : Math.max(0, tilt - BOT_TILT.perKill);
/** A bot's aggression with its character taken into account, and what its mood adds (bot-moods). */
export const temperedAggression = (base: number, character: Pick<BotCharacter, 'bravado'>, mood: number) =>
  Math.max(.05, Math.min(.95, base + BOT_TILT.bold * character.bravado + mood));
