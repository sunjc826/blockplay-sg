import { afterAll, beforeAll, expect, it } from 'vitest';
import { buildDistrictWorld } from './district-world';
import { getWalkSurfaces, getTraversalObstacles } from './vertical-routes';
import { createVerticalMovement } from './vertical-movement';
import { insideFootprint } from './region-collision';
import { MARINA_MUSEUM, buildMarinaMuseum, fingerAngle, fingerHeight, museumObstacles, museumPoint } from './marina-museum';

const m = MARINA_MUSEUM;
let world: ReturnType<typeof buildDistrictWorld>, movement: ReturnType<typeof createVerticalMovement>;
beforeAll(() => {
  world = buildDistrictWorld('marina-bay');
  movement = createVerticalMovement({ bounds: world.bounds, obstacles: world.obstacles, surfaces: getWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) });
});
afterAll(() => world.dispose());

function walk(from: { x: number; z: number }, ...legs: { x: number; z: number }[]) {
  // From the ground where the walk starts: the west door's walk starts on Bayfront Road, a kerb below the pavement.
  let state = { ...from, y: world.bounds.groundHeight?.(from.x, from.z) ?? 0, velocityY: 0 };
  for (const to of legs) {
    const count = Math.max(1, Math.ceil(Math.hypot(to.x - state.x, to.z - state.z) / .1)), dx = (to.x - state.x) / count, dz = (to.z - state.z) / count;
    for (let i = 0; i < count; i++) state = movement.move(state, dx, dz, .025, .4, 1.8);
  }
  return state;
}
/** Points round the ring at one radius, as legs to walk. */
const round = (radius: number, from: number, to: number) => { const count = Math.ceil(Math.abs(to - from) / 4); return Array.from({ length: count }, (_, k) => museumPoint(radius, from + (to - from) * (k + 1) / count)); };
const stairRadius = (m.stairInner + m.gallery.outer) / 2 - .15, east = fingerAngle(9);

it('is entered on foot through each of its three doors', () => {
  for (const i of m.doors) {
    const hall = museumPoint(4.6, fingerAngle(i)), end = walk(museumPoint(m.pond + 3, fingerAngle(i)), hall);
    expect(end.x, `door ${i}`).toBeCloseTo(hall.x, 1); expect(end.z, `door ${i}`).toBeCloseTo(hall.z, 1); expect(end.y).toBeCloseTo(0, 2);
  }
});
it('has no two doors facing each other', () => {
  const angles = m.doors.map(fingerAngle);
  for (const a of angles) for (const b of angles) if (a !== b) expect(Math.abs(((a - b + 540) % 360) - 180)).toBeGreaterThan(30);
});
it('is closed everywhere else, as tall as the fingers', () => {
  const tall = museumObstacles().filter(o => (o.maxY ?? 0) > 10);
  for (let angle = 0; angle < 360; angle += 1) {
    const door = m.doors.some(i => Math.abs(((angle - fingerAngle(i) + 540) % 360) - 180) < 19), p = museumPoint((m.hall + m.body) / 2, angle);
    if (!door) expect(tall.some(o => insideFootprint(o.footprint!, p.x, p.z)), `open at ${angle}`).toBe(true);
  }
  expect(Math.max(...Array.from({ length: 10 }, (_, i) => fingerHeight(i)))).toBeGreaterThanOrEqual(28);
});
it('keeps walkers out of the moat and off the pool', () => {
  for (const angle of [20, 60, 150, 240, 290]) { const end = walk(museumPoint(m.pond + 3, angle), museumPoint(m.body + .5, angle)); expect(Math.hypot(end.x - m.x, end.z - m.z)).toBeGreaterThan(m.pond); }
  const end = walk(museumPoint(4.6, east), museumPoint(0, 0)); expect(Math.hypot(end.x - m.x, end.z - m.z)).toBeGreaterThan(m.pool);
});
it('is climbed by one stair, crossed along the gallery and left by the other', () => {
  const [a, b] = m.stairs, g = m.gallery, start = museumPoint(4.6, east);
  const top = walk(start, museumPoint(stairRadius, a.foot - 8), ...round(stairRadius, a.foot - 8, a.top), ...round(stairRadius, a.top, (g.from + g.to) / 2));
  expect(top.y).toBeCloseTo(g.y, 2);
  const mid = museumPoint(stairRadius, (g.from + g.to) / 2); expect(top.x).toBeCloseTo(mid.x, 1); expect(top.z).toBeCloseTo(mid.z, 1);
  const down = walk(start, museumPoint(stairRadius, a.foot - 8), ...round(stairRadius, a.foot - 8, b.foot + 8), start);
  expect(down.y).toBeCloseTo(0, 2); expect(down.x).toBeCloseTo(start.x, 1); expect(down.z).toBeCloseTo(start.z, 1);
});
it('cannot be left over the gallery rail or got under a stair from the hall', () => {
  const [a] = m.stairs, g = m.gallery, start = museumPoint(4.6, east), mid = (g.from + g.to) / 2;
  const over = walk(start, museumPoint(stairRadius, a.foot - 8), ...round(stairRadius, a.foot - 8, mid), museumPoint(2, mid));
  expect(over.y).toBeCloseTo(g.y, 2); expect(Math.hypot(over.x - m.x, over.z - m.z)).toBeGreaterThan(g.inner - .4);
  const under = walk(start, museumPoint(4.2, 50), museumPoint(7, 50));
  expect(under.y).toBeCloseTo(0, 2); expect(Math.hypot(under.x - m.x, under.z - m.z)).toBeLessThan(m.stairInner);
  // From under the gallery, round to the back of the stair's head.
  const behind = walk(museumPoint(4.6, fingerAngle(3)), museumPoint(stairRadius, 110), ...round(stairRadius, 110, 60));
  expect(behind.y).toBeCloseTo(0, 2); expect(Math.atan2(behind.z - m.z, behind.x - m.x) * 180 / Math.PI).toBeGreaterThan(a.top);
});
it('stands clear of everything else that is tall', () => {
  const own = museumObstacles().length, others = world.obstacles.filter(o => (o.maxY ?? 99) > 3 && !o.water);
  const near = others.filter(o => Math.hypot(Math.max(o.minX, Math.min(m.x, o.maxX)) - m.x, Math.max(o.minZ, Math.min(m.z, o.maxZ)) - m.z) < m.pond + 2);
  expect(near.length).toBeLessThanOrEqual(own);
});
it('is a handful of draws', () => {
  const built = buildMarinaMuseum(); expect(built.group.children.length).toBeLessThanOrEqual(6);
  built.group.traverse(node => { const mesh = node as { geometry?: { dispose(): void }; material?: { dispose(): void } }; mesh.geometry?.dispose(); mesh.material?.dispose(); });
});
