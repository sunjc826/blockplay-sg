import { expect, it } from 'vitest';
import { canOccupy } from './marina-collision';
import { MARINA_BASIN, MARINA_RANGE_TARGETS, inMarinaBasin, marinaBasinPieces, marinaRimX, marinaRimZ } from './marina-basin';
import { MARINA_HELIX, MARINA_ROUTE_PLACES } from './marina-routes';
import { buildMarinaScene } from './marina-scene';
import { MARINA_CAMP_DECKS, MARINA_CORNER_RAILS, MARINA_QUAY_RAILS, MARINA_RIM_RAILS, MARINA_SWIM_EXITS, canPaddle, marinaWaterObstacles } from './marina-water';
import { insideFootprint } from './region-collision';

const turns = (p: readonly { x: number; z: number }[]) => p.map((a, i) => { const b = p[(i + 1) % p.length], c = p[(i + 2) % p.length]; return (b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x); });
const convex = (p: readonly { x: number; z: number }[]) => turns(p).every(t => t >= -1e-6) || turns(p).every(t => t <= 1e-6);

it('rounds the bay south of the Helix Bridge stairs and keeps the straight quay north of them', () => {
  const { rim, chord, north, bounds } = MARINA_BASIN;
  expect(rim[0]).toEqual([north.minX, chord]); expect(rim[rim.length - 1]).toEqual([north.maxX, chord]);
  expect(chord).toBeGreaterThan(Math.max(MARINA_HELIX.west, MARINA_HELIX.east) + MARINA_HELIX.width / 2 + MARINA_HELIX.stairRun + 3);
  expect(convex(rim.map(([x, z]) => ({ x, z })))).toBe(true);
  // It bows out past the old square edge on all three sides, furthest on the city side.
  expect(bounds.minX).toBeLessThan(north.minX - 8); expect(bounds.maxX).toBeGreaterThan(north.maxX + 3); expect(bounds.maxZ).toBeGreaterThan(36);
  expect(marinaRimX(5, -1)).toBeLessThan(-56); expect(marinaRimZ(0)).toBeGreaterThan(36.5);
  // The old square corners are quay now.
  for (const x of [-47.5, 47.5]) expect(inMarinaBasin(x, 29.5)).toBe(false);
});

it('makes the water in convex patches that match the outline and leave the decks dry', () => {
  const pieces = marinaWaterObstacles();
  for (const piece of pieces) if (piece.footprint) {
    expect(convex(piece.footprint)).toBe(true);
    // A repeated corner makes an edge with no length, which the footprint test reads as no overlap at all.
    piece.footprint.forEach((p, i) => { const q = piece.footprint![(i + 1) % piece.footprint!.length]; expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(1e-4); });
  }
  const wet = (x: number, z: number) => pieces.some(o => x >= o.minX && x <= o.maxX && z >= o.minZ && z <= o.maxZ && (!o.footprint || insideFootprint(o.footprint, x, z)));
  for (let x = -60.237; x <= 55; x += 1.5) for (let z = -56.113; z <= 40; z += 1.5) {
    if (MARINA_CAMP_DECKS.some(d => x >= d.minX - .05 && x <= d.maxX + .05 && z >= d.minZ - .05 && z <= d.maxZ + .05)) continue;
    expect(wet(x, z), `${x.toFixed(1)},${z.toFixed(1)}`).toBe(inMarinaBasin(x, z));
  }
  expect(marinaBasinPieces({ minX: -70, maxX: -60, minZ: 0, maxZ: 10 })).toEqual([]);
});

it('lets boats use the whole bowl and stops them at its rim', () => {
  expect(canPaddle(-49, 8, 0)).toBe(true); expect(canPaddle(0, 31, Math.PI / 2)).toBe(true);
  expect(canPaddle(marinaRimX(8, -1) + .8, 8, 0)).toBe(false); expect(canPaddle(0, marinaRimZ(0) - .8, Math.PI / 2)).toBe(false);
  expect(canPaddle(-46, 28, 0)).toBe(false);
});

