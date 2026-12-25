/**
 * How one of Black Kite's commanders comes into a match (kite-operators, "commander"), and what is known of him on
 * every screen. The host keeps it (arena-rules, `stepCommander`); the screens make the event of it (commander-scene).
 *
 * He takes the place of an ordinary soldier who has just been killed, so nobody vanishes and the sides stay level in
 * number. The first time is an event: a warning, orange smoke where he will land, an aircraft over it, and him under a
 * canopy. After that he comes back as anybody does, only much later.
 */
import type { CombatPlane } from './combat-events';

export const COMMANDER = {
  /** He is due once this much of the clock, or of the score a side needs, has gone. */
  due: 1 / 3,
  /** With less than this left on the clock nobody sends for him. */
  latest: 45,
  /** From the warning to the canopy opening, and from there to the ground. */
  warning: 8, descent: 8, height: 46,
  /** What it takes to come back after being killed, where a soldier takes three. */
  back: 30,
  /** How long Black Kite's aim is off after he is killed, and by how much. */
  shaken: 10, spread: 1.6,
  /** How often he looks at who is hurting his side most, and calls a target for those within reach of him. */
  every: 5, reach: 35,
  /** What killing him is worth to a side: kills in Team Deathmatch, where anybody else is one, and seconds held in Hardpoint, where nobody else is anything. */
  worth: { kills: 3, held: 10 },
  /** One match in this many is the rarer one's. */
  rare: .25,
} as const;

export type CommanderPhase = 'inbound' | 'here' | 'down';
export interface CommanderView {
  /** Whose name, and the actor whose place it is. */
  name: string; actor: string;
  /** On his way for the first time, in the fight, or killed and coming back. */
  phase: CommanderPhase;
  /** When that began, on the match's clock. */
  since: number;
  /** How many times he has come into the fight. */
  arrivals: number;
  /** Where he will land, while he is on his way, and whether from the air: with nowhere open he walks in. */
  at?: CombatPlane; air?: true;
  /** The one he is after. */
  quarry?: string;
}
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/** Whether what a host says about its commander can be believed. */
export function validCommander(value: unknown, elapsed: number, known: (name: string) => boolean, actors: ReadonlySet<string>): value is CommanderView {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<CommanderView>;
  return typeof v.name === 'string' && known(v.name) && typeof v.actor === 'string' && actors.has(v.actor) && (v.phase === 'inbound' || v.phase === 'here' || v.phase === 'down')
    && finite(v.since) && v.since >= 0 && v.since <= elapsed + 1 && Number.isInteger(v.arrivals) && v.arrivals! >= 0 && v.arrivals! <= 100
    && (v.at === undefined || !!v.at && finite(v.at.x) && finite(v.at.z) && Math.abs(v.at.x) <= 5000 && Math.abs(v.at.z) <= 5000)
    && (v.air === undefined || v.air === true) && (v.quarry === undefined || typeof v.quarry === 'string' && actors.has(v.quarry));
}
/** Seconds until he is on his feet, while he is on his way. */
export const commanderDue = (view: Pick<CommanderView, 'since' | 'air'>, now: number) => Math.max(0, view.since + COMMANDER.warning + (view.air ? COMMANDER.descent : 0) - now);
