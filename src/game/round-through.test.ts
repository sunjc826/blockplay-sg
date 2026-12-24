import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { roundPath, throughCover } from './round-through';
import { accelerateInstancedRaycasts } from './instanced-raycast';

const wood = () => new THREE.MeshStandardMaterial({ name: 'wood' }), metal = () => new THREE.MeshStandardMaterial({ name: 'metal' }), concrete = () => new THREE.MeshStandardMaterial({ name: 'concrete' });
const box = (depth: number, material: THREE.Material, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(2, 2, depth), material); m.position.z = z - depth / 2; return m; };
const sheet = (material: THREE.Material, side: THREE.Side = THREE.DoubleSide) => { material.side = side; return new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material); };
const go = (parts: THREE.Object3D[], direction = { x: 0, y: 0, z: -1 }) => { parts.forEach(p => p.updateMatrixWorld(true)); return throughCover(parts, { x: 0, y: 0, z: 0 }, direction, () => true); };

describe('what an armour-piercing round goes through', () => {
  it('goes through a crate, a stall board and sheet metal, and says how deep they were', () => {
    expect(go([box(1, wood())])).toBeCloseTo(1); expect(go([box(.05, metal())])).toBeCloseTo(.05);
    expect(go([sheet(metal())])).toBeCloseTo(0); expect(go([box(.1, concrete())])).toBeCloseTo(.1);
  });
  it('is stopped by thick walls, buildings and the ground', () => {
    expect(go([box(.25, concrete())])).toBeNull(); expect(go([box(12, concrete())])).toBeNull(); expect(go([box(2.4, metal())])).toBeNull(); expect(go([box(2, wood())])).toBeNull();
    for (const side of [THREE.FrontSide, THREE.DoubleSide]) expect(go([sheet(concrete(), side)])).toBeNull();
    const ground = sheet(wood()); ground.rotation.x = -Math.PI / 2; expect(go([ground], { x: 0, y: -1, z: 0 })).toBeNull();
  });
  it('is stopped by a stout tree but not by a slim one', () => {
    const tree = (depth: number) => { const m = box(depth, wood()); m.name = 'stage:garden-tree'; return m; };
    expect(go([tree(.8)])).toBeNull(); expect(go([tree(.2)])).toBeCloseTo(.2);
  });
  it('reads a double-sided box the same way', () => {
    const thick = concrete(), thin = wood(); thick.side = thin.side = THREE.DoubleSide;
    expect(go([box(3, thick)])).toBeNull(); expect(go([box(.5, thin)])).toBeCloseTo(.5);
  });
  it('takes battens and cladding with what they are fixed to', () => {
    expect(go([box(.04, wood()), box(1, wood(), -.02)])).toBeCloseTo(1.02);
    expect(go([box(.04, wood()), box(.6, concrete(), -.02)])).toBeNull();
    expect(go([sheet(metal()), box(.6, concrete(), -.01)])).toBeNull();
    // A batten let right into the crate does not end the crate.
    expect(go([box(1, wood()), box(.1, wood(), -.2)])).toBeCloseTo(1);
  });
  it('leaves a wall standing behind a crate for the next count', () => { expect(go([box(.5, wood()), box(3, concrete(), -.8)])).toBeCloseTo(.5); });
  it('reads instanced and mirrored copies', () => {
    const many = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 1), wood(), 2);
    many.setMatrixAt(0, new THREE.Matrix4().compose(new THREE.Vector3(0, 0, -.3), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0)), new THREE.Vector3(1, 1, .6))); many.setMatrixAt(1, new THREE.Matrix4().makeTranslation(0, 0, -9));
    expect(go([many])).toBeCloseTo(.6); const scene = new THREE.Scene(); scene.add(many); accelerateInstancedRaycasts(scene); expect(go([many])).toBeCloseTo(.6);
    const turned = box(.4, wood()); turned.scale.x = -1; expect(go([turned])).toBeCloseTo(.4);
  });
});
describe('a round along its path', () => {
  const hit = (distance: number, who?: string, depth: number | null = .2) => ({ distance, who, depth });
  const path = (hits: ReturnType<typeof hit>[], passes: number, met?: Set<string | number>) => { const p = roundPath(hits, passes, h => h.who, h => h.depth, met); return [p.struck.map(h => h.distance), p.stopped]; };
  it('stops at the first thing without the trait', () => { expect(path([hit(3), hit(5)], 0)).toEqual([[3], true]); });
  it('goes through three things and stops at the fourth', () => { expect(path([hit(1), hit(2, 'a'), hit(3, 'b'), hit(4), hit(5)], 3)).toEqual([[1, 2, 3, 4], true]); });
  it('meets a person once, and nothing inside what it is passing', () => { const met = new Set<string | number>(); expect(path([hit(1), hit(1.1), hit(2, 'a'), hit(2.1, 'a')], 3, met)).toEqual([[1, 2], false]); expect(path([hit(.1, 'a')], 3, met)).toEqual([[], false]); });
  it('stops at thick cover whatever it has left', () => { expect(path([hit(1), hit(2, undefined, null), hit(3)], 3)).toEqual([[1, 2], true]); });
});