it('rails the rim with one opening, the width of the south jetty', () => {
  const jetty = MARINA_CAMP_DECKS.find(d => d.id === 'south-jetty')!;
  expect(jetty.maxZ).toBeGreaterThan(marinaRimZ(-20.5));
  const ends = MARINA_RIM_RAILS.flatMap(([, b], i) => { const next = MARINA_RIM_RAILS[i + 1]; return next && Math.hypot(next[0][0] - b[0], next[0][1] - b[1]) > .01 ? [[b, next[0]]] : []; });
  expect(ends).toHaveLength(1);
  expect(ends[0][0][0]).toBeCloseTo(jetty.minX - .15); expect(ends[0][1][0]).toBeCloseTo(jetty.maxX + .15);
  expect(MARINA_QUAY_RAILS.filter(r => r.footprint)).toHaveLength(MARINA_RIM_RAILS.length + MARINA_CORNER_RAILS.length);
});

it('keeps the range, the swim ladders and the foot of the terrace stair on dry ground', () => {
  const world = buildMarinaScene();
  try {
    for (const p of MARINA_RANGE_TARGETS) {
      expect(inMarinaBasin(p.x, p.z), JSON.stringify(p)).toBe(false); expect(p.z - marinaRimZ(p.x)).toBeGreaterThan(1);
      expect(canOccupy(p.x, p.z, .38, world.obstacles), JSON.stringify(p)).toBe(true);
    }
    const terrace = MARINA_CAMP_DECKS.find(d => d.id === 'north-landing')!, stair = MARINA_ROUTE_PLACES.find(p => p.id === 'helix-bridge')!.connections.find(c => c.id === 'terrace-stair')!;
    expect(stair.from.y).toBe(MARINA_HELIX.deck); expect(stair.to.y).toBe(0);
    expect(stair.to.z).toBeGreaterThan(terrace.minZ); expect(stair.to.z).toBeLessThan(terrace.maxZ - 1.5);
    // Below head height the stair is over the terrace, not over water, so nobody on it is slowed to a swim.
    const low = stair.from.z + (stair.to.z - stair.from.z) * (1 - 2 / MARINA_HELIX.deck);
    expect(low).toBeGreaterThan(terrace.minZ);
    for (const exit of MARINA_SWIM_EXITS) expect(MARINA_CAMP_DECKS.some(d => exit.x >= d.minX && exit.x <= d.maxX && exit.z >= d.minZ && exit.z <= d.maxZ), JSON.stringify(exit)).toBe(true);
  } finally { world.dispose(); }
});

it('rounds off the north-east corner, with the wall, the rail and the water all on the same curve', () => {
  const { corner, north } = MARINA_BASIN;
  expect(corner[0]).toEqual([36, north.minZ]); expect(corner[corner.length - 1]).toEqual([north.maxX, -42]);
  // The old corner is quay; the water just inside the curve is still water, and so is the rest of the north end.
  expect(inMarinaBasin(47, -53)).toBe(false); expect(inMarinaBasin(43.5, -49.5)).toBe(true); expect(inMarinaBasin(-47, -53)).toBe(true);
  expect(canPaddle(42, -48, Math.PI * 3 / 4)).toBe(false); expect(canPaddle(34, -44, Math.PI * 3 / 4)).toBe(true);
  // The corner's rail runs on from the east rail and into the north rail with no gap.
  expect(MARINA_CORNER_RAILS[0][0]).toEqual([48.36, -42]); expect(MARINA_CORNER_RAILS[MARINA_CORNER_RAILS.length - 1][1]).toEqual([36, -54.36]);
  MARINA_CORNER_RAILS.forEach(([, b], i) => { const next = MARINA_CORNER_RAILS[i + 1]; if (next) expect(next[0]).toEqual(b); });
  for (const [a, b] of MARINA_CORNER_RAILS) for (const p of [a, b]) expect(inMarinaBasin(p[0], p[1])).toBe(false);
});
