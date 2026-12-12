import { expect, it } from 'vitest';
import * as THREE from 'three';
import { MARINA_SHELLS, MARINA_SHELL_LANE, buildMarinaShells, shellObstacles, shellOutline } from './marina-esplanade-shells';
import { MARINA_ESPLANADE } from './marina-routes';
import { buildMarinaScene } from './marina-scene';

const e = MARINA_ESPLANADE;
it('stands both shells on the concourse with a lane between them', () => {
  const [west, east] = MARINA_SHELLS.map(shell => shellOutline(shell));
  for (const outline of [west, east]) for (const [x, z] of outline) { expect(x).toBeGreaterThan(e.minX + 1.5); expect(x).toBeLessThan(e.maxX - 1.5); expect(z).toBeLessThan(e.concourse.minZ); expect(z).toBeGreaterThan(e.concourse.maxZ); }
  const gap = Math.min(...east.map(p => p[0])) - Math.max(...west.map(p => p[0])), lane = MARINA_SHELL_LANE;
  expect(gap).toBeGreaterThan(12); expect(lane.x - lane.width / 2).toBeGreaterThan(Math.max(...west.map(p => p[0])) - 1.5); expect(lane.x + lane.width / 2).toBeLessThan(Math.min(...east.map(p => p[0])) + 1.5);
  // The outline turns the same way at every corner, so one footprint test answers for the whole shell.
  for (const outline of [west, east]) { const turns = outline.map((a, i) => { const b = outline[(i + 1) % outline.length], c = outline[(i + 2) % outline.length]; return Math.sign((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])); }); expect(new Set(turns.filter(Boolean)).size).toBe(1); }
});
it('builds the shells in three draws, as tall as their data says', () => {
  const { group, shades } = buildMarinaShells(e.concourse.y); group.updateMatrixWorld(true);
  expect(group.children).toHaveLength(3); expect(shades).toBe(528);
  const box = new THREE.Box3().setFromObject(group.children[0]);
  expect(box.max.y).toBeGreaterThan(e.concourse.y + 13); expect(box.max.y).toBeLessThan(e.concourse.y + 16.5); expect(box.min.y).toBeCloseTo(e.concourse.y, 1);
  group.traverse(node => { const mesh = node as THREE.Mesh; mesh.geometry?.dispose(); (mesh.material as THREE.Material | undefined)?.dispose(); });
});
it('puts the shells and the lane posts in the level’s collision', () => {
  const world = buildMarinaScene();
  try { for (const obstacle of shellObstacles(e.concourse.y)) expect(world.obstacles).toContainEqual(obstacle); expect(shellObstacles(e.concourse.y)).toHaveLength(6); }
  finally { world.dispose(); }
});
