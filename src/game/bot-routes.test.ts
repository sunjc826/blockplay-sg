import { describe, expect, it } from 'vitest';
import { BOT_ROUTES, routeLeaning } from './bot-routes';
import { createArena } from './arena-rules';
import { createVerticalNavigator } from './vertical-navigation';

describe('which way a bot goes', () => {
  it('a leaning never makes ground cheaper, never adds more than its limit, and changes slowly from place to place', () => {
    for (const seed of [1, 77, 4242, 0xfffffff0]) {
      const lean = routeLeaning(seed);
      for (let x = -200; x <= 200; x += 13) for (let z = -200; z <= 200; z += 17) {
        const here = lean({ x, z });
        expect(here).toBeGreaterThanOrEqual(0);
        expect(here).toBeLessThanOrEqual(BOT_ROUTES.lean);
        expect(Math.abs(lean({ x: x + .5, z }) - here)).toBeLessThan(BOT_ROUTES.lean * .12);
      }
    }
  });

  it('one bot leans the same way all its life, and two bots lean differently', () => {
    const one = routeLeaning(5), same = routeLeaning(5), other = routeLeaning(6);
    const points = Array.from({ length: 40 }, (_, i) => ({ x: i * 9 - 180, z: i * 5 - 60 }));
    expect(points.map(one)).toEqual(points.map(same));
    expect(points.filter(p => Math.abs(one(p) - other(p)) > BOT_ROUTES.lean * .15).length).toBeGreaterThan(10);
  });

  // A block with a way round each side of it, the same length: the planner alone always goes round the same side.
  const ground = { bounds: { minX: -60, maxX: 60, minZ: -60, maxZ: 60 }, obstacles: [{ minX: -12, maxX: 12, minZ: -20, maxZ: 20, maxY: 4 }], surfaces: [], traversalObstacles: [] };
  const anchors = [{ x: 0, z: -40 }, { x: 0, z: 40 }, ...[-16, 16].flatMap(x => [-24, 0, 24].map(z => ({ x, z })))];
  const plan = (navigator: ReturnType<typeof createVerticalNavigator>, leaning?: (p: { x: number; z: number }) => number) => {
    const search = navigator.plan({ x: 0, y: 0, z: -40 }, { x: 0, y: 0, z: 40 }, undefined, [], false, leaning);
    let step = search.next(); while (!step.done) step = search.next();
    return step.value;
  };
  const length = (path: readonly { x: number; z: number }[]) => path.reduce((sum, p, i) => sum + Math.hypot(p.x - (i ? path[i - 1].x : 0), p.z - (i ? path[i - 1].z : -40)), 0);

  it('bots of different leanings go round a block by both sides, and none goes far out of its way', () => {
    const navigator = createVerticalNavigator(ground, anchors), plain = plan(navigator);
    expect(plain.length).toBeGreaterThan(1);
    const side = (path: readonly { x: number }[]) => Math.sign(path.find(p => Math.abs(p.x) > 12)!.x);
    // Without a leaning it is the same side every time.
    expect(side(plan(navigator))).toBe(side(plain));
    const sides = { [-1]: 0, [1]: 0 } as Record<number, number>;
    for (let seed = 1; seed <= 40; seed++) {
      const path = plan(navigator, routeLeaning(seed * 7919));
      sides[side(path)]++;
      expect(length(path)).toBeLessThanOrEqual(length(plain) * (1 + BOT_ROUTES.lean));
    }
    expect(sides[-1]).toBeGreaterThanOrEqual(8);
    expect(sides[1]).toBeGreaterThanOrEqual(8);
  });

  it('a way that is much longer is still the way nobody takes', () => {
    // The same block, but the west way round is walled off far out: three times the walk.
    const lopsided = { ...ground, obstacles: [...ground.obstacles, { minX: -50, maxX: -12, minZ: -2, maxZ: 2, maxY: 4 }] };
    const navigator = createVerticalNavigator(lopsided, [...anchors, { x: -54, z: -6 }, { x: -54, z: 6 }]);
    for (let seed = 1; seed <= 40; seed++) expect(plan(navigator, routeLeaning(seed * 7919)).every(p => p.x > -13)).toBe(true);
  });

  it('a match given a seed of its own opens differently, and the same seed opens the same', () => {
    const environment = (seed?: number) => ({ bounds: { minX: 900, maxX: 1100, minZ: 900, maxZ: 1100 }, spawns: [{ x: 1000, z: 1000 }, { x: 1040, z: 1040 }, { x: 960, z: 1040 }, { x: 1040, z: 960 }],
      move: (p: { x: number; z: number }, dx: number, dz: number) => ({ x: p.x + dx, z: p.z + dz }), endless: true, ...(seed === undefined ? {} : { seed }) });
    const opening = (seed?: number) => { const arena = createArena([], 6, 'assault', environment(seed)); for (let t = 0; t < 4; t += .1) arena.step(.1); return arena.snapshot().actors.map(a => `${a.x.toFixed(2)},${a.z.toFixed(2)}`).join(' '); };
    expect(opening()).toBe(opening());
    expect(opening(1234)).toBe(opening(1234));
    expect(opening(1234)).not.toBe(opening());
    expect(opening(1234)).not.toBe(opening(99));
  });
});
