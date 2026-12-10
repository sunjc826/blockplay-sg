import { afterEach, expect, it, vi } from 'vitest';
import { connectArenaMatch } from './arena-match-session';
import type { ArenaMatch } from './arena-match';
import type { LanSession } from './lan-peer';

afterEach(() => vi.useRealTimers());

it('gives a guest the host\'s arena, and each arena the room moves on to', () => {
  vi.useFakeTimers();
  const ids = ['host', 'guest'], listeners = ids.map(() => new Set<(from: string, payload: unknown) => void>());
  const sessions = ids.map((id, i): LanSession => ({
    id, name: id, role: i ? 'guest' : 'host', close() {}, getPeers: () => [{ id: ids[1 - i], name: ids[1 - i] }], onPeers: () => () => {},
    subscribe: handler => { listeners[i].add(handler); return () => { listeners[i].delete(handler); }; },
    send: payload => { for (const handler of [...listeners[1 - i]]) handler(id, JSON.parse(JSON.stringify(payload))); },
  }));
  const first: ArenaMatch = { mode: 'team-deathmatch', area: 'smith-street' }, second: ArenaMatch = { mode: 'team-deathmatch', area: 'bishan-court' };
  const seen = vi.fn(), own = vi.fn();
  const stopGuest = connectArenaMatch(sessions[1], { mode: 'free-for-all' }, seen);
  let stopHost = connectArenaMatch(sessions[0], first, own);
  expect(own).toHaveBeenCalledExactlyOnceWith(first); expect(seen).toHaveBeenCalledExactlyOnceWith(first);
  // The guest stops asking once it knows, and a repeat of the same arena is not a change.
  vi.advanceTimersByTime(3000); expect(seen).toHaveBeenCalledTimes(1);
  listeners[1].forEach(handler => handler('host', { type: 'arena-config', match: first })); expect(seen).toHaveBeenCalledTimes(1);
  // The host's match screen starts again on the arena the vote chose.
  stopHost(); stopHost = connectArenaMatch(sessions[0], second, own);
  expect(seen).toHaveBeenLastCalledWith(second); expect(seen).toHaveBeenCalledTimes(2);
  listeners[1].forEach(handler => handler('intruder', { type: 'arena-config', match: first }));
  listeners[1].forEach(handler => handler('host', { type: 'arena-config', match: { mode: 'team-deathmatch', area: 'nowhere' } }));
  expect(seen).toHaveBeenCalledTimes(2);
  stopHost(); stopGuest(); expect(vi.getTimerCount()).toBe(0);
});
