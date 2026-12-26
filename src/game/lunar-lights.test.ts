import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { setEnvironmentSettings } from './environment-settings';
import type { KerbedStreets } from './kerbed-streets';
import { LUNAR_ANIMALS, zodiacOf } from './lunar-animals';
import { LUNAR_LAYOUTS } from './lunar-layouts';
import { createLunarLights } from './lunar-lights';
import { insideFootprint } from './region-collision';
import { getRegion, REGION_IDS, type RegionId } from './regions';
import { createWorldAtmosphere } from './world-atmosphere';

describe('a district’s own Lunar New Year', () => {
  it('is every district’s', () => { expect(Object.keys(LUNAR_LAYOUTS).sort()).toEqual([...REGION_IDS].sort()); });
  it.each(REGION_IDS)('%s: stands clear of the roads and of what is built, and stops no shot', id => {
    const region = getRegion(id as RegionId), world = region.build(), ground = region.bounds.groundHeight ?? (() => 0);
    try {
      const layout = LUNAR_LAYOUTS[id], obstacles = world.obstacles.length, lights = createLunarLights(world.scene, layout, ground, world.obstacles, 2027); world.scene.add(lights.root);
      expect(lights.counts.lights).toBeGreaterThan(5); expect(lights.counts.lights).toBeLessThan(40000); expect(lights.counts.triangles).toBeLessThan(260000);
      expect(world.obstacles).toHaveLength(obstacles);
      const streets = world.scene.userData.kerbedStreets as KerbedStreets | undefined, wrong: string[] = [];
      for (const run of [...layout.streets ?? [], ...layout.fronts ?? []]) if (!streets?.streets.some(s => s.id === run.street)) wrong.push(`no street ${run.street}`);
      /** Nothing solid within `r` of a foot, and no road under it. */
      const clear = (what: string, x: number, z: number, r = .1) => {
        const y = ground(x, z), hit = world.obstacles.find(o => x + r > o.minX && x - r < o.maxX && z + r > o.minZ && z - r < o.maxZ && (o.maxY ?? 99) > y + .3 && (o.minY ?? -99) < y + 2.4 && (!o.footprint || insideFootprint(o.footprint, x, z)));
        if (hit) wrong.push(`${what} ${x.toFixed(1)},${z.toFixed(1)} in ${[hit.minX, hit.maxX, hit.minZ, hit.maxZ].map(v => v.toFixed(1))}`);
        if (streets && streets.height(x, z) < -.01) wrong.push(`${what} ${x.toFixed(1)},${z.toFixed(1)} in a road`);
      };
      const turned = (x: number, z: number, yaw: number, a: number, b: number) => [x + Math.cos(yaw) * a + Math.sin(yaw) * b, z - Math.sin(yaw) * a + Math.cos(yaw) * b] as const;
      for (const { x, z, yaw, size } of layout.animals ?? []) for (const a of [-4, -2, 0, 2, 3.5]) for (const b of [-1.6, 0, 1.6]) clear('animal', ...turned(x, z, yaw, a * size, b * size));
      if (layout.lion) for (const a of [-3.5, -1.5, 0, 1.5, 3.5]) for (const b of [-.5, .5]) clear('lion', ...turned(layout.lion.x, layout.lion.z, layout.lion.yaw, a, b));
      for (const { x, z, yaw, size = 1 } of layout.words ?? []) for (const a of [-1.7, -.7, .7, 1.7]) clear('word', ...turned(x, z, yaw, a * size, 0));
      for (const { x, z } of layout.towers ?? []) clear('tower', x, z, .5);
      for (const [x, z] of layout.blossoms ?? []) clear('blossom', x, z, .3);
      for (const [x, z] of layout.oranges ?? []) clear('oranges', x, z, .3);
      for (const name of ['posts', 'columns']) { const posts = lights.root.getObjectByName(name) as THREE.InstancedMesh | undefined, m = new THREE.Matrix4(), p = new THREE.Vector3(); for (let i = 0; i < (posts?.count ?? 0); i++) { posts!.getMatrixAt(i, m); p.setFromMatrixPosition(m); clear(name, p.x, p.z); } }
      // The water is a collider too, which a lotus is meant to be in.
      for (const [x, z] of layout.lotus?.at ?? []) if (world.obstacles.some(o => !o.water && (o.maxY ?? 99) > .5 && x + 2 > o.minX && x - 2 < o.maxX && z + 2 > o.minZ && z - 2 < o.maxZ && (o.maxY ?? 99) > layout.lotus!.y && (o.minY ?? -99) < layout.lotus!.y + 1 && (!o.footprint || insideFootprint(o.footprint, x, z)))) wrong.push(`lotus ${x},${z}`);
      const swags = lights.root.getObjectByName('swags') as THREE.InstancedMesh | undefined; if (layout.fronts && (swags?.count ?? 0) < layout.fronts.length * 3) wrong.push(`only ${swags?.count ?? 0} shopfronts`);
      expect(wrong.join('\n'), id).toBe('');
      // The lanterns a street has all year are lit where they hang.
      expect((lights.root.getObjectByName('hung-lanterns') as THREE.InstancedMesh | undefined)?.count).toBe(world.scene.userData.lanterns?.length);
      world.scene.updateMatrixWorld(true); for (const { x, z } of layout.animals ?? []) expect(new THREE.Raycaster(new THREE.Vector3(x - 20, ground(x, z) + 2, z), new THREE.Vector3(1, 0, 0)).intersectObject(lights.root, true)).toEqual([]);
      lights.dispose(); expect(world.scene.children).not.toContain(lights.root);
    } finally { world.dispose(); }
  }, 120000);
  it('has the year’s own animal, and a tower of lanterns in a year whose animal is not made', () => {
    expect([2024, 2026, 2027, 2028, 2031, 2032].map(zodiacOf)).toEqual(['dragon', 'horse', 'goat', 'monkey', 'pig', 'rat']);
    const names = (year: number) => { const lights = createLunarLights(new THREE.Scene(), LUNAR_LAYOUTS.chinatown, () => 0, [], year), out = lights.root.children.map(o => o.name); lights.dispose(); return out; };
    const unmade = [2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035, 2036, 2037, 2038].find(y => !LUNAR_ANIMALS[zodiacOf(y)]);
    expect(names(2027)).toContain('animal'); expect(names(2027)).not.toContain('year-tower'); if (unmade) { expect(names(unmade)).toContain('year-tower'); expect(names(unmade)).not.toContain('animal'); }
  });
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
