import { describe, expect, it } from 'vitest';
import { buildHardpointWorld } from './hardpoint-world';
import { HARDPOINT_ARENAS, hardpointArena } from './hardpoint';
import { LIVE_PROPS, MAX_LIVE_PROPS } from './live-props';
import { LIVE_PROP_SITES } from './live-prop-sites';
import { createVerticalMovement } from './vertical-movement';
import { createVerticalNavigator } from './vertical-navigation';
import { getPhysicalWalkSurfaces, getTraversalObstacles } from './vertical-routes';

const placed = HARDPOINT_ARENAS.map(c => c.area.id).filter(id => { const { area } = hardpointArena(id)!; return (LIVE_PROP_SITES[area.region] ?? []).some(s => s.x > area.bounds.minX && s.x < area.bounds.maxX && s.z > area.bounds.minZ && s.z < area.bounds.maxZ); });
describe('where the live props stand', () => {
  it('keeps apart, and never more in a district than a snapshot carries', () => {
    for (const sites of Object.values(LIVE_PROP_SITES)) {
      expect(sites!.length).toBeLessThanOrEqual(MAX_LIVE_PROPS);
      sites!.forEach((a, i) => sites!.slice(i + 1).forEach(b => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(.37)));
    }
  });
  it.each(placed)('%s: on the ground, reachable, clear of spawns', id => {
    const w = buildHardpointWorld(id), { area } = hardpointArena(id)!, sites = w.environment.liveProps ?? []; expect(sites.length).toBeGreaterThan(0);
    const terrain = { bounds: w.bounds, obstacles: w.obstacles, surfaces: getPhysicalWalkSurfaces(w.scene), traversalObstacles: getTraversalObstacles(w.scene) }, move = createVerticalMovement(terrain), nav = createVerticalNavigator(terrain, w.environment.navigationAnchors);
    const from = area.spawns.alpha[0], start = { x: from.x, z: from.z, y: move.supportHeight(from.x, from.z, (w.bounds.groundHeight?.(from.x, from.z) ?? 0) + .6, .1, .3) ?? 0 }, wrong: string[] = [];
    for (const s of sites) {
      const name = `${s.kind} at ${s.x}, ${s.z}`, out = LIVE_PROPS[s.kind].radius + .55, x = s.x + Math.sin(s.yaw) * out, z = s.z + Math.cos(s.yaw) * out, y = move.supportHeight(x, z, s.y + .6, .1, .3);
      if (y === null || Math.abs(y - s.y) > .12) wrong.push(`${name}: ground ${y}, stands at ${s.y}`);
      if (!move.canOccupy(x, y ?? s.y, z, .3, 1.8)) wrong.push(`${name}: no room in front`);
      if ([...area.spawns.alpha, ...area.spawns.bravo].some(p => Math.hypot(p.x - s.x, p.z - s.z) < 7)) wrong.push(`${name}: beside a spawn`);
      if (!nav.route(start, { x, z, y: y ?? s.y }).length) wrong.push(`${name}: no way there`);
    }
    w.dispose(); expect(wrong, `${id}: ${wrong.join('; ')}`).toEqual([]);
  }, 300000);
});
