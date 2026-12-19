import { describe, expect, it } from 'vitest';
import { ARENA_TEAMS, LARGE_RULES, TDM_AREAS, TDM_RULES, FFA_RULES, matchRules } from './arena-match';
import { createArena } from './arena-rules';
import { validArenaSnapshot } from './arena-runtime';
import { buildTeamDeathmatchWorld } from './team-deathmatch-world';
import { matchSummary } from './match-menu';
import { getPhysicalWalkSurfaces, getTraversalObstacles } from './vertical-routes';

describe('large matches', () => {
  it('gives an arena its rules by its size, and every other arena the rules it always had', () => {
    expect(matchRules()).toMatchObject({ large: false, teamSize: TDM_RULES.teamSize, scoreLimit: TDM_RULES.scoreLimit, duration: TDM_RULES.duration, ffaKillLimit: FFA_RULES.killLimit, ffaDuration: FFA_RULES.duration, ffaBots: 3 });
    expect(matchRules({ size: 'large' })).toMatchObject({ large: true, teamSize: 8, scoreLimit: LARGE_RULES.scoreLimit, duration: LARGE_RULES.duration, ffaBots: 15 });
    // A longer match to a higher limit, asking no more of each player a minute than the small game does.
    expect(LARGE_RULES.duration).toBeGreaterThan(TDM_RULES.duration); expect(LARGE_RULES.scoreLimit).toBeGreaterThan(TDM_RULES.scoreLimit);
    expect(LARGE_RULES.scoreLimit / LARGE_RULES.teamSize / LARGE_RULES.duration).toBeLessThanOrEqual(TDM_RULES.scoreLimit / TDM_RULES.teamSize / TDM_RULES.duration);
    expect(TDM_AREAS.filter(a => a.size === 'large').map(a => a.id)).toEqual(['marina-bayfront', 'raffles-riverfront', 'queenstown-stirling', 'chinatown-lanes', 'kampong-mosque', 'geylang-road', 'orchard-belt', 'yishun-town', 'little-india-serangoon', 'katong-east-coast', 'tampines-central', 'toa-payoh-blocks', 'bishan-river']);
    expect(matchSummary({ mode: 'team-deathmatch', area: 'marina-bayfront' }).capacity).toContain('8 vs 8');
    expect(matchSummary({ mode: 'team-deathmatch', area: 'marina-gardens' }).capacity).toContain('4 vs 4');
  });
  it('fields eight a side on Bayfront, each with a start of their own, and the host and a guest agree on the count', () => {
    const area = TDM_AREAS.find(a => a.id === 'marina-bayfront')!, w = buildTeamDeathmatchWorld(area.id);
    try {
      for (const team of ARENA_TEAMS) expect(area.spawns[team].length).toBeGreaterThanOrEqual(LARGE_RULES.teamSize);
      const terrain = { bounds: w.bounds, obstacles: w.obstacles, surfaces: getPhysicalWalkSurfaces(w.scene), traversalObstacles: getTraversalObstacles(w.scene) };
      const arena = createArena(w.obstacles, 0, 'mixed', w.environment, undefined, terrain), snapshot = arena.snapshot();
      expect(snapshot.actors).toHaveLength(16);
      for (const team of ARENA_TEAMS) expect(snapshot.actors.filter(a => a.team === team)).toHaveLength(8);
      expect(snapshot.actors.every(a => a.alive)).toBe(true);
      expect(validArenaSnapshot(JSON.parse(JSON.stringify(snapshot)), w.environment)).toBe(true);
      // A snapshot with a small game's eight would not pass for this arena.
      expect(validArenaSnapshot({ ...snapshot, actors: snapshot.actors.filter((_, i) => i % 2 === 0) }, w.environment)).toBe(false);
      // A player takes a bot's place: still eight a side.
      arena.addPlayer('p1', 'Player');
      const joined = arena.snapshot();
      expect(joined.actors).toHaveLength(16); expect(joined.actors.filter(a => !a.bot)).toHaveLength(1);
      // Both of the district's events are bound here.
      expect(w.environment.levolution!.events.map(e => e.binding.id)).toEqual(['marina-bayfront-tree', 'marina-bayfront-cannonball']);
    } finally { w.dispose(); }
  });
});
