import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { setEnvironmentSettings } from './environment-settings';
import type { KerbedStreets } from './kerbed-streets';
import { createLunarLights, LUNAR_LAYOUTS } from './lunar-lights';
import { getRegion, REGION_IDS, type RegionId } from './regions';
import { createWorldAtmosphere } from './world-atmosphere';

describe('a district’s own Lunar New Year light-up', () => {
  it.each(Object.keys(LUNAR_LAYOUTS))('%s: stands clear of the roads and of what is built, and stops no shot', id => {
    expect(REGION_IDS).toContain(id);
    const region = getRegion(id as RegionId), world = region.build(), ground = region.bounds.groundHeight ?? (() => 0);
    try {
      const layout = LUNAR_LAYOUTS[id], obstacles = world.obstacles.length, lights = createLunarLights(world.scene, layout, ground, world.obstacles); world.scene.add(lights.root);
      expect(lights.counts.lights).toBeGreaterThan(1000); expect(lights.counts.lights).toBeLessThan(40000); expect(lights.counts.triangles).toBeLessThan(260000);
      expect(world.obstacles).toHaveLength(obstacles); expect(lights.lamps.length).toBeGreaterThan(20);
      const streets = world.scene.userData.kerbedStreets as KerbedStreets, m = new THREE.Matrix4(), p = new THREE.Vector3();
      for (const run of layout.streets) expect(streets.streets.some(s => s.id === run.street), run.street).toBe(true);
      const posts = lights.root.getObjectByName('posts') as THREE.InstancedMesh; expect(posts.count).toBeGreaterThan(20);
      for (let i = 0; i < posts.count; i++) { posts.getMatrixAt(i, m); p.setFromMatrixPosition(m); expect(streets.height(p.x, p.z), `post ${p.x.toFixed(1)},${p.z.toFixed(1)} in a road`).toBeGreaterThan(-.01); }
      // The lanterns that hang there all year are lit where they hang.
      expect((lights.root.getObjectByName('hung-lanterns') as THREE.InstancedMesh).count).toBe(world.scene.userData.lanterns.length);
      // The animal has the ground under it to itself, whichever way it is turned.
      const { x, z } = layout.animal, r = 3.9;
      expect(world.obstacles.filter(o => x + r > o.minX && x - r < o.maxX && z + r > o.minZ && z - r < o.maxZ && (o.maxY ?? 99) > ground(x, z) + .3)).toEqual([]);
      world.scene.updateMatrixWorld(true); expect(new THREE.Raycaster(new THREE.Vector3(x - 20, 4.8, z), new THREE.Vector3(1, 0, 0)).intersectObject(lights.root, true)).toEqual([]);
      lights.dispose(); expect(world.scene.children).not.toContain(lights.root);
    } finally { world.dispose(); }
  }, 120000);
  it('goes up for Lunar New Year, gives way to Christmas and comes down with the district', () => {
    const world = getRegion('chinatown').build(), camera = new THREE.PerspectiveCamera(), found = (name: string) => world.scene.getObjectByName(name);
    try {
      setEnvironmentSettings({ weather: 'sunny', celebration: 'none' });
      const atmosphere = createWorldAtmosphere(world.scene, getRegion('chinatown').stamps, world.obstacles);
      atmosphere.update(.1, camera); expect(found('lunar-lights')).toBeUndefined(); expect(world.scene.userData.festiveLamps).toBeUndefined();
      setEnvironmentSettings({ celebration: 'lunar-new-year' }); atmosphere.update(.1, camera); expect(found('lunar-lights')?.visible).toBe(true); const lamps = world.scene.userData.festiveLamps; expect(lamps.length).toBeGreaterThan(20);
      setEnvironmentSettings({ celebration: 'christmas' }); atmosphere.update(.1, camera); expect(found('lunar-lights')?.visible).toBe(false); expect(found('christmas-lights')?.visible).toBe(true); expect(world.scene.userData.festiveLamps).not.toBe(lamps);
      setEnvironmentSettings({ celebration: 'national-day' }); atmosphere.update(.1, camera); expect(found('christmas-lights')?.visible).toBe(false); expect(world.scene.userData.festiveLamps).toBeUndefined();
      atmosphere.dispose(); expect(found('lunar-lights')).toBeUndefined();
    } finally { world.dispose(); setEnvironmentSettings({ celebration: 'auto', weather: 'auto' }); }
  }, 120000);
});
