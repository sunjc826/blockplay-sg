import { describe, expect, it } from 'vitest';
import { BOT_HOLD, holdStep, leavesForNext, runsToStation } from './bot-hold';
import { createArena, type ArenaEnvironment } from './arena-rules';
import { HARDPOINT_AREA, HARDPOINT_RULES, inControlSite, SMITH_CONTROL_SITES } from './hardpoint';
import { INFANTRY_SPEED } from './fps-movement';

const site = { x: 0, z: 0, radius: 4 }, preview = HARDPOINT_RULES.previewSeconds;
describe('which station to be on', () => {
  const far = { preview, on: false, holding: 0, rank: -1 }, there = { preview, on: true, toSite: 1, toNext: 40 };
  it('goes to the open one while there is time to be of use there', () => {
    expect(leavesForNext({ ...far, remaining: 50, toSite: 80, toNext: 20 })).toBe(false);
    expect(leavesForNext({ ...far, remaining: 20, toSite: 10, toNext: 60 })).toBe(false);
  });
  it('goes on to the next one when it would only arrive as this one closes', () => {
    expect(leavesForNext({ ...far, remaining: 20, toSite: 60, toNext: 60 })).toBe(true);
    expect(leavesForNext({ ...far, remaining: BOT_HOLD.ahead + 1, toSite: 200, toNext: 60 })).toBe(false);
  });
  it('never takes the last one off a station early', () => {
    for (let remaining = 0; remaining <= 60; remaining++) for (let holding = 1; holding <= 6; holding++) expect(Array.from({ length: holding }, (_, rank) => leavesForNext({ ...there, remaining, holding, rank })).some(leaves => !leaves)).toBe(true);
    // One goes ahead to be there as it opens; the rest wait to be shown.
    const gone = (remaining: number) => Array.from({ length: 4 }, (_, rank) => leavesForNext({ ...there, remaining, holding: 4, rank })).filter(Boolean).length;
    expect(gone(30)).toBe(0); expect(gone(15)).toBe(1); expect(gone(preview)).toBe(2);
  });
});
describe('getting there and staying', () => {
  it('runs when nobody is in view and it is not there yet', () => {
    expect(runsToStation({ distance: 40, engaged: false })).toBe(true); expect(runsToStation({ distance: 40, engaged: true })).toBe(false); expect(runsToStation({ distance: 5, engaged: false })).toBe(false);
  });
  it('keeps a sidestep inside the circle, from anywhere in it', () => {
    expect(holdStep({ x: 0, z: 0 }, { dx: .2, dz: .1 }, site)).toEqual({ dx: .2, dz: .1 });
    for (const r of [3, 3.5, 3.9, 4]) for (let a = 0; a < 6.3; a += .4) for (let b = 0; b < 6.3; b += .4) {
      const from = { x: Math.sin(a) * r, z: Math.cos(a) * r }, step = holdStep(from, { dx: Math.sin(b) * .3, dz: Math.cos(b) * .3 }, site);
      expect(Math.hypot(from.x + step.dx, from.z + step.dz)).toBeLessThanOrEqual(Math.max(r, site.radius - BOT_HOLD.edge) + 1e-9);
      expect(Math.hypot(step.dx, step.dz)).toBeLessThan(.65);
    }
  });
  it('gets a side onto a station at a run, and keeps it there', () => {
    const { bounds } = HARDPOINT_AREA, sites = SMITH_CONTROL_SITES.map((s, i) => ({ ...s, x: -10 + i * 14, z: 85 }));
    // The two sides behind a wall each from the other, so that nothing but the walk decides it.
    const wall = [{ minX: bounds.minX, maxX: bounds.maxX, minZ: 109.5, maxZ: 110.5 }], spawns = { alpha: [-24, -16, -8, 0, 8, 16].map(x => ({ x, z: 60 })), bravo: [-24, -16, -8, 0, 8, 16].map(x => ({ x, z: 118 })) };
    const arena = createArena(wall, 0, 'assault', { bounds, spawns: [...spawns.alpha, ...spawns.bravo], hardpoint: { area: { ...HARDPOINT_AREA, spawns }, sites },
      move: (p: { x: number; z: number }, dx: number, dz: number) => ({ x: p.x + dx, z: p.z > 110 ? Math.max(111, p.z + dz) : Math.min(109, p.z + dz) }) } as unknown as ArenaEnvironment);
    let fastest = 0, first = 0, held = 0, before = new Map(arena.snapshot().actors.map(a => [a.id, a]));
    for (let n = 0; n < 45 * 20; n++) {
      arena.step(.05); const s = arena.snapshot(), on = s.actors.filter(a => a.team === 'alpha' && inControlSite(a, sites[0])).length;
      for (const a of s.actors) { const b = before.get(a.id); if (b?.alive && a.alive && a.team === 'alpha') fastest = Math.max(fastest, Math.hypot(a.x - b.x, a.z - b.z) / .05); }
      before = new Map(s.actors.map(a => [a.id, a]));
      if (on && !first) first = s.elapsed; if (on) held += .05;
    }
    expect(fastest).toBeGreaterThan(INFANTRY_SPEED.walk); expect(first).toBeGreaterThan(0); expect(first).toBeLessThan(12);
    // Once there, somebody always is.
    expect(held).toBeGreaterThan(45 - first - .5);
  });
});
