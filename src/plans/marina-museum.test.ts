import { expect, it } from 'vitest';
import * as THREE from 'three';
import { MUSEUM, MARINA_MUSEUM_PLAN, fingerAngle, fingerHeight } from './marina-museum';

it('faces no door at another, so nobody sees or shoots straight through the hall', () => {
  const doors = MUSEUM.doors.map(fingerAngle);
  for (const a of doors) for (const b of doors) if (a !== b) expect(Math.abs(Math.abs(a - b) - 180)).toBeGreaterThanOrEqual(30);
});
it('stands taller than the Shoppes halls on the bay side and keeps its pond clear of the hotel', () => {
  expect(Math.max(...Array.from({ length: 10 }, (_, i) => fingerHeight(i)))).toBeGreaterThanOrEqual(28);
  expect(Math.hypot(84 - MUSEUM.x, -50 - MUSEUM.z)).toBeGreaterThan(MUSEUM.pond + 1);
});
it('builds the corner closed at the foot, with a gallery and two stairs', async () => {
  const piece = await MARINA_MUSEUM_PLAN.corner!.build(), names: string[] = []; piece.updateMatrixWorld(true);
  piece.traverse(node => { if (node.name) names.push(node.name); });
  for (const name of ['Finger 1', 'Finger 10', 'Gallery', 'East stair', 'West stair', 'Falling rain', 'Roof bowl']) expect(names).toContain(name);
  expect(names.filter(name => name === 'Door bridge')).toHaveLength(3);
  expect(new THREE.Box3().setFromObject(piece).max.y).toBeGreaterThan(28);
});
