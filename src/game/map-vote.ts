import { FFA_AREAS, TDM_AREAS, tdmArea, type ArenaAreaId, type ArenaMatch } from './arena-match';
import { HARDPOINT_ARENAS } from './hardpoint';
import type { LanSession } from './lan-peer';

/**
 * The vote between matches. `seconds` is the whole vote; once every human in
 * the room has voted it is cut to `settleSeconds`, and the result then shows
 * for `revealSeconds` before the next arena loads.
 */
export const MAP_VOTE = { choices: 3, seconds: 30, settleSeconds: 3, revealSeconds: 2 } as const;

export type VotableMatch = ArenaMatch & { area: ArenaAreaId };
export interface MapVoteState {
  /** New arenas first; the arena just played is last, as the rematch. */
  options: ArenaAreaId[];
  current: ArenaAreaId;
  /** Human votes by session id. These decide the result. */
  votes: Record<string, ArenaAreaId>;
  /** Bot votes by actor id. They only break a tie between the humans. */
  bots: Record<string, ArenaAreaId>;
  remaining: number;
  winner?: ArenaAreaId;
}

/** Legacy area-less free-for-all has no catalogue arena to move on from. */
export const votableMatch = (match: ArenaMatch | undefined): match is VotableMatch => !!match?.area && !!tdmArea(match.area);

/** Every arena the match's mode can be played on. Stock take is played wherever two teams are. */
export function mapVotePool(mode: ArenaMatch['mode']): ArenaAreaId[] {
  return (mode === 'hardpoint' ? HARDPOINT_ARENAS.map(config => config.area) : mode === 'free-for-all' ? FFA_AREAS : TDM_AREAS).map(area => area.id);
}

/**
 * A handful of other arenas, each in a different district where the pool
 * allows, and not one of the `recent` arenas unless nothing else is left.
 */
export function drawMapOptions(match: VotableMatch, random: () => number = Math.random, recent: readonly ArenaAreaId[] = []): ArenaAreaId[] {
  const pool = mapVotePool(match.mode).filter(id => id !== match.area);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const fresh = pool.filter(id => !recent.includes(id)), stale = pool.filter(id => recent.includes(id));
  const picked: ArenaAreaId[] = [], regions = new Set([tdmArea(match.area)?.region]);
  for (const distinct of [true, false]) for (const id of [...fresh, ...stale]) {
    if (picked.length >= MAP_VOTE.choices) break;
    const region = tdmArea(id)!.region;
    if (picked.includes(id) || distinct && regions.has(region)) continue;
    picked.push(id); regions.add(region);
  }
  return picked;
}

const count = (votes: Record<string, ArenaAreaId>, option: ArenaAreaId) => Object.values(votes).filter(vote => vote === option).length;

/** Most human votes; bots settle a tie; chance settles what is left. With no votes at all the match moves on. */
export function mapVoteWinner(state: Pick<MapVoteState, 'options' | 'current' | 'votes' | 'bots'>, random: () => number = Math.random): ArenaAreaId {
  const best = (options: ArenaAreaId[], votes: Record<string, ArenaAreaId>) => { const top = Math.max(...options.map(option => count(votes, option))); return options.filter(option => count(votes, option) === top); };
  let tied = best(best(state.options, state.votes), state.bots);
  if (tied.length > 1 && !tied.some(option => count(state.votes, option) + count(state.bots, option))) tied = tied.filter(option => option !== state.current);
  return tied[Math.floor(random() * tied.length)] ?? state.current;
}

function validState(value: unknown, match: VotableMatch): value is MapVoteState {
  if (!value || typeof value !== 'object') return false;
  const state = value as Record<string, unknown>, pool = mapVotePool(match.mode);
  const options = state.options;
  if (!Array.isArray(options) || !options.length || options.length > MAP_VOTE.choices + 1 || new Set(options).size !== options.length || options.some(option => !pool.includes(option))) return false;
  const ballot = (votes: unknown) => !!votes && typeof votes === 'object' && Object.keys(votes).length <= 64 && Object.entries(votes).every(([id, vote]) => id.length <= 80 && options.includes(vote));
  return state.current === match.area && ballot(state.votes) && ballot(state.bots) && typeof state.remaining === 'number' && state.remaining >= 0 && state.remaining <= MAP_VOTE.seconds
    && (state.winner === undefined || options.includes(state.winner));
}

/**
 * Runs one vote. The host (or a solo player) draws the options, counts the
 * votes and names the winner; guests send their vote and show the host's count.
 * `resolved` is only called for the side that owns the match.
 */
