import { describe, expect, it } from 'vitest';
import { ARENA_TEAMS, LARGE_RULES, TDM_AREAS, TDM_RULES, FFA_RULES, matchRules, mostBots, startingBots, type ArenaMatch } from './arena-match';
import { createArena } from './arena-rules';
import { validArenaSnapshot } from './arena-runtime';
import { buildTeamDeathmatchWorld } from './team-deathmatch-world';
import { matchSummary } from './match-menu';
import { getPhysicalWalkSurfaces, getTraversalObstacles } from './vertical-routes';
import { createVerticalNavigator } from './vertical-navigation';

describe('large matches', () => {
  it('has two ways between Bayfront\'s ends: through the Sands strip, and over the Helix Bridge and down Raffles Quay', () => {
    const area = TDM_AREAS.find(a => a.id === 'marina-bayfront')!, w = buildTeamDeathmatchWorld(area.id);
    try {
      const navigator = createVerticalNavigator({ bounds: w.bounds, obstacles: w.obstacles, surfaces: getPhysicalWalkSurfaces(w.scene), traversalObstacles: getTraversalObstacles(w.scene) }, w.environment.navigationAnchors);
      const route = (from: { x: number; z: number }, to: { x: number; z: number }, closed: { minX: number; maxX: number; minZ: number; maxZ: number }[] = []) => {
        // From the ground to the ground: three of the patrol points stand on the south road, a kerb below the pavement.
        const ground = (p: { x: number; z: number }) => ({ ...p, y: w.bounds.groundHeight?.(p.x, p.z) ?? 0 });
        const search = navigator.plan(ground(from), ground(to), undefined, closed);
        let step = search.next(); while (!step.done) step = search.next();
        return step.value;
      };
      const length = (path: readonly { x: number; z: number }[], from: { x: number; z: number }) => path.reduce((sum, p, i) => sum + Math.hypot(p.x - (i ? path[i - 1] : from).x, p.z - (i ? path[i - 1] : from).z), 0);
      const museum = area.spawns.alpha[2], gardens = area.spawns.bravo[2], sands = [{ minX: 44, maxX: 110, minZ: -1, maxZ: 1 }], helix = [{ minX: -5, maxX: 5, minZ: -46, maxZ: -24 }];
      const short = route(museum, gardens), round = route(museum, gardens, sands), back = route(gardens, museum, sands);
      // The short way keeps to the east of the bay; with it shut the walk goes over the bridge's deck and down the west quay.
      expect(short.length).toBeGreaterThan(1); expect(short.every(p => p.x > -55)).toBe(true);
      expect(round.some(p => p.y > 3 && Math.abs(p.x) < 30)).toBe(true); expect(round.some(p => p.x < -57 && p.y < .5)).toBe(true);
      expect(back.some(p => p.y > 3 && Math.abs(p.x) < 30)).toBe(true);
      // Much of a length, so it is a choice and not a detour.
      expect(length(round, museum)).toBeLessThan(length(short, museum) * 1.15);
      // Those two are all there is: the bay is still a wall.
      expect(route(museum, gardens, [...sands, ...helix])).toEqual([]);
      // Every point bots are sent to can be stood on and reached from both starts.
      for (const patrol of area.patrols) for (const start of [museum, gardens]) expect(route(start, patrol).length, `${patrol.x},${patrol.z}`).toBeGreaterThan(0);
    } finally { w.dispose(); }
  }, 60_000);
  it('gives an arena its rules by its size, and every other arena the rules it always had', () => {
    expect(matchRules()).toMatchObject({ large: false, teamSize: TDM_RULES.teamSize, scoreLimit: TDM_RULES.scoreLimit, duration: TDM_RULES.duration, ffaKillLimit: FFA_RULES.killLimit, ffaDuration: FFA_RULES.duration, ffaBots: 3 });
    expect(matchRules({ size: 'large' })).toMatchObject({ large: true, teamSize: 8, scoreLimit: LARGE_RULES.scoreLimit, duration: LARGE_RULES.duration, ffaBots: 15 });
    // A longer match to a higher limit, asking no more of each player a minute than the small game does.
    expect(LARGE_RULES.duration).toBeGreaterThan(TDM_RULES.duration); expect(LARGE_RULES.scoreLimit).toBeGreaterThan(TDM_RULES.scoreLimit);
    expect(LARGE_RULES.scoreLimit / LARGE_RULES.teamSize / LARGE_RULES.duration).toBeLessThanOrEqual(TDM_RULES.scoreLimit / TDM_RULES.teamSize / TDM_RULES.duration);
    expect(TDM_AREAS.filter(a => a.size === 'large').map(a => a.id)).toEqual(['marina-bayfront', 'raffles-riverfront', 'queenstown-stirling', 'chinatown-lanes', 'kampong-mosque', 'changi-jewel', 'changi-station', 'thomson-plaza', 'harbourfront-vivocity', 'sentosa-imbiah', 'tuas-shipyard', 'geylang-road', 'timah-hill', 'orchard-belt', 'yishun-town', 'little-india-serangoon', 'katong-east-coast', 'tampines-central', 'toa-payoh-blocks', 'bishan-river', 'punggol-waterway', 'jurong-gateway', 'woodlands-centre', 'ubin-kampong', 'gardens-palm-valley']);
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

it('fills a large arena to sixteen where everybody is alone, round the people already in the room', () => {
  const large = TDM_AREAS.find(area => area.size === 'large')!, small = TDM_AREAS.find(area => area.size !== 'large')!;
  for (const mode of ['free-for-all', 'weapon-ladder'] as const) {
    const at = (area: string) => ({ mode, area }) as ArenaMatch;
    expect(startingBots(at(large.id))).toBe(15); expect(startingBots(at(large.id), 3)).toBe(12);
    expect(startingBots(at(small.id))).toBe(3); expect(startingBots(at(small.id), 3)).toBe(3);
  }
  expect(startingBots({ mode: 'free-for-all' })).toBe(3); expect(startingBots({ mode: 'team-deathmatch', area: large.id })).toBe(3);
  expect(mostBots(large)).toBe(15); expect(mostBots(small)).toBe(6); expect(mostBots()).toBe(6);
});
