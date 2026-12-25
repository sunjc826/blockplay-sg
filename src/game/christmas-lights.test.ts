import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CHRISTMAS_LAYOUTS, createChristmasLights } from './christmas-lights';
import { createWorldAtmosphere } from './world-atmosphere';
import { setEnvironmentSettings } from './environment-settings';
import { getRegion, REGION_IDS, type RegionId } from './regions';
import type { KerbedStreets } from './kerbed-streets';

describe('a district’s own Christmas light-up', () => {
  it.each(Object.keys(CHRISTMAS_LAYOUTS))('%s: stands clear of the roads, wraps the trees that are there and stops no shot', id => {
    expect(REGION_IDS).toContain(id);
    const region = getRegion(id as RegionId), world = region.build(), ground = region.bounds.groundHeight ?? (() => 0);
    try {
      const layout = CHRISTMAS_LAYOUTS[id], lights = createChristmasLights(world.scene, layout, ground, world.obstacles), obstacles = world.obstacles.length; world.scene.add(lights.root);
      expect(lights.counts.lights).toBeGreaterThan(150); expect(lights.counts.lights).toBeLessThan(40000); expect(lights.counts.triangles).toBeLessThan(200000);
      expect(world.obstacles).toHaveLength(obstacles);
      const streets = world.scene.userData.kerbedStreets as KerbedStreets | undefined, m = new THREE.Matrix4(), p = new THREE.Vector3();
      expect(lights.counts.strings > 0, 'every street named is a street of the district').toBe(!!layout.streets?.length);
      for (const run of layout.streets ?? []) if (typeof run.street === 'string') expect(streets!.streets.some(s => s.id === run.street), run.street).toBe(true);
      const posts = lights.root.getObjectByName('posts') as THREE.InstancedMesh | undefined;
      if (posts && streets) for (let i = 0; i < posts.count; i++) { posts.getMatrixAt(i, m); p.setFromMatrixPosition(m); expect(streets.height(p.x, p.z), `post ${p.x.toFixed(1)},${p.z.toFixed(1)} in a road`).toBeGreaterThan(-.01); }
      // Nothing solid stands where a big tree does.
      for (const t of layout.bigTrees ?? []) { const r = t.height * .3; expect(world.obstacles.filter(o => t.x + r > o.minX && t.x - r < o.maxX && t.z + r > o.minZ && t.z - r < o.maxZ && (o.maxY ?? 99) > ground(t.x, t.z) + .3).length, `tree ${t.x},${t.z}`).toBe(0); }
      world.scene.updateMatrixWorld(true); const hits = new THREE.Raycaster(new THREE.Vector3(0, 6, 60), new THREE.Vector3(0, 0, -1)).intersectObject(lights.root, true); expect(hits).toEqual([]);
      lights.dispose(); expect(world.scene.children).not.toContain(lights.root);
    } finally { world.dispose(); }
  }, 120000);
  it('goes up for Christmas, tells the night lights where its pools are, and comes down again', () => {
    const world = getRegion('orchard').build(), camera = new THREE.PerspectiveCamera();
    try {
      setEnvironmentSettings({ weather: 'sunny', celebration: 'none' });
      const atmosphere = createWorldAtmosphere(world.scene, getRegion('orchard').stamps, world.obstacles), found = () => world.scene.getObjectByName('christmas-lights');
      atmosphere.update(.1, camera); expect(found()).toBeUndefined(); expect(world.scene.userData.festiveLamps).toBeUndefined();
      setEnvironmentSettings({ celebration: 'christmas' }); atmosphere.update(.1, camera); expect(found()?.visible).toBe(true); expect(world.scene.userData.festiveLamps.length).toBeGreaterThan(30);
      setEnvironmentSettings({ celebration: 'new-year' }); atmosphere.update(.1, camera); expect(found()?.visible).toBe(false); expect(world.scene.userData.festiveLamps).toBeUndefined();
      atmosphere.dispose(); expect(found()).toBeUndefined();
    } finally { world.dispose(); setEnvironmentSettings({ celebration: 'auto', weather: 'auto' }); }
  }, 120000);
});
