import { describe, expect, it } from 'vitest';
import { createArena } from './arena-rules';
import { buildDistrictWorld } from './district-world';
import { getFpsDistrict } from './fps-districts';
import { WORLD_GATEWAYS, WORLD_ZONES } from './world-zones';

/** The range is a match with nobody else in it, and the host decides where its player stands: it must be where the district meant. */
describe.each(WORLD_ZONES.map(zone => zone.id))('training in %s', id => {
  it('starts at the firing point, and just over the border from next door', () => {
    const world = buildDistrictWorld(id);
    try {
      const { bounds, spawns, move } = world.environment!;
      const starts = [getFpsDistrict(id).spawn, ...WORLD_GATEWAYS.filter(g => g.to === id && g.border).map(g => g.arrival)];
      for (const start of starts) {
        const arena = createArena(world.obstacles, 0, 'mixed', { bounds, spawns, move, passive: true, playerSpawn: start });
        arena.addPlayer('me', 'Me', 0, 0, undefined, undefined, true);
        const { x, z } = arena.snapshot().actors[0]; expect.soft({ x, z }, JSON.stringify(start)).toEqual({ x: start.x, z: start.z });
      }
    } finally { world.dispose(); }
  }, 120000);
});
