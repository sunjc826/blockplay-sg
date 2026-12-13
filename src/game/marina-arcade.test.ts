import { expect, it } from 'vitest';
import * as THREE from 'three';
import { MARINA_ARCADE, arcadeColumns, arcadeObstacles, arcadePlace, buildMarinaArcade } from './marina-arcade';
import { MARINA_ESPLANADE } from './marina-routes';
import { buildMarinaScene } from './marina-scene';
import { moveInMarina } from './marina-collision';
import { SHOP_LAYOUTS } from './world-night-lights';

const a = MARINA_ARCADE;
it('lines its passage up with the Esplanade’s east stair and stands clear of it', () => {
  // The stair comes off the concourse between z −111 and −105 and ends at x 28.4.
  expect(a.passage).toEqual({ minZ: -111, maxZ: -105 });
  expect(a.minX - a.southStair.width - 28.4).toBeGreaterThanOrEqual(3);
  expect(MARINA_ESPLANADE.maxX).toBeLessThan(a.minX);
});
it('can be walked through, along both covered walks and round it', () => {
  const world = buildMarinaScene();
  try {
    const walk = (points: [number, number][]) => points.slice(1).reduce((at, [x, z]) => {
      const next = moveInMarina(at, x - at.x, z - at.z, .4, world.obstacles); expect(next.x, `to ${x}, ${z}`).toBeCloseTo(x); expect(next.z, `to ${x}, ${z}`).toBeCloseTo(z); return next;
    }, { x: points[0][0], z: points[0][1] });
    // From the foot of the Esplanade stair through the passage to the road.
    walk([[29.5, -108], [36, -106.6], [52, -106.6], [56, -106.6]]);
    // The west walk under the gallery and the east walk under the upper floor, end to end.
    walk([[35.9, -77], [35.9, -123]]); walk([[51.3, -77], [51.3, -104], [51.3, -106.6]]);
    // Round the outside of the south stair.
    walk([[30, -74.6], [30, -95], [33, -97]]);
  } finally { world.dispose(); }
});
it('reaches the gallery by two stairs that start well apart', () => {
  const place = arcadePlace(), feet = place.connections.map(c => c.to);
  expect(feet).toHaveLength(2); for (const foot of feet) expect(foot.y).toBe(0);
  expect(Math.hypot(feet[0].x - feet[1].x, feet[0].z - feet[1].z)).toBeGreaterThan(25);
  for (const c of place.connections) expect((c.from.y - c.to.y) / Math.hypot(c.to.x - c.from.x, c.to.z - c.from.z)).toBeLessThanOrEqual(3 / 8 + 1e-9);
});
it('keeps every column and tree solid and the walks wide enough to pass them', () => {
  const solid = arcadeObstacles();
  for (const c of arcadeColumns()) expect(solid.some(o => c.x > o.minX && c.x < o.maxX && c.z > o.minZ && c.z < o.maxZ && o.minY === undefined)).toBe(true);
  expect(a.walk - a.column - .1).toBeGreaterThanOrEqual(2);
});
it('glazes both floors with shop windows the engine knows how to draw, in a handful of meshes', () => {
  const { group } = buildMarinaArcade(), floors: THREE.Mesh[] = [];
  group.traverse(node => { if (node.name.includes('shop windows')) floors.push(node as THREE.Mesh); });
  expect(floors).toHaveLength(2);
  for (const mesh of floors) {
    for (const shop of (mesh.material as THREE.Material).userData.nightShopWindow as string[]) expect(Object.keys(SHOP_LAYOUTS)).toContain(shop);
    mesh.geometry.computeBoundingBox(); const size = mesh.geometry.boundingBox!; expect(size.max.y - size.min.y).toBeCloseTo(3, 5);
  }
  expect(group.children.length).toBeLessThanOrEqual(11);
  group.traverse(node => (node as THREE.Mesh).geometry?.dispose());
});
