import { afterEach, describe, expect, it, vi } from 'vitest';
import { connectMapVote, drawMapOptions, MAP_VOTE, mapVotePool, mapVoteWinner, votableMatch, type MapVoteState } from './map-vote';
import { tdmArea, type ArenaAreaId } from './arena-match';
import { hardpointArena } from './hardpoint';
import type { LanSession } from './lan-peer';

afterEach(() => vi.useRealTimers());
const seeded = (seed = 7) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** A host and guests joined by an in-memory relay, like the room server: guests only reach the host. */
function room(ids: string[]) {
  const listeners = ids.map(() => new Set<(from: string, payload: unknown) => void>()), peers = ids.map(() => new Set<() => void>());
  let present = [...ids];
  const sessions = ids.map((id, i): LanSession => ({
    id, name: id, role: i ? 'guest' : 'host', close() {},
    getPeers: () => i ? [{ id: ids[0], name: ids[0] }] : present.filter(other => other !== id).map(other => ({ id: other, name: other })),
    subscribe: handler => { listeners[i].add(handler); return () => { listeners[i].delete(handler); }; },
    onPeers: handler => { peers[i].add(handler); return () => { peers[i].delete(handler); }; },
    send: (payload, to) => { for (const target of to ? [ids.indexOf(to)] : i ? [0] : ids.map((_, n) => n).slice(1)) if (present.includes(ids[target])) for (const handler of [...listeners[target]]) handler(id, JSON.parse(JSON.stringify(payload))); },
  }));
  return { sessions, listeners, leave(id: string) { present = present.filter(other => other !== id); peers[0].forEach(handler => handler()); } };
}

