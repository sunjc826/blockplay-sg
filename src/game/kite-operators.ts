/**
 * Black Kite's own people. In Not a Drill the named bots all fight for the
 * Armed Forces (bot-talent), and these are who they meet: field operators
 * with a name, a trade and a way of working, one or two in a match of four a
 * side and two or three in one of eight, each in an ordinary soldier's place.
 *
 * They are not players: they never type in the chat, have no moods and keep
 * no grudges. They talk on the radio like anybody else, about the contract.
 * What sets one apart is how it shoots, what it was issued and the one thing
 * it does that nobody else does. None is harder to kill than a veteran doing
 * the same job. See docs/BOT-AI-PLAN.md, "Black Kite's operators".
 */
import { COMMANDER } from './commander-arrival';
import type { ArmamentChoice } from './arena-roles';
import { BOT_TALENTS, botRating, botTitle, type BotTalent } from './bot-talent';
import { namedBot } from './bot-records';
import type { BotStyle } from './bot-looks';
import type { BotProfile } from './bot-tactics';
import type { BarkEvent } from './npc-barks';

export interface KiteOperator {
  name: string;
  /** What it does, before its name on its label and on its card. */
  title: string;
  /** The arena role it fights as, and the place in a side it takes: one of the two riflemen's, or the heavy gunner's. */
  role: 'assault' | 'heavy' | 'sniper'; slot: 'assault' | 'heavy';
  /** Set on the two who command: they come in part-way through (commander-arrival), in the open world's commander's armour. */
  commander?: KiteCommand;
  /** How well it shoots and how steady it is, in a star's own terms. The level is for its footwork; it wears no stars. */
  skill: BotTalent;
  profile: BotProfile;
  armament: readonly ArmamentChoice[];
  /** Calls before it opens up on somebody new: what is heard, how far off, how long it then waits, and how often. */
  call?: { line: string; range: number; hold: number; again: number };
  /** Goes and gets the gun of a player it has killed, and uses it: how near the kill must be, and how long it bears it in mind. */
  takes?: { within: number; for: number; says: readonly string[] };
  /** What it says on the radio in place of its job's and rank's lines, for the events it has words of its own for. */
  lines: Readonly<Partial<Record<BarkEvent, readonly string[]>>>;
  style: BotStyle;
  /** What it does, for the gallery. */
  about: string;
}
/** What a commander does beside fighting, and what is said about his coming and going. */
export interface KiteCommand {
  /** Goes after whoever is hurting Black Kite most, or stays put and gives the men near him their targets. */
  does: 'hunts' | 'directs';
  /** His first words, on his card; what he says when he is back; and, for one who directs, when he picks somebody out. */
  arrives: string; returns: readonly string[]; orders?: readonly string[];
  /** What his own side says when he lands and when he is killed, and what the forces say when they see him. */
  welcome: readonly string[]; fallen: readonly string[]; seen: readonly string[];
}
const ACE = BOT_TALENTS[2], MASTER = BOT_TALENTS[3];
const skilled = (name: string, title: string, rating: number, over: Partial<BotTalent>): BotTalent =>
  ({ ...ACE, title, rating, names: [name], prefix: { forces: title, opposition: title }, ...over });

