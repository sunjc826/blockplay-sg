import { expect, it } from 'vitest';
import { MARINA_SHOPPES, buildMarinaShoppes, shoppesLengths, shoppesObstacles, shoppesPlanters } from './marina-shoppes';
import { buildMarinaScene } from './marina-scene';
import { moveInMarina } from './marina-collision';

const s = MARINA_SHOPPES;
it('opens each square on a ground door of the hotel', () => {
  // marina-atrium's ground doors, 4.8 m wide.
  for (const [door, square] of [[-13, s.crossings[0]], [17, s.crossings[1]]] as const) { expect(door - 2.4).toBeGreaterThanOrEqual(square.minZ); expect(door + 2.4).toBeLessThanOrEqual(square.maxZ); }
});
it('lets nobody see down the whole street', () => {
  const tall = shoppesObstacles().filter(o => (o.maxY ?? 99) > 1.8);
  for (let x = s.west; x <= s.east; x += .1) {
    const blocked = tall.some(o => x >= o.minX - .001 && x <= o.maxX + .001 && o.maxZ > s.minZ && o.minZ < s.maxZ);
    expect(blocked, `a clear line at x ${x.toFixed(1)}`).toBe(true);
  }
});
it('keeps a lane past every planter and no slot behind one', () => {
  const lengths = shoppesLengths();
  for (const p of shoppesPlanters()) {
    const l = lengths.find(l => p.minZ >= l.minZ && p.maxZ <= l.maxZ)!;
    expect(p.minX === l.street.minX || p.maxX === l.street.maxX).toBe(true);
    expect(s.streetWidth - (p.maxX - p.minX)).toBeGreaterThanOrEqual(4);
  }
});
it('can be walked end to end, and across from the promenade to both hotel doors', () => {
  const world = buildMarinaScene();
  try {
    const walk = (points: [number, number][]) => points.slice(1).reduce((at, [x, z]) => {
      const next = moveInMarina(at, x - at.x, z - at.z, .4, world.obstacles); expect(next.x, `to ${x}, ${z}`).toBeCloseTo(x); expect(next.z, `to ${x}, ${z}`).toBeCloseTo(z); return next;
    }, { x: points[0][0], z: points[0][1] });
    // South to north up the street, between the planters and past the east side of each kiosk.
    walk([[66.2, 52], [66.2, 19.5], [68.6, 19.5], [68.6, -15.5], [65, -15.5], [65, -44]]);
    for (const [door, square] of [[-13, s.crossings[0]], [17, s.crossings[1]]] as const) walk([[54, door], [54, square.minZ + 1.2], [72, square.minZ + 1.2], [72, door], [81.5, door]]);
  } finally { world.dispose(); }
});
it('draws the whole Shoppes in a handful of meshes', () => {
  const { group } = buildMarinaShoppes();
  expect(group.children.length).toBeLessThanOrEqual(8);
  group.traverse(node => { const mesh = node as import('three').Mesh; mesh.geometry?.dispose(); });
});
