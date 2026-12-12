import { expect, it } from 'vitest';
import * as THREE from 'three';
import { MALL, TOWER, MARINA_MALL_PLAN } from './marina-mall';
import { MARINA_ESPLANADE } from '../game/marina-routes';

it('stands the arcade clear of the Esplanade stair, with its passage in line with it', () => {
  const stairFoot = MARINA_ESPLANADE.maxX + 2.4 * 8 / 3, stairZ = -108;
  expect(MALL.minX - stairFoot).toBeGreaterThan(5);
  expect(stairZ).toBeGreaterThan(MALL.passage.minZ); expect(stairZ).toBeLessThan(MALL.passage.maxZ);
  // Bayfront Road's pavement runs along x 56; the arcade and the podium stay off it.
  expect(MALL.maxX).toBeLessThanOrEqual(55); expect(TOWER.podium.minX).toBeGreaterThanOrEqual(69);
});
it('sets the lobby off the line of the passage, so the way bends at the road', () => {
  expect(TOWER.lobby.minZ).toBeGreaterThanOrEqual(MALL.passage.maxZ + 4);
  const half = TOWER.shaft.side / 2;
  expect(TOWER.lobby.minZ).toBeGreaterThan(TOWER.shaft.z - half); expect(TOWER.lobby.maxZ).toBeLessThan(TOWER.shaft.z + half);
});
it('builds the corner with a gallery upstairs and a crown on the tower', async () => {
  const piece = await MARINA_MALL_PLAN.corner!.build(), names: string[] = []; piece.updateMatrixWorld(true);
  piece.traverse(node => { if (node.name) names.push(node.name); });
  for (const name of ['Gallery bridge', 'Passage stair', 'North stair', 'Lobby floor', 'Tower crown']) expect(names).toContain(name);
  expect(new THREE.Box3().setFromObject(piece).max.y).toBeCloseTo(TOWER.shaft.top + TOWER.crown, 0);
});