export const KITE_OPERATORS: readonly KiteOperator[] = [
  {
    name: 'Nightjar', title: 'Breacher', role: 'assault', slot: 'assault',
    skill: skilled('Nightjar', 'Breacher', 1850, { reaction: .75, aim: .8, moving: .6, ears: 1.5 }),
    // Lose sight of him and he is already on his way round.
    profile: { aggression: .7, style: 'rusher', flank: .95 },
    armament: [{ variant: 'xm8-spectre', weight: 1 }],
    lines: {
      contact: ['Entry point’s open.', 'They’re facing the wrong way. Good.', 'Eyes on. Going round.'],
      kill: ['Door’s closed.', 'Never looked behind.', 'One less on the invoice.'],
      hurt: ['Seen. Moving.', 'They got lucky.'],
      retreat: ['Wrong door. Finding another.', 'Backing out. I’ll be behind them in a minute.'],
      idle: ['Everybody watches the front.', 'Nobody pays me to knock.', 'Keep them busy. I’ll do the rest.'],
    },
    style: { look: { skin: '#d9ad86', headwear: 'helmet', headwearColor: '#15181d', build: .96, mask: '#17191c', gloves: '#0e0f12', plates: false, accent: '#33405a', eyewear: undefined, backpack: undefined },
      gesture: 'idle', stance: { crouch: .4, aim: .5 }, turn: 28, tagline: 'You were watching the front.', stage: '#2c3a58' },
    about: 'Loses you on purpose. When he drops out of sight he is on his way round behind you.',
  },
  {
    name: 'Koel', title: 'Marksman', role: 'sniper', slot: 'assault',
    skill: skilled('Koel', 'Marksman', 1900, { reaction: .85, aim: .7, head: .25 }),
    profile: { aggression: .1, style: 'marksman' },
    armament: [{ variant: 'xm8-sharpshooter', weight: 1 }],
    call: { line: '♪ ko-el… ko-el…', range: 90, hold: .7, again: 20 },
    lines: {
      // The whistle is all he says about it.
      contact: [],
      kill: ['Bill them for the round.', 'One round, one line item.', 'That one didn’t hear it.'],
      reloading: ['Changing magazine. Nobody move.'],
      hurt: ['They found the tree.', 'Hit. Relocating.'],
      retreat: ['New perch.', 'Relocating. Same rate.'],
      idle: ['Quiet. I charge the same for quiet.', 'Everybody complains about the noise. Nobody finds the bird.'],
    },
    style: { look: { skin: '#b98a64', plates: false, headwear: 'boonie', headwearColor: '#0e1014', top: '#15171c', bottom: '#101216', vest: '#0d0f13', camo: undefined, build: .94, eyewear: '#b3161b', gloves: '#0c0d10', backpack: undefined },
      gesture: 'idle', stance: { aim: 1, pitch: .06 }, turn: 58, tagline: 'You will hear me first.', stage: '#6a1c22' },
    about: 'Whistles like the bird before he opens up on somebody new. If you hear it, get behind something.',
  },
  {
    name: 'Hornbill', title: 'Gunner', role: 'heavy', slot: 'heavy',
    skill: skilled('Hornbill', 'Gunner', 1800, { reaction: .95, aim: .95, control: .8, notice: 1.3, nerve: .5 }),
    // Picks a spot and stays in it: he never charges, never follows and never goes round.
    profile: { aggression: .1, style: 'holder' },
    armament: [{ variant: 'mg4-bastion', weight: 1 }],
    lines: {
      contact: ['This street’s closed.', 'Here they come. Good. I hate walking.', 'Contact. I’m not moving.'],
      reloading: ['New belt. Somebody talk to them for a minute.', 'Changing belt! Hold my street!'],
      kill: ['Told him it was closed.', 'Next customer.', 'Add it to ammunition costs.'],
      hurt: ['That’s coming out of somebody’s pay.', 'Still standing. Still here.'],
      retreat: ['Fine. New spot.', 'Moving the shop.'],
      idle: ['I get paid by the hour. Take your time.', 'Nice spot, this. Think I’ll stay.', 'You all run around. I’ll be here.'],
    },
    style: { look: { skin: '#6f4a34', headwear: 'helmet', headwearColor: '#14171c', accent: '#f0b429', build: 1.2, gloves: '#f0b429', plates: false, eyewear: undefined },
      gesture: 'hip', turn: -12, tagline: 'This street is closed.', stage: '#a87a1c' },
    about: 'Finds a spot and holds it. He will not chase you, so go round, or wait for him to change the belt.',
  },
  {
    name: 'Drongo', title: 'Rifleman', role: 'assault', slot: 'assault',
    skill: skilled('Drongo', 'Rifleman', 1700, { reaction: .75, aim: .8 }),
    profile: { aggression: .6 },
    armament: [{ variant: 'g36k', weight: 1 }],
    takes: { within: 35, for: 15, says: ['Oh, this is nice. Mine now.', 'He won’t be needing this.', 'Company rifle can go back. I’m keeping this one.'] },
    lines: {
      contact: ['Oh, I like that rifle.', 'There’s one with something nice.', 'Contact. Don’t scratch the gun.'],
      kill: ['Thank you for your contribution.', 'Finders keepers.', 'Expenses covered.'],
      hurt: ['Mind the merchandise!', 'Hey! I just got this.'],
      retreat: ['Not dying with this on me. You’d only take it.', 'Pulling back. Inventory first.'],
      idle: ['Company issues you one rifle. One.', 'Anybody see where he dropped it?', 'I never buy my own.'],
    },
    style: { look: { skin: '#b8875f', hair: '#0f0e0e', hairStyle: 'short', headwear: 'none', build: .97, gloves: '#2c3322', plates: false, vest: '#2f3a26', backpack: '#2f3a26', eyewear: undefined },
      gesture: 'offer', turn: -20, tagline: 'Nice gun. Mine now.', stage: '#4a6a34' },
    about: 'Kill him and he drops an ordinary rifle. Let him kill you and he drops yours.',
  },
];
/**
 * The two who command. At most one is in a match, and never from the start.
 * Hard to bring down and no better a shot than a good soldier: they have the plates and the guns, and a sharper aim on
 * top of those won Black Kite five matches in six (docs/BOT-AI-PLAN.md).
 */
