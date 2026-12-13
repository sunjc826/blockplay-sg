import { expect, it } from 'vitest';
import * as THREE from 'three';
import { MARINA_SHOPPES, buildMarinaShoppes, shoppesLengths, shoppesObstacles, shoppesPlanters, shoppesTables } from './marina-shoppes';
import { SHOP_LAYOUTS } from './world-night-lights';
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
    for (const [door, square] of [[-13, s.crossings[0]], [17, s.crossings[1]]] as const) walk([[54, door], [62.8, door], [62.8, square.minZ + 1.2], [70.6, square.minZ + 1.2], [70.6, door], [81.5, door]]);
  } finally { world.dispose(); }
});
it('glazes three floors with shop windows the engine knows how to draw', () => {
  const { group } = buildMarinaShoppes(), floors: THREE.Mesh[] = [];
  group.traverse(node => { if (node.name.startsWith('Shop windows')) floors.push(node as THREE.Mesh); });
  expect(floors).toHaveLength(3);
  const box = new THREE.Box3();
  for (const mesh of floors) {
    const shops = (mesh.material as THREE.Material).userData.nightShopWindow as string[];
    expect(shops.length).toBeGreaterThan(5); for (const shop of shops) expect(Object.keys(SHOP_LAYOUTS)).toContain(shop);
    // A shop window is measured from the foot of its mesh and needs the mesh to be a storey tall.
    mesh.geometry.computeBoundingBox(); const size = mesh.geometry.boundingBox!; expect(size.max.y - size.min.y).toBeCloseTo(3, 5);
    expect(mesh.geometry.getAttribute('normal')).toBeDefined(); box.expandByObject(mesh);
  }
  // The glass stays inside what stops a walker, so nobody stands in a shop window.
  expect(box.min.x).toBeGreaterThanOrEqual(s.west); expect(box.max.x).toBeLessThanOrEqual(s.east);
  expect(box.min.z).toBeGreaterThanOrEqual(s.minZ); expect(box.max.z).toBeLessThanOrEqual(s.maxZ);
});
it('puts the tables in the squares, clear of what stands there and of the way to the hotel doors', () => {
  const tables = shoppesTables(), solid = shoppesObstacles().filter(o => !tables.some(t => o.minX === t.x - .5 && o.minZ === t.z - .5));
  expect(shoppesObstacles().length - solid.length).toBe(tables.length);
  for (const t of tables) {
    const square = s.crossings.find(c => t.z > c.minZ && t.z < c.maxZ)!; expect(square).toBeDefined();
    expect(Math.abs(t.z - (square.minZ + square.maxZ) / 2)).toBeGreaterThanOrEqual(2.4);
    expect(solid.some(o => t.x + .9 > o.minX && t.x - .9 < o.maxX && t.z + .9 > o.minZ && t.z - .9 < o.maxZ)).toBe(false);
  }
});
it('draws the whole Shoppes in a handful of meshes', () => {
  const { group } = buildMarinaShoppes();
  expect(group.children.length).toBeLessThanOrEqual(16);
  group.traverse(node => { const mesh = node as import('three').Mesh; mesh.geometry?.dispose(); });
});
