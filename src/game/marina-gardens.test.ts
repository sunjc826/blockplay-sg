import { expect, it } from 'vitest';
import { MARINA_GARDENS, buildMarinaGardens, gardenBeds, gardenInLake, gardenLakeShore, gardenLakeWaters, gardenObstacles, gardenPlants, gardenTrees, gardenWalkLine } from './marina-gardens';
import { PLANT_SPECS } from './plant-species';
import { PALM_SPECS } from './palm-species';
import { MARINA_BOUNDS, moveInMarina } from './marina-collision';
import { MARINA_MAP_ROADS, buildMarinaScene } from './marina-scene';

const g = MARINA_GARDENS;
it('takes the road out of the gardens', () => {
  // No road runs down the east side between the Flyer and the south link.
  for (const road of MARINA_MAP_ROADS) for (let i = 1; i < road.points.length; i++) {
    const a = road.points[i - 1], b = road.points[i];
    expect(a.x > 200 && b.x > 200 && Math.min(a.z, b.z) < 90 && Math.max(a.z, b.z) > -125, `a road from ${a.x}, ${a.z} to ${b.x}, ${b.z}`).toBe(false);
  }
});
it('keeps everything inside the district, with room to walk round the lake', () => {
  for (const walk of g.walks) for (const [x, z] of gardenWalkLine(walk)) { expect(x + walk.width / 2).toBeLessThan(MARINA_BOUNDS.maxX); expect(z).toBeGreaterThan(MARINA_BOUNDS.minZ); }
  for (const [x] of gardenLakeShore()) expect(x).toBeLessThan(MARINA_BOUNDS.maxX - 5);
});
it('can be walked from the forecourt to the south gate, over from the Sands garden, between the domes and round the lake', () => {
  const world = buildMarinaScene();
  try {
    for (const walk of g.walks) {
      const line = gardenWalkLine(walk);
      line.slice(1).reduce((at, [x, z]) => { const next = moveInMarina(at, x - at.x, z - at.z, .4, world.obstacles); expect(Math.hypot(next.x - x, next.z - z), `${walk.id} to ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeLessThan(.05); return next; }, { x: line[0][0], z: line[0][1] });
    }
    // The boardwalk, end to end, and the water either side of it stops a walker.
    const b = g.boardwalk, over = moveInMarina({ x: b.minX, z: b.z }, b.maxX - b.minX, 0, .4, world.obstacles); expect(over.x).toBeCloseTo(b.maxX);
    const wet = moveInMarina({ x: 206, z: -14 }, 12, 0, .4, world.obstacles); expect(wet.x).toBeLessThan(212);
  } finally { world.dispose(); }
});
it('splits the lake into water either side of the boardwalk', () => {
  const [north, south] = gardenLakeWaters(), b = g.boardwalk;
  expect(Math.max(...north.map(p => p[1]))).toBeCloseTo(b.z - b.width / 2); expect(Math.min(...south.map(p => p[1]))).toBeCloseTo(b.z + b.width / 2);
  for (const piece of [north, south]) { let sign = 0; piece.forEach((a, i) => { const p = piece[(i + 1) % piece.length], q = piece[(i + 2) % piece.length], cross = (p[0] - a[0]) * (q[1] - p[1]) - (p[1] - a[1]) * (q[0] - p[0]); if (Math.abs(cross) > 1e-6) { sign ||= Math.sign(cross); expect(Math.sign(cross), 'a convex piece of water').toBe(sign); } }); }
});
it('plants the lawn thickly with named species, clear of the walks, the water and what stands there', () => {
  const trees = gardenTrees(), beds = gardenBeds(), plants = gardenPlants();
  expect(trees.length).toBeGreaterThanOrEqual(40); expect(beds.length).toBeGreaterThanOrEqual(40); expect(plants.length).toBeGreaterThan(trees.length + beds.length);
  // Every plant is a species the plant and palm kits model; none is a stand-in shape.
  for (const p of plants) expect(p.kit === 'plant' ? Object.keys(PLANT_SPECS) : Object.keys(PALM_SPECS)).toContain(p.species);
  expect(new Set(plants.map(p => p.species)).size).toBeGreaterThanOrEqual(7);
  for (const t of trees) { expect(gardenInLake(t.x, t.z)).toBe(false); expect(t.x).toBeLessThan(MARINA_BOUNDS.maxX - 1); expect(t.height).toBeGreaterThan(5.5); }
  for (const walk of g.walks) for (const [x, z] of gardenWalkLine(walk)) {
    for (const t of trees) expect(Math.hypot(t.x - x, t.z - z)).toBeGreaterThan(walk.width / 2 + 1);
    for (const bed of beds) expect(Math.hypot(bed.x - x, bed.z - z)).toBeGreaterThan(walk.width / 2 + bed.r - .2);
  }
  // Every trunk and stiff plant stops a walker; the herb clumps stop nobody.
  const solid = gardenObstacles();
  for (const p of plants) expect(solid.some(o => p.x > o.minX && p.x < o.maxX && p.z > o.minZ && p.z < o.maxZ && (o.maxY ?? 9) > 1.6 || false) || !p.solid || p.species === 'cycad').toBe(true);
  for (const p of plants.filter(p => p.species === 'heliconia' || p.species === 'torch-ginger')) expect(p.solid).toBe(0);
});
it('draws the gardens in a handful of meshes', () => {
  const { group } = buildMarinaGardens();
  expect(group.children.length).toBeLessThanOrEqual(12);
  expect(group.getObjectByName('marina-garden-lake-water')).toBeDefined();
  group.traverse(node => (node as import('three').Mesh).geometry?.dispose());
});