export const KITE_COMMANDERS: readonly KiteOperator[] = [
  {
    name: 'Shrike', title: 'Commander', role: 'assault', slot: 'assault',
    skill: { ...skilled('Shrike', 'Commander', 2100, { reaction: .9, aim: .95, moving: .7, nerve: .7 }), grade: 3 },
    profile: { aggression: .75 },
    armament: [{ variant: 'xm8-sovereign', weight: 1 }],
    commander: {
      does: 'hunts', arrives: 'Which one of you is costing me money?',
      returns: ['Where were we.', 'That was my good shirt.', 'I keep a list. You are on it twice.'],
      welcome: ['Shrike’s on the ground. Look busy.', 'Boss is here. Stand up straight.'],
      fallen: ['Shrike’s down! Who’s in charge?', 'They got Shrike! What do we do?'],
      seen: ['Commander on the field! The one in shades!', 'That’s their commander! Drop him!'],
    },
    lines: {
      contact: ['There you are.', 'Found the expensive one.', 'Mine. Everybody else, carry on.'],
      kill: ['Off the list.', 'Account closed.', 'Next name.'],
      reloading: ['Reloading. Stay where you are.'],
      hurt: ['That goes on the list.', 'You will pay for the vest.'],
      retreat: ['I’ll be back for that one.', 'Remember that face.'],
      idle: ['Give me a name.', 'Somebody out there is good. Find out who.', 'I don’t come down for small numbers.'],
    },
    style: { look: { skin: '#caa07e', hair: '#77777a', hairStyle: 'short', headwear: 'none', build: 1.06, plates: false, vest: '#3a4047', eyewear: '#08090a', gloves: '#0c0d10', backpack: undefined },
      gesture: 'idle', stance: { aim: .35 }, turn: 22, tagline: 'Which one of you is costing me money?', stage: '#8a8f98' },
    about: 'Goes after whoever has killed the most of his men. If that is you, he already knows roughly where you are.',
  },
  {
    name: 'Brahminy', title: 'Director', role: 'assault', slot: 'assault',
    skill: { ...skilled('Brahminy', 'Director', 2300, { reaction: .85, aim: .9, notice: MASTER.notice, moving: MASTER.moving, nerve: MASTER.nerve }), grade: 3 },
    profile: { aggression: .1, style: 'holder' },
    armament: [{ variant: 'g36-regent', weight: 1 }],
    commander: {
      does: 'directs', arrives: 'I was told this would be finished by lunch.',
      returns: ['Do I have to do everything myself?', 'I have buried better plans than yours.'],
      orders: ['That one. All of you.', 'Him first, please.', 'Everybody, on that one.'],
      welcome: ['Is that Brahminy? In person?', 'The director is here. Nobody miss.'],
      fallen: ['They shot Brahminy! They actually shot Brahminy!', 'Who’s signing our invoices now?'],
      seen: ['White hair, red vest. That’s the one who runs it all!', 'Their big boss came himself! Get him!'],
    },
    lines: {
      contact: ['Ah. Company.', 'I see one. Deal with it.'],
      kill: ['Tidy.', 'I still have it.', 'And that is how it is done.'],
      reloading: ['One moment.'],
      hurt: ['Careful. I am the one who pays you.', 'Rude.'],
      retreat: ['A step back. Not a retreat.'],
      idle: ['Singapore. Lovely place. Terrible for business.', 'Report. Briefly.', 'I came all this way for this?'],
    },
    style: { look: { skin: '#c99c78', hair: '#ecebe6', hairStyle: 'short', headwear: 'none', build: 1.05, plates: false, vest: '#4a2313', gloves: '#1c120d', eyewear: undefined, backpack: undefined },
      gesture: 'idle', stance: { aim: .1 }, turn: -18, tagline: 'I was told this would be finished by lunch.', stage: '#7a3a20' },
    about: 'Rarely comes himself. He stays put and picks people out, and the men near him all shoot at the one he picked.',
  },
];
export const kiteOperator = (name: string | undefined) => name === undefined ? undefined : KITE_OPERATORS.find(operator => operator.name === name) ?? KITE_COMMANDERS.find(commander => commander.name === name);
/** The model an operator wears (scripts/characters/kites.json). */
export const kiteFigure = (name: string) => `kite-${name.toLowerCase()}`;
type Rated = { name: string; bot?: boolean; rank?: number; talent?: number; operator?: string };
/** The name somebody out of the ordinary goes by, on whichever side: a named bot's or an operator's. */
export const castName = (actor: Rated) => namedBot(actor) ?? (actor.bot ? kiteOperator(actor.operator)?.name : undefined);
/** What such a one is called and rated, and a rating for everybody else (bot-talent). */
export const actorTitle = (actor: Pick<Rated, 'talent' | 'operator'>) => kiteOperator(actor.operator)?.title ?? botTitle(actor.talent);
export const actorRating = (actor: Pick<Rated, 'rank' | 'talent' | 'operator'>) => kiteOperator(actor.operator)?.skill.rating ?? botRating(actor.rank, actor.talent);
/** Whether what somebody said was an operator's call, which is a sound and not words. */
export const isCall = (speaker: Pick<Rated, 'operator'>, text: string) => kiteOperator(speaker.operator)?.call?.line === text;
/** How far off an enemy's words are heard: an operator's call carries further than talk. */
export const heardFrom = (speaker: Pick<Rated, 'operator'>, text: string, usual: number) => isCall(speaker, text) ? kiteOperator(speaker.operator)!.call!.range : usual;
/** The orange an operator's marks are drawn in, beside a star's gold. */
export const KITE_MARK = '#ff9d4d';
/** A commander's is gold. */
export const COMMANDER_MARK = '#ffd24a';
export const kiteMark = (name: string | undefined) => kiteOperator(name)?.commander ? COMMANDER_MARK : KITE_MARK;

