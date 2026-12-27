import { describe, expect, it } from 'vitest';
import { buildHardpointWorld } from './hardpoint-world';
import { HARDPOINT_ARENAS, hardpointArena } from './hardpoint';
import { LIVE_PROPS, MAX_LIVE_PROPS } from './live-props';
import { DRINKS_MACHINES, DURIAN_STALLS, LIVE_PROP_SITES, SHUTTERS } from './live-prop-sites';
import { createVerticalMovement } from './vertical-movement';
import { createVerticalNavigator } from './vertical-navigation';
import { getPhysicalWalkSurfaces, getTraversalObstacles } from './vertical-routes';

/** Placed by hand: hydrants come with a district's streets (street-fixtures.test.ts) and cars with its scene. */
const byHand = (region: keyof typeof LIVE_PROP_SITES) => [...LIVE_PROP_SITES[region] ?? [], ...[...DRINKS_MACHINES[region] ?? [], ...DURIAN_STALLS[region] ?? [], ...SHUTTERS[region] ?? []].map(([x, , z]) => ({ x, z }))];
const placed = HARDPOINT_ARENAS.map(c => c.area.id).filter(id => { const { area } = hardpointArena(id)!, b = area.bounds; return byHand(area.region).some(s => s.x > b.minX && s.x < b.maxX && s.z > b.minZ && s.z < b.maxZ); });
describe('where the live props stand', () => {
  it('keeps apart, and never more in a district than a snapshot carries', () => {
    for (const region of Object.keys({ ...LIVE_PROP_SITES, ...DRINKS_MACHINES, ...DURIAN_STALLS, ...SHUTTERS }) as (keyof typeof LIVE_PROP_SITES)[]) {
      const sites = byHand(region);
      expect(sites.length).toBeLessThanOrEqual(MAX_LIVE_PROPS);
      sites.forEach((a, i) => sites.slice(i + 1).forEach(b => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(.37)));
    }
  });
  it.each(placed)('%s: on the ground, reachable, clear of spawns', id => {
    const w = buildHardpointWorld(id), { area } = hardpointArena(id)!, sites = w.environment.liveProps ?? []; expect(sites.length).toBeGreaterThan(0);
    const terrain = { bounds: w.bounds, obstacles: w.obstacles, surfaces: getPhysicalWalkSurfaces(w.scene), traversalObstacles: getTraversalObstacles(w.scene) }, move = createVerticalMovement(terrain), nav = createVerticalNavigator(terrain, w.environment.navigationAnchors);
    const from = area.spawns.alpha[0], start = { x: from.x, z: from.z, y: move.supportHeight(from.x, from.z, (w.bounds.groundHeight?.(from.x, from.z) ?? 0) + .6, .1, .3) ?? 0 }, wrong: string[] = [];
    expect(sites.length).toBeLessThanOrEqual(MAX_LIVE_PROPS);
    for (const s of sites) {
      if (s.kind === 'hydrant') continue;
      // A shutter fills its doorway: room to walk through it, a wall right beside it on either hand.
      if (s.kind === 'shutter') {
        const at = (across: number, ahead: number) => move.canOccupy(s.x + Math.cos(s.yaw) * across + Math.sin(s.yaw) * ahead, s.y, s.z - Math.sin(s.yaw) * across + Math.cos(s.yaw) * ahead, .3, 1.8), side = s.wide! / 2, name = `shutter at ${s.x}, ${s.z}`;
        if (![-1, 0, 1].every(z => at(0, z))) wrong.push(`${name}: the doorway is not open`); if (at(side + .2, 0) || at(-side - .2, 0)) wrong.push(`${name}: a gap beside it`);
        if (!nav.route(start, { x: s.x + Math.sin(s.yaw), y: s.y, z: s.z + Math.cos(s.yaw) }).length) wrong.push(`${name}: no way there`);
        continue;
      }
      // A car is something to walk round, so its district must have left its footprint out of the way.
      if (s.kind === 'car') { if (move.canOccupy(s.x, s.y, s.z, .3, 1.8)) wrong.push(`car at ${s.x}, ${s.z}: can be walked through`); continue; }
      const name = `${s.kind} at ${s.x}, ${s.z}`, out = (s.kind === 'vending' ? .37 : s.kind === 'durian' ? .64 : LIVE_PROPS[s.kind].radius) + .55, x = s.x + Math.sin(s.yaw) * out, z = s.z + Math.cos(s.yaw) * out, y = move.supportHeight(x, z, s.y + .6, .1, .3);
      if (y === null || Math.abs(y - s.y) > .12) wrong.push(`${name}: ground ${y}, stands at ${s.y}`);
      if (!move.canOccupy(x, y ?? s.y, z, .3, 1.8)) wrong.push(`${name}: no room in front`);
      if ([...area.spawns.alpha, ...area.spawns.bravo].some(p => Math.hypot(p.x - s.x, p.z - s.z) < 7)) wrong.push(`${name}: beside a spawn`);
      if (!nav.route(start, { x, z, y: y ?? s.y }).length) wrong.push(`${name}: no way there`);
    }
    w.dispose(); expect(wrong, `${id}: ${wrong.join('; ')}`).toEqual([]);
  }, 300000);
});
