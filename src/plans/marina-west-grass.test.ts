import { expect, it } from 'vitest';
import { MARINA_WEST_GRASS_PLAN } from './marina-west-grass';
import { MARINA_WEST_BLOCKS, MARINA_WEST_STREETS, blockCorners } from '../game/marina-river';
import { planArea } from '../game/level-plan';

const plan = MARINA_WEST_GRASS_PLAN, ground = plan.ground!, added = new Set(plan.change!.adds);
const fresh = ground.areas.filter(area => added.has(area.id));
it('adds only grass, and moves no street or building', () => {
  expect(fresh.length).toBeGreaterThan(8);
  for (const area of fresh) expect(area.kind).toBe('planting');
  expect(ground.streets.some(street => added.has(street.id))).toBe(false);
  expect(ground.blocks.some(block => added.has(block.id))).toBe(false);
});
it('gives both streets a verge and puts back a real share of the ground', () => {
  for (const street of MARINA_WEST_STREETS) expect(fresh.some(area => area.id.startsWith(`verge-${street.id}`))).toBe(true);
  // The frame is about 47,000 square metres of land and water; the lawns alone come to several thousand.
  expect(fresh.reduce((sum, area) => sum + planArea(area.outline), 0)).toBeGreaterThan(6000);
});
it('keeps the named lawns off the built blocks', () => {
  const inside = (p: readonly [number, number], corners: { x: number; z: number }[]) => corners.every((c, i) => { const n = corners[(i + 1) % corners.length]; return (n.x - c.x) * (p[1] - c.z) - (n.z - c.z) * (p[0] - c.x) >= 0; }) || corners.every((c, i) => { const n = corners[(i + 1) % corners.length]; return (n.x - c.x) * (p[1] - c.z) - (n.z - c.z) * (p[0] - c.x) <= 0; });
  for (const area of fresh.filter(area => area.name)) for (const block of MARINA_WEST_BLOCKS.filter(b => b.kind !== 'tower')) for (const point of area.outline) expect(inside(point, blockCorners(block)), `${area.id} on ${block.id}`).toBe(false);
});