export function connectMapVote(session: LanSession, match: VotableMatch, bots: readonly string[], changed: (state: MapVoteState) => void, resolved: (area: ArenaAreaId) => void,
  { random = Math.random, recent = [] as readonly ArenaAreaId[] } = {}) {
  const authority = session.role !== 'guest', host = authority ? session.id : session.getPeers()[0]?.id;
  let state: MapVoteState | undefined, disposed = false;
  if (!authority) {
    let mine: ArenaAreaId | undefined;
    const stop = session.subscribe((from, payload) => {
      if (from !== host || !payload || typeof payload !== 'object') return;
      const packet = payload as { type?: string; state?: unknown };
      if (packet.type !== 'map-vote-state' || !validState(packet.state, match)) return;
      state = packet.state;
      // The host's count wins, but a vote it has not heard yet stays lit.
      if (mine && !state.winner && !state.votes[session.id] && state.options.includes(mine)) state = { ...state, votes: { ...state.votes, [session.id]: mine } };
      changed(state);
    });
    return {
      vote(option: ArenaAreaId) {
        if (disposed || !state || state.winner || !state.options.includes(option)) return;
        mine = option; session.send({ type: 'map-vote', option }, host);
        state = { ...state, votes: { ...state.votes, [session.id]: option } }; changed(state);
      },
      dispose() { disposed = true; stop(); },
    };
  }
  const options = [...drawMapOptions(match, random, recent), match.area];
  const plan = bots.map(id => ({ id, at: 1.5 + random() * (MAP_VOTE.seconds - 8), option: options[Math.floor(random() * options.length)] }));
  const started = Date.now(); let deadline = started + MAP_VOTE.seconds * 1000, reveal: ReturnType<typeof setTimeout> | undefined;
  state = { options, current: match.area, votes: {}, bots: {}, remaining: MAP_VOTE.seconds };
  const publish = () => { if (disposed || !state) return; const copy = { ...state, votes: { ...state.votes }, bots: { ...state.bots } }; changed(copy); session.send({ type: 'map-vote-state', state: copy }); };
  const humans = () => [session.id, ...session.getPeers().map(peer => peer.id)];
  const settle = () => { if (state && !state.winner && humans().every(id => state!.votes[id])) deadline = Math.min(deadline, Date.now() + MAP_VOTE.settleSeconds * 1000); };
  const tick = (dirty = false) => {
    if (disposed || !state || state.winner) return;
    const now = Date.now(), elapsed = (now - started) / 1000;
    for (const bot of plan) if (bot.at <= elapsed && !state.bots[bot.id]) { state.bots[bot.id] = bot.option; dirty = true; }
    const remaining = Math.max(0, Math.ceil((deadline - now) / 1000));
    if (remaining !== state.remaining) { state.remaining = remaining; dirty = true; }
    if (now >= deadline) {
      const winner = mapVoteWinner(state, random); state.winner = winner; state.remaining = 0; dirty = true;
      reveal = setTimeout(() => { if (!disposed) resolved(winner); }, MAP_VOTE.revealSeconds * 1000);
    }
    if (dirty) publish();
  };
  const accept = (id: string, option: unknown) => {
    if (!state || state.winner || !state.options.includes(option as ArenaAreaId)) return;
    state.votes[id] = option as ArenaAreaId; settle(); tick(true);
  };
  const stop = session.subscribe((from, payload) => {
    if (!payload || typeof payload !== 'object' || !session.getPeers().some(peer => peer.id === from)) return;
    const packet = payload as { type?: string; option?: unknown };
    if (packet.type === 'map-vote') accept(from, packet.option);
  });
  const peers = session.onPeers(() => {
    if (!state || state.winner) return;
    const present = new Set(humans());
    state.votes = Object.fromEntries(Object.entries(state.votes).filter(([id]) => present.has(id)));
    settle(); tick(true);
  });
  const timer = setInterval(() => tick(), 250), beat = setInterval(publish, 1000);
  publish();
  return {
    vote(option: ArenaAreaId) { if (!disposed) accept(session.id, option); },
    dispose() { disposed = true; clearInterval(timer); clearInterval(beat); clearTimeout(reveal); stop(); peers(); },
  };
}

/** The arenas played lately in this page, newest last, so the next draw offers others. */
const played: ArenaAreaId[] = [];
export function notePlayedArena(area: ArenaAreaId) { const at = played.indexOf(area); if (at >= 0) played.splice(at, 1); played.push(area); if (played.length > 6) played.shift(); }
export const recentArenas = (): readonly ArenaAreaId[] => played;
