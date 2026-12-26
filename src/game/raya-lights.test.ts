import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { setEnvironmentSettings } from './environment-settings';
import type { KerbedStreets } from './kerbed-streets';
import { createRayaLights, RAYA_LAYOUTS } from './raya-lights';
import { insideFootprint } from './region-collision';
import { getRegion, type RegionId } from './regions';
import { createWorldAtmosphere } from './world-atmosphere';

const IDS = Object.keys(RAYA_LAYOUTS) as RegionId[];
describe('a district’s own Hari Raya', () => {
  it.each(IDS)('%s: stands clear of the roads and of what is built, hangs out of the way, and stops no shot', id => {
    const region = getRegion(id), world = region.build(), ground = region.bounds.groundHeight ?? (() => 0);
    try {
      const layout = RAYA_LAYOUTS[id], obstacles = world.obstacles.length, lights = createRayaLights(world.scene, layout, ground, world.obstacles), wrong: string[] = []; world.scene.add(lights.root);
      expect(lights.counts.lights).toBeGreaterThan(80); expect(lights.counts.lights).toBeLessThan(40000); expect(lights.counts.triangles).toBeLessThan(260000); expect(world.obstacles).toHaveLength(obstacles);
      const streets = world.scene.userData.kerbedStreets as KerbedStreets | undefined, m = new THREE.Matrix4(), p = new THREE.Vector3();
      for (const run of layout.garlands ?? []) if (!streets?.streets.some(s => s.id === run.street)) wrong.push(`no street ${run.street}`);
      const clear = (what: string, x: number, z: number, r = .1) => {
        const y = ground(x, z), hit = world.obstacles.find(o => x + r > o.minX && x - r < o.maxX && z + r > o.minZ && z - r < o.maxZ && (o.maxY ?? 99) > y + .3 && (o.minY ?? -99) < y + 2.4 && (!o.footprint || insideFootprint(o.footprint, x, z)));
        if (hit) wrong.push(`${what} ${x.toFixed(1)},${z.toFixed(1)} in ${[hit.minX, hit.maxX, hit.minZ, hit.maxZ].map(v => v.toFixed(1))}`);
        if (streets && streets.height(x, z) < -.01) wrong.push(`${what} ${x.toFixed(1)},${z.toFixed(1)} in a road`);
      };
      const each = (name: string, see: (at: THREE.Vector3) => void) => lights.root.traverse(o => { if (o.name !== name || !(o instanceof THREE.InstancedMesh)) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); see(p.setFromMatrixPosition(m)); } });
      for (const name of ['posts', 'poles']) each(name, at => clear(name, at.x, at.z));
      if (layout.crescent) for (const side of [-1, 1]) clear('crescent', layout.crescent.x + Math.cos(layout.crescent.yaw) * side, layout.crescent.z - Math.sin(layout.crescent.yaw) * side);
      for (const { x, z, yaw } of layout.pelita ?? []) for (const a of [-1.2, 0, 1.2]) clear('pelita', x + Math.cos(yaw) * a, z - Math.sin(yaw) * a);
      // Whatever hangs does so over a player's head.
      for (const [name, under] of [['ketupat', 1], ['lanterns', .6], ['ribbon', .42]] as const) each(name, at => { if (at.y - under - ground(at.x, at.z) < 1.9) wrong.push(`${name} low at ${at.x.toFixed(1)},${at.z.toFixed(1)}`); });
      expect(wrong.join('\n'), id).toBe('');
      world.scene.updateMatrixWorld(true); const [x, z] = layout.crescent ? [layout.crescent.x, layout.crescent.z] : layout.canopies ? layout.canopies[0].from : [layout.decks![0].x, layout.decks![0].z];
      expect(new THREE.Raycaster(new THREE.Vector3(x, ground(x, z) + 30, z), new THREE.Vector3(0, -1, 0)).intersectObject(lights.root, true)).toEqual([]);
      lights.dispose(); expect(world.scene.children).not.toContain(lights.root);
    } finally { world.dispose(); }
  }, 120000);
  it('is a show in Geylang Serai and Kampong Glam, and only under the blocks in the HDB towns', () => {
    const shows = IDS.filter(id => RAYA_LAYOUTS[id].garlands || RAYA_LAYOUTS[id].canopies); expect(shows.sort()).toEqual(['geylang', 'kampong-glam']);
    for (const id of IDS.filter(id => !shows.includes(id))) { expect(Object.keys(RAYA_LAYOUTS[id]), id).toEqual(['decks']); expect(RAYA_LAYOUTS[id].decks!.length, id).toBeGreaterThan(0); }
  });
  it('takes the place of the plain strings in a show, and goes up beside them in a town', () => {
    for (const [id, plain] of [['geylang', false], ['toa-payoh', true]] as const) {
      const world = getRegion(id).build(), camera = new THREE.PerspectiveCamera();
      try {
        setEnvironmentSettings({ weather: 'sunny', celebration: 'none' }); const atmosphere = createWorldAtmosphere(world.scene, getRegion(id).stamps, world.obstacles), strings = atmosphere.root.getObjectByName('plain-strings')!;
        setEnvironmentSettings({ celebration: 'hari-raya' }); atmosphere.update(.1, camera); expect(world.scene.getObjectByName('raya-lights')?.visible, id).toBe(true); expect(strings.visible, id).toBe(plain); expect(world.scene.userData.festiveLamps.length).toBeGreaterThan(0);
        setEnvironmentSettings({ celebration: 'lunar-new-year' }); atmosphere.update(.1, camera); expect(world.scene.getObjectByName('raya-lights')?.visible, id).toBe(false); expect(world.scene.getObjectByName('lunar-lights')?.visible, id).toBe(true);
        atmosphere.dispose(); expect(world.scene.getObjectByName('raya-lights')).toBeUndefined();
      } finally { world.dispose(); setEnvironmentSettings({ celebration: 'auto', weather: 'auto' }); }
    }
  }, 120000);
});
