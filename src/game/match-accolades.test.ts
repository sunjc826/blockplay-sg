import { expect, it } from 'vitest';
import { matchAccolades, matchStanding } from './match-accolades';
import { createArena } from './arena-rules';
import { HARDPOINT_AREA, SMITH_CONTROL_SITES } from './hardpoint';
import { createRegionMovement } from './region-collision';

const hardpoint = () => { const area = HARDPOINT_AREA; return createArena([], 0, 'mixed', { bounds: area.bounds, move: createRegionMovement(area.bounds).move, spawns: [...area.spawns.alpha, ...area.spawns.bravo], hardpoint: { area, sites: SMITH_CONTROL_SITES } }).snapshot(); };

it('names whoever led each stat, the winning side first, and never hands an honour down', () => {
  const s = hardpoint(), alpha = s.actors.filter(a => a.team === 'alpha'), bravo = s.actors.filter(a => a.team === 'bravo');
  expect(matchAccolades(s)).toEqual([]);
  s.finished = true; s.winner = 'Bravo';
  alpha[0].kills = 14; alpha[0].deaths = 9; alpha[1].controlSeconds = 80; alpha[1].kills = 2; alpha[1].deaths = 1;
  bravo[0].kills = 9; bravo[0].deaths = 4; bravo[0].controlSeconds = 30; bravo[1].kills = 3; bravo[1].deaths = 0;
  const honours = matchAccolades(s);
  expect(honours.map(h => [h.id, h.actor])).toEqual([['mvp', bravo[0].id], ['anchor', alpha[1].id], ['eliminations', alpha[0].id], ['survivor', bravo[1].id]]);
  expect(honours[1].detail).toBe('1:20 on the point'); expect(honours[2].detail).toBe('14 eliminations'); expect(honours[3].detail).toBe('0 deaths');
  expect(new Set(honours.map(h => h.actor)).size).toBe(honours.length);
  expect(matchStanding(s, bravo[1].id)).toMatchObject({ outcome: 'victory', of: 4 });
  expect(matchStanding(s, alpha[1].id)).toEqual({ outcome: 'defeat', place: 1, of: 4 });
  // The anchor also died least once Bravo's survivor has a death: nobody else is called hardest to kill.
  bravo[1].deaths = 2; expect(matchAccolades(s).map(h => h.id)).toEqual(['mvp', 'anchor', 'eliminations']);
  s.winner = 'Draw'; expect(matchStanding(s, alpha[0].id)?.outcome).toBe('draw');
  expect(matchStanding(s, 'nobody')).toBeNull();
});

it('ranks a free-for-all across everyone', () => {
  const s = createArena([], 3).snapshot(), [one, two] = s.actors;
  one.kills = 15; two.kills = 6; two.deaths = 2; s.finished = true; s.winner = one.name;
  expect(matchStanding(s, one.id)).toEqual({ outcome: 'victory', place: 1, of: s.actors.length });
  expect(matchStanding(s, two.id)).toMatchObject({ outcome: 'defeat', place: 2 });
  expect(matchAccolades(s)[0]).toMatchObject({ id: 'mvp', actor: one.id, bot: true });
});
