import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { canopyAt, canopyMap, treeCrowns } from './canopy-map';
import { batchTrees, treePart } from './tree-wind';
import { LEAFY } from './volumetrics';

const rows = (count: number, apart: number, radius = 5) => Array.from({ length: count * count }, (_, i) => ({ x: (i % count - (count - 1) / 2) * apart, z: (Math.floor(i / count) - (count - 1) / 2) * apart, radius }));

describe('how leafy a place is', () => {
  it('leaves a lone street tree out of the shafts and puts a wood fully in them', () => {
    expect(canopyAt(canopyMap([{ x: 0, z: 0, radius: 5 }]), 0, 0)).toBeLessThan(LEAFY[0]);
    expect(canopyAt(canopyMap(rows(7, 8)), 0, 0)).toBeGreaterThan(LEAFY[1]);
  });

  it('puts an avenue in between, and thins out to nothing past the trees', () => {
    const avenue = canopyMap(Array.from({ length: 18 }, (_, i) => ({ x: i % 2 ? 7 : -7, z: (Math.floor(i / 2) - 4) * 11, radius: 5.5 })));
    expect(canopyAt(avenue, 0, 0)).toBeGreaterThan(LEAFY[0]); expect(canopyAt(avenue, 0, 0)).toBeLessThan(.7);
    expect(canopyAt(avenue, 25, 0)).toBe(0); expect(canopyAt(avenue, 900, 0)).toBe(0);
  });

  it('counts leaves once where crowns overlap, and has no map without trees', () => {
    const one = canopyMap([{ x: 0, z: 0, radius: 5 }]), three = canopyMap([0, 1, 2].map(() => ({ x: 0, z: 0, radius: 5 })));
    expect(canopyAt(three, 0, 0)).toBe(canopyAt(one, 0, 0));
    expect(canopyMap([])).toBeNull(); expect(canopyAt(null, 0, 0)).toBe(0);
  });

  it('finds the crowns of batched trees, and neither trunks, shrubs nor scenery past the edge', () => {
    const scene = new THREE.Scene(), away = new THREE.Group(), leaf = new THREE.MeshStandardMaterial(), wood = new THREE.MeshStandardMaterial(), round = new THREE.IcosahedronGeometry(1, 1), post = new THREE.BoxGeometry(1, 1, 1);
    away.userData.boundaryScenery = true; scene.add(away);
    const crown = (x: number, height: number, parent: THREE.Object3D) => { const mesh = new THREE.Mesh(round, leaf); mesh.position.set(x, height, 0); mesh.scale.set(4, 3, 4); parent.add(treePart(mesh, x, 0, 0, height, 1)); };
    crown(20, 8, scene); crown(40, 2, scene); crown(60, 8, away);
    const trunk = new THREE.Mesh(post, wood); trunk.position.set(20, 4, 0); trunk.scale.set(.6, 8, .6); scene.add(treePart(trunk, 20, 0, 0, 8));
    batchTrees(scene, () => {}, () => {});
    const crowns = treeCrowns(scene);
    expect(crowns).toHaveLength(1); expect(crowns[0].x).toBeCloseTo(20, 0); expect(crowns[0].radius).toBeGreaterThan(2); expect(crowns[0].radius).toBeLessThan(5.5);
  });
});
