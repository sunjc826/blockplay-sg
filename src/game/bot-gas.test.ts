import { describe, expect, it } from 'vitest';
import { createArena, type ArenaEnvironment } from './arena-rules';
import { BOT_GAS, gasBeside, gasThought, gasTwice } from './bot-gas';
import { FPS_WEAPONS } from './fps-rules';
import type { LivePropSite } from './live-props';

const gas = (x: number, z: number, y = 0): LivePropSite => ({ kind: 'gas', x, y, z, yaw: 0 });

describe('thinking of the cylinder', () => {
  it('comes easier to better soldiers, and never to a dud', () => {
    const chances = [gasThought({ grade: 1 }), gasThought({ grade: 2 }), gasThought({ grade: 3 }), gasThought({ grade: 3, talent: 1 }), gasThought({ grade: 3, talent: 4 })];
    for (let i = 1; i < chances.length; i++) expect(chances[i]).toBeGreaterThan(chances[i - 1]);
    expect(gasThought({ grade: 3, talent: 0 })).toBe(0);
    expect([undefined, 0, 2, 3, 5].map(talent => gasTwice({ talent }))).toEqual([false, false, false, true, true]);
  });
  it('wants one beside them, on their floor, whole, and not beside itself', () => {
    const from = { x: 0, y: 1.75, z: 25 }, seen = { x: 0, y: 1.75, z: 0 }, at = (sites: LivePropSite[], spent: number[] = [], me = from) =>
      gasBeside(sites, new Map(spent.map(i => [i, { i, phase: 'gone' as const, at: 0 }])), 1, me, seen).map(g => g.i);
    expect(at([gas(2, 0), gas(1, 0), gas(BOT_GAS.near + 1, 0), gas(0, 1, 4), { ...gas(0, 1), kind: 'rice' }])).toEqual([1, 0]);
    expect(at([gas(2, 0), gas(1, 0)], [1])).toEqual([0]);
    expect(at([gas(1, 0)], [], { x: 0, y: 1.75, z: BOT_GAS.apart - 2 })).toEqual([]);
  });
});

/** A player who keeps stepping out in front of a lone rifleman and back behind a wall, and what became of the props there. */
function peek(liveProps: LivePropSite[], passive = false) {
  const wall = { minX: -8, maxX: -.6, minY: 0, maxY: 4, minZ: 1.5, maxZ: 2 };
  const environment: ArenaEnvironment = {
    bounds: { minX: -100, maxX: 100, minZ: -100, maxZ: 100 }, spawns: [{ x: 0, z: 25 }], playerSpawn: { x: -3, z: 0 }, endless: true, liveProps, ...(passive && { passive }),
    move: (p, dx, dz) => p.z > 20 ? p : { x: p.x + dx, z: p.z + dz },
  };
  const arena = createArena([], 1, 'assault', environment, undefined, undefined, (o, ray, range) => {
    let near = 0, far = range;
    for (const [from, along, low, high] of [[o.x, ray.x, wall.minX, wall.maxX], [o.y, ray.y, wall.minY, wall.maxY], [o.z, ray.z, wall.minZ, wall.maxZ]]) {
      if (Math.abs(along) < 1e-9) { if (from < low || from > high) return range; continue; }
      const a = (low - from) / along, b = (high - from) / along; near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b));
    }
    return near <= far ? near : range;
  });
  arena.addPlayer('you', 'You', 0, 0, FPS_WEAPONS, undefined, true); arena.setPlayerHealthMultiplier('you', 10);
  const you = () => arena.snapshot().actors.find(a => a.id === 'you')!;
  let hidden = false, first = true;
  const go = (x: number, seconds: number) => { for (let t = 0; t < seconds; t += .05) { const a = you(); arena.setInput('you', { ...a, x: a.x + Math.max(-.2, Math.min(.2, x - a.x)), playing: true }); arena.step(.05); if (first && arena.snapshot().props?.length) { first = false; hidden = you().x < -1.2; } } };
  go(-3, 4);
  for (let round = 0; round < 25 && !arena.snapshot().props?.length; round++) {
    const deaths = you().deaths; go(1.5, 2); go(-3, 3);
    if (you().deaths !== deaths) go(-3, 6);
  }
  const hit = arena.snapshot().props?.[0], health = you().health + you().armor;
  go(-3, 3.5);
  return { hit, hidden, gone: arena.snapshot().props?.[0]?.phase, bot: arena.snapshot().actors.find(a => a.bot)!, hurt: you().health + you().armor < health || you().deaths > 0 };
}

describe('in a match', () => {
  it('shoots the cylinder beside a player who has gone behind a wall', () => {
    const { hit, hidden, gone, bot, hurt } = peek([gas(-.2, 0)]);
    // Out of its sight when the round struck, so it was not a stray meant for them.
    expect(hit?.i).toBe(0); expect(hidden).toBe(true); expect(gone).toBe('gone'); expect(bot.alive).toBe(true); expect(hurt).toBe(true);
  });
  it('leaves alone one that is nowhere near them, and any at all when told not to fight', () => {
    expect(peek([gas(9, 0)]).hit).toBeUndefined();
    expect(peek([gas(-.2, 0)], true).hit).toBeUndefined();
  });
});