/** Always one in a match of four a side and two in one of eight, and this often one more. */
export const KITE_CAST = { small: 1, large: 2, more: .5 } as const;
/**
 * Who of them is in a match, by the place in Black Kite's side each takes:
 * the order a side is signed up in is two riflemen, a support gunner, a heavy
 * gunner, and riflemen after that. The same roll always gives the same cast.
 */
export function castKiteOperators(roll: number, teamSize: number): Map<number, KiteOperator> {
  const cast = new Map<number, KiteOperator>();
  if (!Number.isFinite(roll) || !Number.isInteger(teamSize) || teamSize < 4) return cast;
  let seed = (Math.floor(Math.max(0, Math.min(1, roll)) * 4294967295) ^ 0x2f6e2b1) >>> 0;
  const next = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 4; i++) next();
  const count = (teamSize >= 8 ? KITE_CAST.large : KITE_CAST.small) + (next() < KITE_CAST.more ? 1 : 0), pool = [...KITE_OPERATORS];
  const places = { assault: [0, 1, ...Array.from({ length: teamSize - 4 }, (_, i) => i + 4)], heavy: [3] };
  for (let i = 0; i < count && pool.length; i++) {
    const [operator] = pool.splice(Math.floor(next() * pool.length), 1), place = places[operator.slot].shift();
    if (place !== undefined) cast.set(place, operator);
  }
  return cast;
}
/** Which commander a match has, from the same roll as its cast: usually Shrike, and one time in four Brahminy. */
export const castKiteCommander = (roll: number): KiteOperator | undefined =>
  Number.isFinite(roll) ? KITE_COMMANDERS[(roll * 7919) % 1 < COMMANDER.rare ? 1 : 0] : undefined;
