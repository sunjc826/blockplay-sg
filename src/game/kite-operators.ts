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
const ACE = BOT_TALENTS[2];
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
export const kiteOperator = (name: string | undefined) => name === undefined ? undefined : KITE_OPERATORS.find(operator => operator.name === name);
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
