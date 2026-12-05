import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { createExpeditionMarkers } from './expedition-visuals';
import { ARMORY_CATALOG, isEnemyIssue } from './armory-catalog';
import { createProfile, previewLoadout } from './armory-state';
import { dressWeapon } from './armory-visuals';
import { FPS_WEAPONS } from './fps-rules';
import { buildServiceWeapon } from './service-weapon-models';

describe('expedition markers', () => {
  it('sets down stand-ins for what the fallen leave, and takes them all away again', () => {
    const scene = new THREE.Scene(), markers = createExpeditionMarkers(scene, null, []);
    const before = markers.root.children.length;
    const remove = markers.standInDrops({ x: 4, y: 2, z: -6 });
    const laid = markers.root.children.slice(before);
    // Enemy issue is what drops: each platform is there, lying at the point asked for.
    for (const platform of ['xm8-inspired', 'g36-inspired']) expect(laid.some(group => group.getObjectByName(platform))).toBe(true);
    expect(laid.every(group => group.position.x === 4 && group.position.z === -6)).toBe(true);
    remove();
    expect(markers.root.children.length).toBe(before);
    markers.dispose();
  });
  it('builds a platform once: weapons on the ground share its geometry, and taking one away leaves the others whole', () => {
    const scene = new THREE.Scene(), markers = createExpeditionMarkers(scene, null, []);
    const lay = (id: string, catalogId: string) => {
      markers.addDrop({ id, zoneId: 'queenstown', kind: 'weapon', catalogId, name: '', tier: 'Issued', x: 0, z: 0, y: 0, amount: 1, placement: 'field', dropped: true });
      return markers.root.getObjectByName(`drop-${id}`)!;
    };
    const body = (drop: THREE.Object3D) => { let found: THREE.Mesh | undefined; drop.getObjectByName('g36-inspired')!.traverse(node => { if (!found && node instanceof THREE.Mesh && node.geometry.attributes.position.count > 100) found = node; }); return found!; };
    const first = body(lay('a', 'g36-rifle')), second = body(lay('b', 'g36k'));
    expect(second.geometry).toBe(first.geometry);
    // Each is dressed in materials of its own.
    expect(second.material).not.toBe(first.material);
    let disposed = false; first.geometry.addEventListener('dispose', () => { disposed = true; });
    markers.remove('a');
    expect(disposed).toBe(false);
    expect(markers.root.getObjectByName('drop-b')).toBeTruthy();
    markers.dispose();
    expect(disposed).toBe(true);
  });
  it('lays a weapon down faster the second time', () => {
    const scene = new THREE.Scene(), markers = createExpeditionMarkers(scene, null, []);
    const time = (id: string) => { const at = performance.now(); markers.addDrop({ id, zoneId: 'queenstown', kind: 'weapon', catalogId: 'xm8-carbine', name: '', tier: 'Issued', x: 0, z: 0, y: 0, amount: 1, placement: 'field', dropped: true }); return performance.now() - at; };
    const built = time('a'), copied = Math.min(time('b'), time('c'), time('d'));
    expect(copied).toBeLessThan(built);
    markers.dispose();
  });
  it('shows a copied weapon exactly as one built for the purpose: the same parts, in the same places', () => {
    const shape = (model: THREE.Object3D) => {
      model.rotation.set(0, 0, 0); model.position.set(0, 0, 0); model.updateMatrixWorld(true);
      const bounds = new THREE.Box3(); let meshes = 0, vertices = 0;
      model.traverseVisible(node => { if (node instanceof THREE.Mesh) { meshes++; vertices += node.geometry.attributes.position.count; node.geometry.computeBoundingBox(); bounds.union(node.geometry.boundingBox!.clone().applyMatrix4(node.matrixWorld)); } });
      return { meshes, vertices, box: [...bounds.min.toArray(), ...bounds.max.toArray()].map(n => +n.toFixed(4)) };
    };
    const scene = new THREE.Scene(), markers = createExpeditionMarkers(scene, null, []); let checked = 0;
    for (const item of ARMORY_CATALOG.filter(entry => entry.category === 'weapon' && entry.family !== undefined && isEnemyIssue(entry))) {
      const family = item.family!, built = buildServiceWeapon(FPS_WEAPONS[family].id);
      // The SAR is a loaded model, which the engine lends; nothing is built for it here.
      if (!built) continue;
      checked++;
      const weapon = previewLoadout(createProfile(), item, family).weapons[family];
      dressWeapon(built, { ...weapon, equipment: { ...weapon.equipment, skin: '' } });
      // Twice, so the second is a copy of a platform that has already been dressed and undressed once.
      for (const id of ['once', 'again']) {
        markers.addDrop({ id, zoneId: 'queenstown', kind: 'weapon', catalogId: item.id, name: '', tier: 'Issued', x: 0, z: 0, y: 0, amount: 1, placement: 'field', dropped: true });
        const copy = markers.root.getObjectByName(`drop-${id}`)!.children.find(child => child.name === built.name)!;
        expect(shape(copy), `${item.id} ${id}`).toEqual(shape(built));
        markers.remove(id);
      }
    }
    expect(checked).toBeGreaterThan(15);
    markers.dispose();
  });
  it('lays down a SAR 21 once the engine lends the loaded model, including one that fell before it arrived', async () => {
    const bytes = readFileSync('public/models/field-kit/sar21-inspired.glb');
    const loader = new GLTFLoader().register(parser => ({ name: 'skip-textures', loadMaterial: async (index: number) => {
      const material = new THREE.MeshStandardMaterial(); material.name = parser.json.materials[index].name; return material;
    } }));
    const sar = (await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '')).scene;
    const scene = new THREE.Scene(), markers = createExpeditionMarkers(scene, null, []);
    const lay = (id: string) => markers.addDrop({ id, zoneId: 'queenstown', kind: 'weapon', catalogId: 'sar-proxy-prototype', name: '', tier: 'Mythic', x: 0, z: 0, y: 0, amount: 1, placement: 'field', dropped: true });
    const meshes = (id: string) => { let count = 0; markers.root.getObjectByName(`drop-${id}`)?.traverseVisible(node => { if (node instanceof THREE.Mesh) count++; }); return count; };
    lay('early'); lay('taken'); markers.remove('taken');
    expect(meshes('early')).toBe(0);
    markers.lendPlatform(0, sar);
    // The weapon and its ring, not the ring alone.
    expect(meshes('early')).toBeGreaterThan(2);
    expect(markers.root.getObjectByName('drop-taken')).toBeUndefined();
    lay('late'); expect(meshes('late')).toBe(meshes('early'));
    // The lent model is the engine's: the markers leave its geometry alone.
    let disposed = false; sar.traverse(node => { if (node instanceof THREE.Mesh) node.geometry.addEventListener('dispose', () => { disposed = true; }); });
    markers.dispose();
    expect(disposed).toBe(false);
  });
});
