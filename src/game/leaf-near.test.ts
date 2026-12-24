import * as THREE from 'three';
import { expect, it } from 'vitest';
import { buildNearLeaves, NEAR_SPRAYS } from './leaf-near';
import { hasLeafCards } from './leaf-cards';
import { buildPlant } from './plant-models';
import { PLANT_SPECIES, PLANT_SPECS } from './plant-species';
import { createSceneKit } from './scene-kit';
import { createThermalMaterials } from './fps-vision';
import { FAR_LEAVES, NEAR_LEAVES, setNearLeaves } from './tree-wind';

const trees = PLANT_SPECIES.filter(species => PLANT_SPECS[species].kind === 'tree');

it.each(trees)('redraws the crown of a %s in smaller sprays within the space of the large ones', species => {
  const crown = buildPlant(species).leaf, near = buildNearLeaves(crown), index = near.getIndex()!;
  const cards = (g: THREE.BufferGeometry) => { let n = 0; const card = g.getAttribute('leafCard'); for (let i = 0; i < card.count; i++) if (card.getZ(i) > 0) n++; return n / 6; };
  expect(cards(near)).toBe(cards(crown) * NEAR_SPRAYS);
  for (const name of ['position', 'normal', 'color', 'leafCard', 'leafLever']) expect(Array.from(near.getAttribute(name).array).every(Number.isFinite), name).toBe(true);
  for (let i = 0; i < index.count; i++) expect(index.getX(i)).toBeLessThan(near.getAttribute('position').count);
  // The same outline, to half a metre or so: a tree must not change shape as its leaves change.
  crown.computeBoundingBox(); near.computeBoundingBox();
  const slack = PLANT_SPECS[species].kind === 'tree' ? .4 * (PLANT_SPECS[species] as { crown: { spray: number } }).crown.spray : 0;
  for (const end of ['min', 'max'] as const) for (const axis of ['x', 'y', 'z'] as const) expect(Math.abs(near.boundingBox![end][axis] - crown.boundingBox![end][axis])).toBeLessThan(slack);
  // Built the same way every time.
  expect(Array.from(buildNearLeaves(crown).getAttribute('position').array.slice(0, 90))).toEqual(Array.from(near.getAttribute('position').array.slice(0, 90)));
});

function planted() {
  const kit = createSceneKit({ background: '#cfe0d6', fogNear: 100, fogFar: 400 });
  // An avenue of sixty. The kit gives each one of three shapes by where it stands; the first shape's batch is tried.
  for (let i = 0; i < 60; i++) kit.plant('tembusu', 0, -8 - i * 4, 14);
  const world = kit.finish({ car: new THREE.Group(), stamps: [], animate() {} });
  const chooser = world.scene.getObjectByName('Near leaves')!.children[0] as THREE.LOD;
  const camera = new THREE.PerspectiveCamera(75, 16 / 9, .1, 800);
  const look = (z: number, towards: number, fov = 75) => {
    camera.fov = fov; camera.updateProjectionMatrix(); camera.position.set(0, 2, z); camera.lookAt(0, 6, z + towards); camera.updateMatrixWorld(true);
    world.scene.updateMatrixWorld(true); chooser.update(camera);
    const near = chooser.children[0] as THREE.InstancedMesh | undefined, roots = near?.geometry.getAttribute('treeRootHeight');
    return near && near.visible ? Array.from({ length: near.count }, (_, i) => Math.abs(roots!.getZ(i) - z)) : [];
  };
  return { world, chooser, look };
}

