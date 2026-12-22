import * as THREE from 'three';
import { expect, it } from 'vitest';
import { REGIONS } from './regions';
import { auditMapCover } from './map-cover-audit';
import { accelerateInstancedRaycasts } from './instanced-raycast';
import { createSceneCover } from './scene-cover';
import { buildChangiScene } from './changi-scene';
import { buildRafflesScene } from './raffles-scene';
import { arenaWallDistance, createArena } from './arena-rules';
import { getTraversalObstacles } from './vertical-routes';

for (const region of REGIONS) it(`${region.id}: authority agrees with visible geometry at multiple heights`, () => {
  const world = region.build();
  try {
    world.stamps.forEach(s => { s.visible = false; });
    accelerateInstancedRaycasts(world.scene);
    const audit = auditMapCover(world.scene, world.obstacles, 40);
    expect(audit.probes).toBeGreaterThan(0);
    expect(audit.authorityMismatches, JSON.stringify(audit.examples)).toBe(0);
  } finally { world.dispose(); }
}, 30_000);

it('Changi: shots pass through railing gaps but hit top rails and posts on both viewing levels', () => {
  const world = buildChangiScene();
  try {
    accelerateInstancedRaycasts(world.scene);
    const cover = createSceneCover(world.scene), direction = { x: 1, y: 0, z: 0 };
    for (const floor of [4.8, 9.6]) {
      // West of the west gallery's outer rail, between two of its posts.
      const from = { x: -112, y: floor + .6, z: 41 };
      expect(arenaWallDistance(from, direction, getTraversalObstacles(world.scene))).toBeLessThan(2);
      expect(cover.distance(from, direction, 2)).toBe(2);
      expect(cover.distance({ ...from, y: floor + 1.08 }, direction, 2)).toBeLessThan(2);
      expect(cover.distance({ ...from, z: 42 }, direction, 2)).toBeLessThan(2);
    }
  } finally { world.dispose(); }
});

it('Raffles: a host round crosses above the lawn bed and damages a target; the stone bed still blocks low rays', () => {
  const world = buildRafflesScene();
  try {
    accelerateInstancedRaycasts(world.scene);
    const cover = createSceneCover(world.scene), from = { x: -44, y: 1.75, z: -33 }, direction = { x: 1, y: 0, z: 0 };
    expect(arenaWallDistance(from, direction, world.obstacles)).toBeGreaterThan(32);
    expect(arenaWallDistance({ ...from, y: .4 }, direction, world.obstacles)).toBeCloseTo(5);
    expect(cover.distance(from, direction, 32)).toBe(32);
    expect(cover.distance({ ...from, y: .4 }, direction, 32)).toBeCloseTo(5);
    const arena = createArena(world.obstacles, 0, 'mixed', {
      bounds: { minX: -300, maxX: 300, minZ: -300, maxZ: 300 },
      spawns: [{ x: -44, z: -33 }, { x: -12, z: -33 }], move: p => p,
    }, undefined, undefined, cover.distance);
    arena.addPlayer('one', 'One'); arena.addPlayer('two', 'Two');
    const shooter = arena.snapshot().actors.find(a => a.id === 'one')!;
    arena.shoot('one', shooter, direction, 0);
    for (let t = 0; t < .2; t += .01) arena.step(.01);
    expect(arena.snapshot().actors.find(a => a.id === 'two')!.health).toBeLessThan(100);
    expect(arena.snapshot().impacts).toHaveLength(1);
  } finally { world.dispose(); }
});

it('compares authority against gameplay scenery, excluding cosmetic prop instances',()=>{
  const scene=new THREE.Scene(),geometry=new THREE.BoxGeometry(1,3,1),material=new THREE.MeshBasicMaterial();
  const wall=new THREE.Mesh(geometry,material);wall.position.set(3.5,1.5,0);scene.add(wall);
  const cosmetic=new THREE.Group();cosmetic.userData.fpsEffect=true;
  const effect=new THREE.InstancedMesh(geometry,material,1);effect.setMatrixAt(0,new THREE.Matrix4().makeTranslation(2.3,1.5,0));cosmetic.add(effect);scene.add(cosmetic);
  try{expect(auditMapCover(scene,[{minX:3,maxX:4,minZ:-.5,maxZ:.5}]).authorityMismatches).toBe(0);}
  finally{effect.dispose();geometry.dispose();material.dispose();}
});
