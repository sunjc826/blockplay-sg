import { expect, it } from 'vitest';
import * as THREE from 'three';
import { ESPLANADE_LOT, ESPLANADE_SHELLS, ESPLANADE_TODAY, GLASSHOUSES, MARINA_ESPLANADE_PLAN, MARINA_GLASSHOUSE_PLAN } from './marina-esplanade';
import { MARINA_BASIN_PLAN } from './marina-bay-basin';
import { planArea } from '../game/level-plan';

it('draws both shells bigger than today’s, on the concourse and clear of each other', () => {
  const blocks = MARINA_ESPLANADE_PLAN.ground!.blocks, lot = ESPLANADE_LOT;
  expect(blocks.some(b => b.id === 'esplanade')).toBe(false);
  for (const shell of ESPLANADE_SHELLS) {
    const outline = blocks.find(b => b.id === shell.id)!.outline, today = ESPLANADE_TODAY[0];
    expect(planArea(outline)).toBeGreaterThan(Math.PI * today.rx * today.rz * 1.5); expect(shell.height).toBeGreaterThan(today.height * 1.8);
    for (const [x, z] of outline) { expect(x).toBeGreaterThan(lot.minX); expect(x).toBeLessThan(lot.maxX); expect(z).toBeGreaterThan(lot.minZ); expect(z).toBeLessThan(lot.maxZ); }
  }
  // The lane between them stays open: the west shell's outline never reaches the east shell's.
  const [west, east] = ESPLANADE_SHELLS.map(s => blocks.find(b => b.id === s.id)!.outline);
  expect(Math.min(...east.map(p => p[0])) - Math.max(...west.map(p => p[0]))).toBeGreaterThan(8);
});
it('keeps the conservatories on today’s ground and makes them unlike each other', () => {
  const [flower, cloud] = GLASSHOUSES;
  expect(cloud.height).toBeGreaterThan(flower.height * 1.5); expect(flower.rz).toBeGreaterThan(cloud.rz * 1.4);
  for (const block of MARINA_GLASSHOUSE_PLAN.ground!.blocks.filter(b => GLASSHOUSES.some(g => g.id === b.id))) for (const [x, z] of block.outline) { expect(x).toBeGreaterThan(153); expect(x).toBeLessThan(189); expect(z).toBeGreaterThan(-124); expect(z).toBeLessThan(-40); }
  expect(MARINA_GLASSHOUSE_PLAN.ground!.blocks).toHaveLength(MARINA_BASIN_PLAN.ground!.blocks.length);
});
it('builds both corners where the plans say they stand', async () => {
  for (const plan of [MARINA_ESPLANADE_PLAN, MARINA_GLASSHOUSE_PLAN]) {
    const piece = await plan.corner!.build(), box = new THREE.Box3(); piece.updateMatrixWorld(true);
    piece.traverse(node => { if (/glass$/.test(node.name)) box.expandByObject(node); });
    const centre = box.getCenter(new THREE.Vector3());
    expect(Math.hypot(centre.x - plan.corner!.at[0], centre.z - plan.corner!.at[1])).toBeLessThan(12); expect(box.max.y).toBeGreaterThan(15);
  }
});
