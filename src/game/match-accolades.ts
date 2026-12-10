import type { ArenaActor, ArenaSnapshot } from './arena-rules';
import { TEAM_NAMES } from './arena-match';
import { scoreboardActors } from './scoreboard-standing';

export type MatchOutcome = 'victory' | 'defeat' | 'draw';
export interface MatchStanding { outcome: MatchOutcome; /** 1-based place on the board the scoreboard draws: within the team in team modes. */ place: number; of: number }

/** How the finished match went for one player. Free-for-all counts a top-three finish as a win only for first place. */
export function matchStanding(snapshot: ArenaSnapshot, selfId: string): MatchStanding | null {
  const self = snapshot.actors.find(actor => actor.id === selfId);
  if (!self) return null;
  const board = scoreboardActors(snapshot).filter(actor => !self.team || actor.team === self.team);
  const place = board.findIndex(actor => actor.id === selfId) + 1;
  const outcome: MatchOutcome = snapshot.winner === 'Draw' || !snapshot.winner ? 'draw' : snapshot.winner === (self.team ? TEAM_NAMES[self.team] : self.name) ? 'victory' : 'defeat';
  return { outcome, place, of: board.length };
}

export type AccoladeId = 'mvp' | 'anchor' | 'eliminations' | 'assists' | 'survivor';
export interface Accolade { id: AccoladeId; title: string; actor: string; name: string; detail: string; bot: boolean; team?: ArenaActor['team'] }

const clock = (seconds = 0) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * Up to four end-of-match honours. Each goes to whoever really led that stat.
 * One already honoured is not named twice, and the honour is not handed down
 * to a runner-up: it is left out, as is a stat nobody scored in.
 */
export function matchAccolades(snapshot: ArenaSnapshot): Accolade[] {
  const points = snapshot.score?.players, board = scoreboardActors(snapshot), taken = new Set<string>(), out: Accolade[] = [];
  const winners = board.filter(actor => actor.team && snapshot.winner === TEAM_NAMES[actor.team]);
  const give = (id: AccoladeId, title: string, ranked: ArenaActor[], value: (actor: ArenaActor) => number, detail: (actor: ArenaActor) => string) => {
    const actor = ranked[0];
    if (!actor || value(actor) <= 0 || taken.has(actor.id) || out.length >= 4) return;
    taken.add(actor.id); out.push({ id, title, actor: actor.id, name: actor.name, detail: detail(actor), bot: !!actor.bot, team: actor.team });
  };
  const by = (value: (actor: ArenaActor) => number) => [...board].sort((a, b) => value(b) - value(a));
  const score = (actor: ArenaActor) => points?.[actor.id]?.score ?? 0, assists = (actor: ArenaActor) => points?.[actor.id]?.assists ?? 0;
  give('mvp', 'MVP', winners.length ? winners : board, actor => score(actor) + actor.kills + (actor.controlSeconds ?? 0), actor => points ? `${score(actor)} score` : plural(actor.kills, 'elimination'));
  if (snapshot.hardpoint) give('anchor', 'Objective anchor', by(actor => actor.controlSeconds ?? 0), actor => actor.controlSeconds ?? 0, actor => `${clock(actor.controlSeconds)} on the point`);
  give('eliminations', 'Most eliminations', by(actor => actor.kills), actor => actor.kills, actor => plural(actor.kills, 'elimination'));
  give('assists', 'Team player', by(assists), assists, actor => plural(assists(actor), 'assist'));
  // Fewest deaths only means something for someone who was in the fight.
  give('survivor', 'Hardest to kill', [...board].filter(actor => actor.kills > 0).sort((a, b) => a.deaths - b.deaths || b.kills - a.kills), () => 1, actor => plural(actor.deaths, 'death'));
  return out;
}
