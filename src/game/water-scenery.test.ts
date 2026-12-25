import { expect, it } from 'vitest';
import * as THREE from 'three';
import { REGIONS } from './regions';
import { createDistrictWater } from './water';
import { bankProfile, createWaterScenery } from './water-scenery';

const kit = () => {
  const scene = new THREE.Scene();
  return { scene, geo: <T extends THREE.BufferGeometry>(g: T) => g, mat: (color: string, roughness = .9) => new THREE.MeshStandardMaterial({ color, roughness }) };
};

it('tumbles stones between the top of a bank and its foot, leaves out what it is told to, and lets rounds through', () => {
  const k = kit(), stones = createWaterScenery(k as never, -.5, 3), height = bankProfile({ run: 3, surface: -.5, bed: -2 });
  stones.bank([[0, 0], [60, 0]], [[0, 4], [60, 4]], { reach: 4, height, cover: 1, skip: x => x > 30 });
  const [made, ...rest] = stones.finish('stones'); expect(rest).toEqual([]);
  const box = new THREE.Box3().setFromObject(made);
  expect(box.min.x).toBeGreaterThan(-1); expect(box.max.x).toBeGreaterThan(20); expect(box.max.x).toBeLessThan(31);
  expect(box.min.z).toBeGreaterThan(-1); expect(box.max.z).toBeLessThan(5);
  expect(new THREE.Raycaster(new THREE.Vector3(10, 5, 2), new THREE.Vector3(0, -1, 0)).intersectObject(made)).toEqual([]);
});

it('keeps an uneven pond bed from spreading over the reservoir and the sea', () => {
  const world = REGIONS.find(region => region.id === 'yishun')!.build();
  let triangles = 0; world.scene.traverse(o => { if (o instanceof THREE.Mesh && o.name === 'water-bed') triangles += (o.geometry.index?.count ?? 0) / 3; });
  expect(triangles).toBeGreaterThan(1000); expect(triangles).toBeLessThan(40_000);
  world.dispose();
  expect(createDistrictWater('pond', { sun: new THREE.Vector3(0, 1, 0), background: '#fff', relief: .3 }).userData.bedRelief).toBe(.3);
}, 60_000);
