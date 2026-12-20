import { describe, expect, it } from 'vitest';
import { matchLinkUrl, readMatchLink, type FullMatchLink } from './match-link';
import { routeFromPath } from '../lib/routes';
import type { ArenaMatch } from './arena-match';

const settings: FullMatchLink = {
  bots: 5, squad: 'sniper', difficulty: 'hard', chat: 'clean',
  lobby: { enemy: { stars: 2, star: .7, duds: 0, dud: .4, from: 3, to: 5 }, friendly: { stars: 1, star: .4, duds: 1, dud: .4, from: 1, to: 3 } },
};
const ffa: ArenaMatch = { mode: 'free-for-all', area: 'smith-street' };
const tdm: ArenaMatch = { mode: 'team-deathmatch', area: 'dragon-courtyard' };

describe('match links', () => {
  it('opens the solo match it was copied from, with every setting it was played under', () => {
    const url = new URL(matchLinkUrl('https://blockplaysg.fun', ffa, settings)!);
    expect(url.pathname).toBe('/play/free-for-all/smith-street');
    expect(routeFromPath(url.pathname)).toBe('free-for-all-smith-street');
    expect(readMatchLink(url.search, ffa)).toEqual({ bots: 5, squad: 'sniper', difficulty: 'hard', chat: 'clean', lobby: { enemy: settings.lobby.enemy } });
  });

  it('carries both sides of bots for team modes but no bot count', () => {
    const url = new URL(matchLinkUrl('https://blockplaysg.fun', tdm, settings)!);
    expect(routeFromPath(url.pathname)).toBe('dragon-courtyard');
    expect(url.searchParams.has('bots')).toBe(false);
    expect(readMatchLink(url.search, tdm)).toEqual({ difficulty: 'hard', chat: 'clean', lobby: settings.lobby });
    expect(routeFromPath(new URL(matchLinkUrl('https://x.test', { mode: 'hardpoint', area: 'dragon-courtyard' }, settings)!).pathname)).toBe('hardpoint-dragon-courtyard');
  });

  it('sets nothing from an ordinary address and ignores values it cannot use', () => {
    expect(readMatchLink('', ffa)).toBeUndefined();
    expect(readMatchLink('?room=ABC123', ffa)).toBeUndefined();
    expect(readMatchLink('?bots=99&squad=ninja&ai=godlike&chat=loud&foe=1-2-3', ffa)).toEqual({ bots: 6 });
    expect(readMatchLink('?bots=-3', ffa)).toEqual({ bots: 0 });
    // A team match fills its own teams.
    expect(readMatchLink('?bots=2&squad=tank', tdm)).toBeUndefined();
  });

  it('clamps a hand-edited side to settings a match can use', () => {
    expect(readMatchLink('?foe=9-250-1-40-5-1', ffa)?.lobby?.enemy).toEqual({ stars: 4, star: 1, duds: 1, dud: .4, from: 1, to: 5 });
  });
});
