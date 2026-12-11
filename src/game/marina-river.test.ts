import { expect, it } from 'vitest';
import { canOccupy, MARINA_BOUNDS } from './marina-collision';
import { MARINA_COMBAT_ANCHORS } from './marina-combat';
import { MARINA_RIVER, MARINA_WEST_BLOCKS, MARINA_WEST_LANES, MARINA_WEST_STREETS, blockCorners, marinaRiverObstacles } from './marina-river';
import { MARINA_HELIX } from './marina-routes';
import { buildMarinaScene, MARINA_BAY } from './marina-scene';
import { MARINA_QUAY_RAILS } from './marina-water';

const inside = (corners: { x: number; z: number }[], x: number, z: number) => corners.every((a, i) => { const b = corners[(i + 1) % corners.length]; return (b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x) >= 0; }) || corners.every((a, i) => { const b = corners[(i + 1) % corners.length]; return (b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x) <= 0; });

it('brings the river out through the west quay wall, north of the Helix Bridge landing', () => {
  const { mouth, mouthX } = MARINA_RIVER;
  expect(mouthX).toBeCloseTo(MARINA_BAY.minX - .3);
  expect(mouth.north).toBeGreaterThan(MARINA_BAY.minZ); expect(mouth.north).toBeLessThan(mouth.south);
  expect(mouth.south).toBeLessThan(MARINA_HELIX.west - MARINA_HELIX.width / 2 - 1);
  // The quay rail is open exactly there and nowhere else on that side.
  const west = MARINA_QUAY_RAILS.filter(r => !r.footprint && r.maxX < 0 && r.maxX - r.minX < 1).sort((a, b) => a.minZ - b.minZ);
  expect(west).toHaveLength(2); expect(west[0].maxZ).toBeCloseTo(mouth.north - .2); expect(west[1].minZ).toBeCloseTo(mouth.south + .2);
});

it('makes the channel water in convex pieces and leaves it open under both bridges', () => {
  const pieces = marinaRiverObstacles(), convex = (p: readonly { x: number; z: number }[]) => { const turns = p.map((a, i) => { const b = p[(i + 1) % p.length], c = p[(i + 2) % p.length]; return (b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x); }); return turns.every(t => t >= -1e-6) || turns.every(t => t <= 1e-6); };
  expect(pieces.length).toBeGreaterThan(20);
  for (const piece of pieces) { expect(piece.water).toBe(true); expect(convex(piece.footprint!)).toBe(true); expect(piece.minX).toBeGreaterThanOrEqual(MARINA_RIVER.westX); expect(piece.maxX).toBeLessThanOrEqual(MARINA_RIVER.mouthX); }
  expect(MARINA_RIVER.bridges.map(b => b.id)).toEqual(['boulevard-bridge', 'mouth-bridge']);
  for (const bridge of MARINA_RIVER.bridges) for (let i = bridge.from + 1; i < bridge.to; i++) {
    const [x, z] = MARINA_RIVER.centre[i];
    expect(pieces.some(p => inside([...p.footprint!], x, z)), `${bridge.id} at station ${i}`).toBe(false);
  }
});

it('keeps both streets, the lanes and the west anchors clear of what was built round them', () => {
  const world = buildMarinaScene();
  try {
    // A car fits the whole length of each street, bridges included; a person fits each lane.
    for (const street of MARINA_WEST_STREETS) for (const [x, z] of street.path) expect(canOccupy(x, z, 1.35, world.obstacles), `${street.name} at ${x.toFixed(0)},${z.toFixed(0)}`).toBe(true);
    for (const lane of MARINA_WEST_LANES) for (const [x, z] of lane.path) expect(canOccupy(x, z, .4, world.obstacles), `${lane.name} at ${x.toFixed(0)},${z.toFixed(0)}`).toBe(true);
    for (const anchor of MARINA_COMBAT_ANCHORS.filter(p => p.x < -56)) expect(canOccupy(anchor.x, anchor.z, .6, world.obstacles), `anchor ${anchor.x.toFixed(0)},${anchor.z.toFixed(0)}`).toBe(true);
  } finally { world.dispose(); }
});

it('stands every block inside the district, clear of the river, and only a tower on its own podium overlaps', () => {
  const water = marinaRiverObstacles();
  for (const block of MARINA_WEST_BLOCKS) {
    const corners = blockCorners(block);
    for (const p of corners) {
      expect(p.x, block.id).toBeGreaterThan(MARINA_BOUNDS.minX); expect(p.z, block.id).toBeGreaterThan(MARINA_BOUNDS.minZ);
      expect(water.some(piece => inside([...piece.footprint!], p.x, p.z)), block.id).toBe(false);
    }
    for (const other of MARINA_WEST_BLOCKS) {
      if (other === block || block.kind === 'tower' || other.kind === 'tower') continue;
      expect(corners.some(p => inside(blockCorners(other), p.x, p.z)), `${block.id} in ${other.id}`).toBe(false);
    }
  }
  for (const tower of MARINA_WEST_BLOCKS.filter(b => b.kind === 'tower')) {
    const podium = MARINA_WEST_BLOCKS.find(b => b.kind === 'podium' && b.height === tower.base && blockCorners(tower).every(p => inside(blockCorners(b), p.x, p.z)));
    expect(podium, tower.id).toBeTruthy();
  }
});
