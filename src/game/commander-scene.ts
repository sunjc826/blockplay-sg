/**
 * What the screen makes of a commander's comings and goings (commander-arrival): the sounds to play, the line across
 * the top, and the card that names him the first time he lands. It keeps only what it last saw, so somebody who joins
 * half-way is told where things stand and not made to sit through an entrance that is over.
 */
import { COMMANDER, commanderDue, type CommanderView } from './commander-arrival';
import { kiteOperator } from './kite-operators';

export type CommanderMoment = 'inbound' | 'landed' | 'back' | 'down' | 'hunted';
export interface CommanderCard { name: string; title: string; line: string; worth?: string }
export interface CommanderScene {
  /** What has just happened, if anything has. */
  moment?: CommanderMoment;
  banner?: { text: string; tone: 'hazard' | 'notice'; priority: number };
  card: CommanderCard | null;
}
/** What killing him earns, in the words of the match being played. */
export const commanderWorth = (snapshot: { teamDeathmatch?: unknown; hardpoint?: unknown }) => snapshot.teamDeathmatch ? `${COMMANDER.worth.kills} points` : snapshot.hardpoint ? `${COMMANDER.worth.held} points` : undefined;
export const COMMANDER_CARD = { seconds: 4.5, news: 4 } as const;

export function createCommanderScene() {
  let seen: { phase: CommanderView['phase']; arrivals: number } | null = null, watching = false, hunted = false, huntedUntil = -Infinity;
  return {
    /** `where` says how far off and which way a place is, from the player; `worth` what killing him earns in this match (`commanderWorth`). */
    update(view: CommanderView | undefined, now: number, self: string | undefined, where: (at: { x: number; z: number }) => string, worth?: string): CommanderScene {
      const before = seen, first = !watching; watching = true;
      if (!view) { seen = null; hunted = false; huntedUntil = -Infinity; return { card: null }; }
      seen = { phase: view.phase, arrivals: view.arrivals };
      const man = kiteOperator(view.name), name = view.name.toUpperCase(), age = now - view.since;
      const changed = !first && (before?.phase !== view.phase || before.arrivals !== view.arrivals);
      let moment: CommanderMoment | undefined = changed ? view.phase === 'inbound' ? 'inbound' : view.phase === 'down' ? 'down' : view.arrivals === 1 ? 'landed' : 'back' : undefined;
      const after = !!self && view.phase === 'here' && view.quarry === self;
      // Told once each time he settles on you, and not again while he keeps at it.
      if (after && !hunted && !(view.arrivals === 1 && age < COMMANDER_CARD.seconds)) { hunted = true; huntedUntil = now + COMMANDER_CARD.news; moment ??= 'hunted'; }
      if (!after) hunted = false;
      const card = view.phase === 'here' && view.arrivals === 1 && age < COMMANDER_CARD.seconds && man?.commander ? { name: man.name, title: man.title, line: man.commander.arrives, ...(worth ? { worth } : {}) } : null;
      const banner = ((): CommanderScene['banner'] => {
        if (view.phase === 'inbound') {
          const place = view.at ? ` · ${where(view.at)}` : '';
          return age < COMMANDER.warning ? { text: `BLACK KITE COMMANDER INBOUND · ${Math.max(1, Math.ceil(commanderDue(view, now)))}s${place}`, tone: 'hazard', priority: 7 }
            : { text: `${name} IS COMING DOWN${place}`, tone: 'hazard', priority: 7 };
        }
        if (card) return undefined;
        if (view.phase === 'down') return age < COMMANDER.shaken ? { text: `${name} IS DOWN${worth ? ` · ${worth.toUpperCase()}` : ''} · BLACK KITE’S AIM IS SHAKEN`, tone: 'notice', priority: 6 } : undefined;
        if (after && now < huntedUntil) return { text: `${name} IS COMING FOR YOU`, tone: 'hazard', priority: 7 };
        return view.arrivals > 1 && age < COMMANDER_CARD.news ? { text: `${name} IS BACK`, tone: 'hazard', priority: 6 } : undefined;
      })();
      return { ...(moment ? { moment } : {}), ...(banner ? { banner } : {}), card };
    },
    reset() { seen = null; watching = false; hunted = false; huntedUntil = -Infinity; },
  };
}
