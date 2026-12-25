import { describe, expect, it } from 'vitest';
import { WORLD_GATEWAYS, borderRise, resolveWorldBorderCrossing } from './world-zones';
import { getRegion } from './regions';
import { createVerticalMovement } from './vertical-movement';
import { getWalkSurfaces, getTraversalObstacles } from './vertical-routes';

describe('physical boardwalk crossing', () => {
  const view = { yaw: 2.8, pitch: -.24 };
  it('preserves lateral position, view and overshoot, with immediate deliberate return', () => {
    const outward = resolveWorldBorderCrossing('harbourfront', { x: 111, z: 209.9 }, { x: 111.05, z: 210.1 }, view)!;
    expect(outward.to).toBe('sentosa');
    expect(outward.spawn.x).toBeCloseTo(110.05);
    expect(outward.spawn.z).toBeCloseTo(-204.75);
    expect(outward.spawn).toMatchObject(view);
    expect(resolveWorldBorderCrossing('sentosa', outward.spawn, { ...outward.spawn, z: -204.5 }, view)).toBeNull();
    const back = resolveWorldBorderCrossing('sentosa', outward.spawn, { x: 110.05, z: -205.1 }, view)!;
    expect(back.to).toBe('harbourfront');
    expect(back.spawn.x).toBeCloseTo(111.05);
    expect(back.spawn.z).toBeCloseTo(209.75);
    expect(back.spawn).toMatchObject(view);
    expect(resolveWorldBorderCrossing('harbourfront', back.spawn, { ...back.spawn, z: 209.5 }, view)).toBeNull();
  });
  it('ignores proximity, inward/parallel motion, wrong districts, water and non-finite input', () => {
    expect(resolveWorldBorderCrossing('harbourfront', { x: 109, z: 209 }, { x: 109, z: 209.8 }, view)).toBeNull();
    expect(resolveWorldBorderCrossing('harbourfront', { x: 109, z: 210.1 }, { x: 109, z: 209.9 }, view)).toBeNull();
    expect(resolveWorldBorderCrossing('harbourfront', { x: 108, z: 210.1 }, { x: 109, z: 210.1 }, view)).toBeNull();
    expect(resolveWorldBorderCrossing('marina-bay', { x: 109, z: 209.9 }, { x: 109, z: 210.1 }, view)).toBeNull();
    expect(resolveWorldBorderCrossing('harbourfront', { x: 115, z: 209.9 }, { x: 115, z: 210.1 }, view)).toBeNull();
    for (const bad of [NaN, Infinity, -Infinity]) {
      expect(resolveWorldBorderCrossing('harbourfront', { x: bad, z: 209.9 }, { x: 109, z: 210.1 }, view)).toBeNull();
      expect(resolveWorldBorderCrossing('harbourfront', { x: 109, z: 209.9 }, { x: 109, z: 210.1 }, { ...view, yaw: bad })).toBeNull();
    }
  });
  for (const gateway of WORLD_GATEWAYS.filter(g => g.border)) it(`${gateway.from}: real boundary and mapped arrivals are walkable across their width`, () => {
    const region = getRegion(gateway.from), world = region.build();
    const destination = getRegion(gateway.to), target = destination.build();
    try {
      const { axis, direction } = gateway.border!, across = axis === 'z' ? 'x' : 'z', edges = axis === 'z' ? [region.bounds.minZ, region.bounds.maxZ] : [region.bounds.minX, region.bounds.maxX];
      expect(Math.abs(gateway.position[axis] - edges[direction > 0 ? 1 : 0])).toBeLessThanOrEqual(5);
      const movement = createVerticalMovement({ bounds: region.bounds, obstacles: world.obstacles, surfaces: getWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) });
      const targetMovement = createVerticalMovement({ bounds: destination.bounds, obstacles: target.obstacles, surfaces: getWalkSurfaces(target.scene), traversalObstacles: getTraversalObstacles(target.scene) });
      // Five centimetres in from the edge: some roads' kerbs run exactly along it, and there rounding alone decides which side of the kerb is read.
      const wide = Math.min(gateway.border!.halfWidth, 7.4) - .05;
      for (const offset of [-wide, 0, wide]) {
        const at = { x: 0, z: 0, [axis]: gateway.position[axis] - direction * 2, [across]: gateway.position[across] + offset };
        const under = (bounds: typeof region.bounds, q: { x: number; z: number }) => bounds.groundHeight?.(q.x, q.z) ?? 0;
        let p = { ...at, y: under(region.bounds, at), velocityY: 0 }, before = p;
        for (let i = 0; i < 22; i++) { before = p; p = movement.move(p, axis === 'x' ? direction * .1 : 0, axis === 'z' ? direction * .1 : 0, .025, .38, 1.8); if ((p[axis] - gateway.position[axis]) * direction >= 0) break; }
        const crossing = resolveWorldBorderCrossing(gateway.from, before, p, view)!;
        expect(crossing, `${gateway.id} at ${offset}`).not.toBeNull();
        expect(targetMovement.canOccupy(crossing.spawn.x, under(destination.bounds, crossing.spawn), crossing.spawn.z, .38, 1.8)).toBe(true);
        // The ground is as high on one side as on the other, counted from each side's own level, so nobody drops or trips at the border.
        expect(under(destination.bounds, crossing.spawn) - under(region.bounds, p)).toBeCloseTo(borderRise(gateway.id), 1);
      }
    } finally { world.dispose(); target.dispose(); }
  });
});