describe('next-arena vote', () => {
  it('offers other arenas of the same mode, from different districts, avoiding recent ones', () => {
    for (const mode of ['team-deathmatch', 'hardpoint', 'free-for-all'] as const) for (let seed = 1; seed < 40; seed++) {
      const match = { mode, area: 'smith-street' as ArenaAreaId }, recent: ArenaAreaId[] = ['dragon-courtyard', 'container-yard'];
      const options = drawMapOptions(match, seeded(seed), recent);
      expect(options).toHaveLength(MAP_VOTE.choices);
      expect(new Set(options).size).toBe(options.length);
      expect(options).not.toContain(match.area);
      expect(options.some(option => recent.includes(option))).toBe(false);
      expect(new Set([tdmArea(match.area)!.region, ...options.map(option => tdmArea(option)!.region)]).size).toBe(options.length + 1);
      for (const option of options) { expect(mapVotePool(mode)).toContain(option); if (mode === 'hardpoint') expect(hardpointArena(option)).toBeTruthy(); }
    }
    expect(votableMatch({ mode: 'free-for-all' })).toBe(false);
    expect(votableMatch({ mode: 'hardpoint', area: 'smith-street' })).toBe(true);
  });

  it('falls back to recent arenas rather than offering fewer', () => {
    const match = { mode: 'team-deathmatch' as const, area: 'smith-street' as ArenaAreaId };
    expect(drawMapOptions(match, seeded(), mapVotePool('team-deathmatch'))).toHaveLength(MAP_VOTE.choices);
  });

  it('lets players decide, bots break their ties, and moves on when nobody votes', () => {
    const base = { options: ['dragon-courtyard', 'container-yard', 'bishan-court', 'smith-street'] as ArenaAreaId[], current: 'smith-street' as ArenaAreaId };
    const bots = { b1: 'bishan-court', b2: 'bishan-court', b3: 'bishan-court', b4: 'container-yard' } as Record<string, ArenaAreaId>;
    expect(mapVoteWinner({ ...base, votes: { a: 'dragon-courtyard' }, bots })).toBe('dragon-courtyard');
    expect(mapVoteWinner({ ...base, votes: { a: 'dragon-courtyard', b: 'container-yard' }, bots })).toBe('container-yard');
    expect(mapVoteWinner({ ...base, votes: {}, bots })).toBe('bishan-court');
    for (let seed = 1; seed < 30; seed++) expect(mapVoteWinner({ ...base, votes: {}, bots: {} }, seeded(seed))).not.toBe('smith-street');
    expect(mapVoteWinner({ ...base, votes: { a: 'smith-street' }, bots })).toBe('smith-street');
  });

  it('runs a solo vote: bots trickle in, the pick shortens the clock, then the winner is acted on once', () => {
    vi.useFakeTimers();
    const { sessions: [solo] } = room(['me']); solo.role = 'solo';
    const states: MapVoteState[] = [], resolved = vi.fn();
    const vote = connectMapVote(solo, { mode: 'team-deathmatch', area: 'smith-street' }, ['b1', 'b2', 'b3'], state => states.push(state), resolved, { random: seeded(3) });
    expect(states.at(-1)).toMatchObject({ current: 'smith-street', remaining: MAP_VOTE.seconds, votes: {}, bots: {} });
    expect(states.at(-1)!.options.at(-1)).toBe('smith-street');
    vi.advanceTimersByTime(5000);
    expect(states.at(-1)!.remaining).toBe(MAP_VOTE.seconds - 5);
    const pick = states.at(-1)!.options[1];
    vote.vote('not-an-arena' as ArenaAreaId); expect(states.at(-1)!.votes).toEqual({});
    vote.vote(pick);
    expect(states.at(-1)!.votes).toEqual({ me: pick });
    expect(states.at(-1)!.remaining).toBeLessThanOrEqual(MAP_VOTE.settleSeconds);
    vi.advanceTimersByTime(MAP_VOTE.settleSeconds * 1000 + 250);
    expect(states.at(-1)!.winner).toBe(pick); expect(resolved).not.toHaveBeenCalled();
    vote.vote(states.at(-1)!.options[0]); expect(states.at(-1)!.votes).toEqual({ me: pick });
    vi.advanceTimersByTime(MAP_VOTE.revealSeconds * 1000);
    expect(resolved).toHaveBeenCalledExactlyOnceWith(pick);
    vi.advanceTimersByTime(60_000); expect(resolved).toHaveBeenCalledTimes(1);
    vote.dispose(); expect(vi.getTimerCount()).toBe(0);
  });

  it('lets the bots choose when a solo player sits the vote out', () => {
    vi.useFakeTimers();
    const { sessions: [solo] } = room(['me']); solo.role = 'solo';
    const states: MapVoteState[] = [], resolved = vi.fn();
    const vote = connectMapVote(solo, { mode: 'hardpoint', area: 'smith-street' }, ['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'], state => states.push(state), resolved, { random: seeded(11) });
    vi.advanceTimersByTime(MAP_VOTE.seconds * 1000 + 250);
    const last = states.at(-1)!;
    expect(Object.keys(last.bots)).toHaveLength(7);
    // The winner is one of the options the bots backed most. mapVoteWinner breaks a tie at random, so asking it again
    // only agrees when there is no tie (which depends on how many arenas are in the pool).
    const backing = (option: string) => Object.values(last.bots).filter(vote => vote === option).length;
    expect(backing(last.winner!)).toBe(Math.max(...last.options.map(backing)));
    expect([...Array(40)].map(() => mapVoteWinner(last))).toContain(last.winner);
    vi.advanceTimersByTime(MAP_VOTE.revealSeconds * 1000); expect(resolved).toHaveBeenCalledWith(last.winner);
    vote.dispose();
  });

  it('counts guests on the host, mirrors the count to them, and ignores forged or invalid packets', () => {
    vi.useFakeTimers();
    const { sessions, listeners, leave } = room(['host', 'ann', 'ben']), match = { mode: 'team-deathmatch' as const, area: 'smith-street' as ArenaAreaId };
    const seen: (MapVoteState | undefined)[] = [undefined, undefined, undefined], resolved = [vi.fn(), vi.fn(), vi.fn()];
    // Guests reach the post-match screen first; the host's first heartbeat brings them in.
    const guests = [1, 2].map(i => connectMapVote(sessions[i], match, [], state => seen[i] = state, resolved[i]));
    const host = connectMapVote(sessions[0], match, ['b1'], state => seen[0] = state, resolved[0], { random: seeded(5) });
    expect(seen[1]?.options).toEqual(seen[0]!.options);
    const [first, second] = seen[0]!.options;
    guests[0].vote(first);
    expect(seen[0]!.votes).toEqual({ ann: first }); expect(seen[2]!.votes).toEqual({ ann: first });
    // Not from the host, not a peer, not an option.
    listeners[1].forEach(handler => handler('ben', { type: 'map-vote-state', state: { ...seen[0]!, winner: second } })); expect(seen[1]!.winner).toBeUndefined();
    listeners[0].forEach(handler => handler('stranger', { type: 'map-vote', option: second })); expect(seen[0]!.votes).toEqual({ ann: first });
    listeners[0].forEach(handler => handler('ben', { type: 'map-vote', option: 'tuas' })); expect(seen[0]!.votes).toEqual({ ann: first });
    listeners[1].forEach(handler => handler('host', { type: 'map-vote-state', state: { ...seen[0]!, options: ['nowhere'] } })); expect(seen[1]!.options).toEqual(seen[0]!.options);
    host.vote(second); guests[0].vote(second);
    expect(seen[0]!.votes).toEqual({ host: second, ann: second });
    expect(seen[0]!.remaining).toBe(MAP_VOTE.seconds);
    // Ben leaves without voting: everyone left has voted, so the clock drops.
    leave('ben');
    expect(seen[0]!.remaining).toBeLessThanOrEqual(MAP_VOTE.settleSeconds);
    vi.advanceTimersByTime(MAP_VOTE.settleSeconds * 1000 + 250);
    expect(seen[0]!.winner).toBe(second); expect(seen[1]!.winner).toBe(second);
    guests[0].vote(first); expect(seen[0]!.votes.ann).toBe(second);
    vi.advanceTimersByTime(MAP_VOTE.revealSeconds * 1000);
    expect(resolved[0]).toHaveBeenCalledExactlyOnceWith(second); expect(resolved[1]).not.toHaveBeenCalled();
    host.dispose(); guests.forEach(guest => guest.dispose());
    expect(vi.getTimerCount()).toBe(0); listeners.forEach(set => expect(set.size).toBe(0));
  });
});