it('gives near leaves only to the trees a camera sees close by, and to further ones through a scope', () => {
  const { world, chooser, look } = planted();
  try {
    // Nothing is built, and nothing struck, until a camera draws the trees.
    expect(chooser.children).toHaveLength(0);
    expect(look(300, -10)).toEqual([]); expect(chooser.children).toHaveLength(0);
    const plain = look(0, -10), scoped = look(0, -10, 20), away = look(0, 10), far = look(300, -10);
    expect(plain.length).toBeGreaterThan(0); expect(Math.max(...plain)).toBeLessThan(FAR_LEAVES); expect(Math.min(...plain)).toBeLessThan(NEAR_LEAVES);
    expect(scoped.length).toBeGreaterThan(plain.length); expect(Math.max(...scoped)).toBeGreaterThan(FAR_LEAVES);
    expect(away.length).toBeLessThan(plain.length); expect(far).toEqual([]);
    const near = chooser.children[0] as THREE.InstancedMesh;
    expect(near.castShadow).toBe(false); expect(near.userData.coverApart).toBe(true);
    const hits: THREE.Intersection[] = []; near.raycast(new THREE.Raycaster(new THREE.Vector3(0, 8, 0), new THREE.Vector3(0, 0, -1)), hits); expect(hits).toEqual([]);
    setNearLeaves(world.scene, false); expect(look(0, -10)).toEqual([]);
    setNearLeaves(world.scene, true); expect(look(0, -10)).toHaveLength(plain.length);
  } finally { world.dispose(); }
});

it('keeps every tree in the far set, whose shadow no camera changes', () => {
  const { world, look } = planted();
  try {
    look(0, -10);
    const shader = (material: THREE.Material) => { const s = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '' } as Parameters<THREE.Material['onBeforeCompile']>[0]; material.onBeforeCompile(s, {} as THREE.WebGLRenderer); return s.uniforms; };
    const leaves = world.scene.children.filter((o): o is THREE.InstancedMesh => o instanceof THREE.InstancedMesh && !!o.geometry.getAttribute('treeSet') && hasLeafCards(o.material as THREE.Material));
    expect(leaves.reduce((n, mesh) => n + mesh.count, 0)).toBe(60);
    // Only a shape whose near leaves are built may give up its far ones close by.
    expect(leaves.map(mesh => mesh.geometry.getAttribute('treeSet').getX(0)).sort()).toEqual(leaves.map((_, i) => i === leaves.length - 1 ? 1 : 0));
    for (const mesh of leaves) {
      expect(shader(mesh.material as THREE.Material).treeEye.value.w).toBeGreaterThanOrEqual(1);
      for (const shadow of [mesh.customDepthMaterial!, mesh.customDistanceMaterial!]) expect(shader(shadow).treeEye.value.w).toBe(0);
    }
  } finally { world.dispose(); }
});

it('cuts the cards to leaves for thermal sight too, near and far, and leaves trunks solid', () => {
  const { world, look } = planted(), thermal = createThermalMaterials();
  try {
    look(0, -10); thermal.apply(world.scene); look(0, -10);
    const wind: THREE.InstancedMesh[] = []; world.scene.traverse(o => { if (o instanceof THREE.InstancedMesh && o.name.startsWith('Wind-animated')) wind.push(o); });
    const near = wind.filter(mesh => mesh.name === 'Wind-animated near leaves'), cut = (mesh: THREE.InstancedMesh) => hasLeafCards(mesh.material as THREE.Material);
    expect(near).toHaveLength(1); expect(near.every(cut)).toBe(true);
    expect(wind.every(mesh => thermal.isThermal(mesh.material as THREE.Material))).toBe(true);
    expect(wind.filter(cut).length).toBeGreaterThan(1); expect(wind.some(mesh => !cut(mesh))).toBe(true);
    const material = near[0].material as THREE.ShaderMaterial, shader = { uniforms: {}, vertexShader: material.vertexShader, fragmentShader: material.fragmentShader } as Parameters<THREE.Material['onBeforeCompile']>[0];
    material.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
    expect(shader.fragmentShader).toContain('< leafCut) discard'); expect(shader.uniforms.leafAtlas.value).toBeTruthy();
    // The wind bends the tree first; the leaves flap on the gust it works out.
    expect(shader.vertexShader.indexOf('treeChange =')).toBeLessThan(shader.vertexShader.indexOf('vLeafCard = leafCard'));
    thermal.restore(); look(0, -10); expect(wind.some(mesh => thermal.isThermal(mesh.material as THREE.Material))).toBe(false);
  } finally { thermal.dispose(); world.dispose(); }
});
