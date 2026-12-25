/**
 * The lineup before a match, as a broadcast opens one: each side stood in a
 * row with the camera travelling along it, then the camera stopping on each
 * named bot in that row while its name card comes up. Like a bot's own intro
 * (bot-intro) it is a script, played live by the stage (bot-stage) with the
 * figures the match is about to use, so nothing in it is recorded.
 */
import type { ArenaActor, ArenaSnapshot } from './arena-rules';
import { TEAM_NAMES } from './arena-match';
import { sidesOf } from './match-sides';
import { talentOf } from './bot-intro';
import { styleOf } from './bot-looks';
import { castName, kiteOperator } from './kite-operators';
import type { CharacterCarry, CharacterDrive, CharacterGesture } from './character-rig';

/** The camera in front of a row: metres along it, up and back from it, and the point on the row it looks at. */
export interface LineupCamera { x: number; height: number; distance: number; lookX: number; look: number }
export interface LineupMember { id: string; name: string; actor: ArenaActor; named?: string; self: boolean; x: number }
export interface LineupRow { key: string; title: string; kind: 'own' | 'enemy' | 'all'; members: readonly LineupMember[] }
export interface LineupShot {
  at: number; until: number; row: number;
  from: LineupCamera; to: LineupCamera;
  /** The member the camera has stopped on, for an individual shot. */
  focus?: number;
}
export interface LineupCard { name: string; title: string; rating: number; tagline: string; star: boolean; /** One of Black Kite's own. */ operator?: true; side: 'On your side' | 'Against you' }
export interface LineupScript { seconds: number; rows: readonly LineupRow[]; shots: readonly LineupShot[] }

export const LINEUP = {
  /** Metres between two soldiers in a row. */
  spacing: .95,
  /** Seconds the camera takes along a row, plus this much for each soldier in it past the fourth; and on one named bot. */
  pan: 2.8, panEach: .25, focus: 2.4,
  /** A row longer than this is shown from its middle: nobody waits for a pan along sixteen. */
  longest: 12,
} as const;

/** The rows of a match: the player's side first, then the other; everybody in one row where there are no sides. */
export function lineupRows(snapshot: ArenaSnapshot, selfId: string): LineupRow[] {
  const self = snapshot.actors.find(actor => actor.id === selfId);
  const row = (key: string, title: string, kind: LineupRow['kind'], actors: ArenaActor[]): LineupRow => {
    // The named stand in the middle of their row, where the camera's eye rests.
    const named = actors.filter(actor => castName(actor)), rest = actors.filter(actor => !castName(actor)).slice(0, LINEUP.longest - named.length);
    const order = [...rest.slice(0, Math.ceil(rest.length / 2)), ...named, ...rest.slice(Math.ceil(rest.length / 2))];
    return { key, title, kind, members: order.map((actor, index) => ({ id: actor.id, name: actor.name, actor, named: castName(actor), self: actor.id === selfId, x: (index - (order.length - 1) / 2) * LINEUP.spacing })) };
  };
  if (!sidesOf(snapshot)) return snapshot.actors.length ? [row('all', 'The lobby', 'all', snapshot.actors)] : [];
  const own = self?.team ?? 'alpha', other = own === 'alpha' ? 'bravo' : 'alpha';
  const kite = snapshot.actors.some(actor => actor.team === other && actor.faction === 'mercenaries');
  return [row(own, `${TEAM_NAMES[own]} · your team`, 'own', snapshot.actors.filter(actor => actor.team === own)),
    row(other, `${TEAM_NAMES[other]} · ${kite ? 'Black Kite' : 'the opposition'}`, 'enemy', snapshot.actors.filter(actor => actor.team === other))].filter(entry => entry.members.length);
}

export function lineupScript(snapshot: ArenaSnapshot, selfId: string): LineupScript | undefined {
  const rows = lineupRows(snapshot, selfId);
  if (!rows.length) return undefined;
  const shots: LineupShot[] = [];
  let at = 0;
  rows.forEach((row, index) => {
    const half = (row.members.length - 1) / 2 * LINEUP.spacing, way = index % 2 ? -1 : 1;
    // Far enough back for a short row to be seen whole, and no further for a long one than a face can be read from.
    const back = Math.min(6.2, 3.4 + half * .7), seconds = LINEUP.pan + Math.max(0, row.members.length - 4) * LINEUP.panEach;
    shots.push({ at, until: at + seconds, row: index,
      from: { x: -way * (half + .6), height: 1.05, distance: back, lookX: -way * Math.max(0, half - .8), look: 1.05 },
      to: { x: way * (half + .6), height: 1.3, distance: back, lookX: way * Math.max(0, half - .8), look: 1.05 } });
    at += seconds;
    row.members.forEach((member, focus) => {
      if (!member.named) return;
      // The camera comes in on the bot and leaves room beside it for the card.
      shots.push({ at, until: at + LINEUP.focus, row: index, focus,
        from: { x: member.x + .9, height: 1.3, distance: 3.3, lookX: member.x, look: 1.15 },
        to: { x: member.x + .5, height: 1.42, distance: 1.75, lookX: member.x + .36, look: 1.3 } });
      at += LINEUP.focus;
    });
  });
  return { seconds: at, rows, shots };
}

