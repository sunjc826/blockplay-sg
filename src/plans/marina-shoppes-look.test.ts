import { expect, it } from 'vitest';
import * as THREE from 'three';
import { MARINA_SHOPPES_LOOK_PLAN } from './marina-shoppes-look';
import { buildShoppesFinish, shoppesTables } from './marina-shoppes-corner';
import { MARINA_SHOPPES, buildMarinaShoppes, shoppesObstacles } from '../game/marina-shoppes';
import { SHOP_LAYOUTS } from '../game/world-night-lights';

it('stands in for the built Shoppes by the name the game gives it', () => {
  const built = buildMarinaShoppes();
  expect(MARINA_SHOPPES_LOOK_PLAN.corner!.replaces).toBe(built.group.name);
});
it('glazes three floors with shop windows the engine knows how to draw', () => {
  const piece = buildShoppesFinish(), floors: THREE.Mesh[] = [];
  piece.traverse(node => { if (node.name.startsWith('Shop windows')) floors.push(node as THREE.Mesh); });
  expect(floors).toHaveLength(3);
  for (const mesh of floors) {
    const shops = (mesh.material as THREE.Material).userData.nightShopWindow as string[];
    expect(shops.length).toBeGreaterThan(5); for (const shop of shops) expect(Object.keys(SHOP_LAYOUTS)).toContain(shop);
    // A shop window is measured from the foot of its mesh and needs the mesh to be a storey tall.
    mesh.geometry.computeBoundingBox(); const box = mesh.geometry.boundingBox!; expect(box.max.y - box.min.y).toBeCloseTo(3, 5);
    expect(mesh.geometry.getAttribute('normal')).toBeDefined();
  }
  expect(piece.children.length).toBeLessThanOrEqual(16);
});
it('keeps the same footprint as the built Shoppes', () => {
  const box = new THREE.Box3(); buildShoppesFinish().traverse(node => { if (node.name.startsWith('Shop windows')) box.expandByObject(node); });
  expect(box.min.x).toBeGreaterThanOrEqual(MARINA_SHOPPES.west); expect(box.max.x).toBeLessThanOrEqual(MARINA_SHOPPES.east);
  expect(box.min.z).toBeGreaterThanOrEqual(MARINA_SHOPPES.minZ); expect(box.max.z).toBeLessThanOrEqual(MARINA_SHOPPES.maxZ);
});
it('puts the tables in the squares, clear of what stands there and of the way to the hotel doors', () => {
  const solid = shoppesObstacles();
  for (const t of shoppesTables()) {
    const square = MARINA_SHOPPES.crossings.find(c => t.z > c.minZ && t.z < c.maxZ)!; expect(square).toBeDefined();
    expect(Math.abs(t.z - (square.minZ + square.maxZ) / 2)).toBeGreaterThanOrEqual(2.4);
    expect(solid.some(o => t.x + .9 > o.minX && t.x - .9 < o.maxX && t.z + .9 > o.minZ && t.z - .9 < o.maxZ)).toBe(false);
  }
});