/** The name card of the member a shot has stopped on. */
export function lineupCard(row: LineupRow, member: LineupMember): LineupCard | undefined {
  const operator = member.named ? kiteOperator(member.named) : undefined, talent = operator?.skill ?? (member.named ? talentOf(member.named) : undefined);
  if (!member.named || !talent) return undefined;
  return { name: member.named, title: talent.title, rating: talent.rating, star: !operator && talent.level > 0, ...(operator ? { operator: true as const } : {}), tagline: styleOf(member.named)?.tagline ?? '', side: row.kind === 'own' ? 'On your side' : 'Against you' };
}

const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Everything the stage and the captions need for one moment of the lineup. */
export function lineupFrame(script: LineupScript, time: number) {
  const t = Math.max(0, Math.min(script.seconds, time));
  const shot = script.shots.find(candidate => t < candidate.until) ?? script.shots[script.shots.length - 1];
  const k = ease(Math.max(0, Math.min(1, (t - shot.at) / Math.max(.001, shot.until - shot.at))));
  const camera: LineupCamera = { x: mix(shot.from.x, shot.to.x, k), height: mix(shot.from.height, shot.to.height, k), distance: mix(shot.from.distance, shot.to.distance, k), lookX: mix(shot.from.lookX, shot.to.lookX, k), look: mix(shot.from.look, shot.to.look, k) };
  const row = script.rows[shot.row], member = shot.focus === undefined ? undefined : row.members[shot.focus];
  return { shot: script.shots.indexOf(shot), row: shot.row, camera, focus: shot.focus, card: member ? lineupCard(row, member) : undefined };
}

/** What a soldier in the row is doing: at ease, or its signature pose while the camera is on it. */
export function lineupDrive(member: LineupMember, focused: boolean): CharacterDrive {
  const style = styleOf(member.named), stand = lineupStand(member);
  return focused && style ? { aim: 0, carry: stand.carry, gesture: style.gesture, ...style.stance } : { aim: 0, carry: stand.carry, gesture: stand.offHand };
}

/** The ways of standing about with a rifle that a lineup is made of: the carry, and what the free hand does. */
const STANDS: readonly { carry: CharacterCarry; offHand?: CharacterGesture }[] = [
  { carry: 'low' }, { carry: 'shoulder', offHand: 'hip' }, { carry: 'port' }, { carry: 'sling', offHand: 'hip' },
  { carry: 'low' }, { carry: 'shoulder' }, { carry: 'sling', offHand: 'behind' }, { carry: 'port' },
];
/**
 * How one soldier stands in the row, so that a row is people and not a print run: how it carries its weapon, what
 * its free hand does, how far it is turned from square, and how far into its own breathing and shifting of weight it
 * starts. The same soldier always stands the same way. A named bot has its weapon slung, which leaves its hands for
 * its pose.
 */
export function lineupStand(member: LineupMember): { carry: CharacterCarry; offHand?: CharacterGesture; turn: number; age: number } {
  let seed = 0;
  for (const letter of member.id) seed = (seed * 31 + letter.charCodeAt(0)) >>> 0;
  const style = styleOf(member.named), stand = STANDS[seed % STANDS.length];
  // Turned a little towards the middle of the row, as a team photograph is, and then each its own way.
  const inward = Math.max(-18, Math.min(18, member.x * 9));
  return style ? { carry: style.stance?.aim ? 'low' : 'sling', offHand: 'hip', turn: style.turn / 2 + inward / 2, age: (seed >>> 8) % 90 / 10 }
    : { ...stand, turn: inward + (seed >>> 3) % 17 - 8, age: (seed >>> 8) % 90 / 10 };
}
/** Metres a soldier at `x` along the row stands behind its middle: a row is a shallow arc, the middle nearest the camera. */
export const lineupDepth = (x: number) => Math.min(.9, Math.abs(x) * .16);
