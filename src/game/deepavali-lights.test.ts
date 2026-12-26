import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createDeepavaliLights, DEEPAVALI_LAYOUTS } from './deepavali-lights';
import { setEnvironmentSettings } from './environment-settings';
import type { KerbedStreets } from './kerbed-streets';
import { insideFootprint } from './region-collision';
import { getRegion, type RegionId } from './regions';
import { createWorldAtmosphere } from './world-atmosphere';

const IDS = Object.keys(DEEPAVALI_LAYOUTS) as RegionId[];
describe('a district’s own Deepavali', () => {
  it.each(IDS)('%s: stands clear of the roads and of what is built, hangs out of the way, and stops no shot', id => {
    const region = getRegion(id), world = region.build(), ground = region.bounds.groundHeight ?? (() => 0);
    try {
      const layout = DEEPAVALI_LAYOUTS[id], obstacles = world.obstacles.length, lights = createDeepavaliLights(world.scene, layout, ground, world.obstacles), wrong: string[] = [];
      expect(lights.counts.lights).toBeGreaterThan(30); expect(lights.counts.lights).toBeLessThan(40000); expect(lights.counts.triangles).toBeLessThan(420000); expect(world.obstacles).toHaveLength(obstacles);
      const streets = world.scene.userData.kerbedStreets as KerbedStreets | undefined, m = new THREE.Matrix4(), p = new THREE.Vector3(), ray = new THREE.Raycaster(), from = new THREE.Vector3(), to = new THREE.Vector3();
      const each = (name: string, see: (at: THREE.Vector3, matrix: THREE.Matrix4) => void) => { let n = 0; lights.root.traverse(o => { if (o.name !== name || !(o instanceof THREE.InstancedMesh)) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); see(p.setFromMatrixPosition(m), m); n++; } }); return n; };
      const foot = (what: string, x: number, z: number) => {
        const y = ground(x, z), hit = world.obstacles.find(o => x + .15 > o.minX && x - .15 < o.maxX && z + .15 > o.minZ && z - .15 < o.maxZ && (o.maxY ?? 99) > y + .3 && (o.minY ?? -99) < y + 2.4 && (!o.footprint || insideFootprint(o.footprint, x, z)));
        if (hit) wrong.push(`${what} ${x.toFixed(1)},${z.toFixed(1)} in ${[hit.minX, hit.maxX, hit.minZ, hit.maxZ].map(v => v.toFixed(1))}`); if (streets && streets.height(x, z) < -.01) wrong.push(`${what} ${x.toFixed(1)},${z.toFixed(1)} in a road`);
      };
      world.scene.updateMatrixWorld(true);
      /** Nothing of the district's between two points of a piece. */
      const open = (what: string, matrix: THREE.Matrix4, a: readonly [number, number], b: readonly [number, number]) => { from.set(a[0], a[1], 0).applyMatrix4(matrix); to.set(b[0], b[1], 0).applyMatrix4(matrix).sub(from); ray.far = to.length(); ray.set(from, to.normalize()); const hit = ray.intersectObjects(world.scene.children, true)[0]; if (hit) wrong.push(`${what} through ${hit.object.name || hit.object.type} at ${hit.point.toArray().map(n => n.toFixed(1))}`); };
      each('posts', at => foot('post', at.x, at.z)); const legs = (layout.frames?.half ?? 0) + .3;
      each('gateway', (_at, matrix) => { for (const u of [-legs - .55, -legs, legs, legs + .55]) { from.set(u, 0, 0).applyMatrix4(matrix); foot('gateway', from.x, from.z); } for (const y of [6.6, 8, 9.6]) open('gateway', matrix, [-legs, y], [legs, y]); });
      const frames = each('frames', (_at, matrix) => { for (const y of [-1.1, 0, .9]) open('frame', matrix, [-6.3, y], [6.3, y]); });
      for (const [name, under] of [['frames', 1.4], ['flowers', 2.3], ['deck-flowers', .87], ['peacocks', .75]] as const) each(name, at => { if (at.y - under - ground(at.x, at.z) < 1.9) wrong.push(`${name} low at ${at.x.toFixed(1)},${at.z.toFixed(1)}`); });
      // A kolam lies on level ground with nothing standing on it.
      const drawn = each('kolam', (at, matrix) => { const size = matrix.getMaxScaleOnAxis(); for (let i = 0; i < 17; i++) { const a = i / 8 * Math.PI * 2, r = i === 16 ? 0 : size * (i < 8 ? 1.12 : .55); ray.far = 4; ray.set(from.set(at.x + Math.cos(a) * r, at.y + 1.8, at.z + Math.sin(a) * r), to.set(0, -1, 0)); const hit = ray.intersectObjects(world.scene.children, true)[0]; if (hit && Math.abs(hit.point.y - at.y) > .06) wrong.push(`kolam at ${at.x},${at.z}: ${(hit.point.y - at.y).toFixed(2)} off the ground`); } });
      expect(drawn).toBe((layout.kolam?.length ?? 0) + (layout.decks?.length ?? 0)); if (id === 'little-india') expect(frames).toBeGreaterThan(20);
      expect([...new Set(wrong)].slice(0, 16).join('\n'), id).toBe('');
      world.scene.add(lights.root); const { x, z } = layout.kolam?.[0] ?? layout.decks![0];
      expect(new THREE.Raycaster(new THREE.Vector3(x, ground(x, z) + 30, z), new THREE.Vector3(0, -1, 0)).intersectObject(lights.root, true)).toEqual([]);
      lights.dispose(); expect(world.scene.children).not.toContain(lights.root);
    } finally { world.dispose(); }
  }, 240000);
  it('is a show in Little India, and only under the blocks in the HDB towns', () => {
    expect(IDS.filter(id => DEEPAVALI_LAYOUTS[id].frames)).toEqual(['little-india']); for (const id of IDS) if (id !== 'little-india') { expect(Object.keys(DEEPAVALI_LAYOUTS[id]), id).toEqual(['decks']); expect(DEEPAVALI_LAYOUTS[id].decks!.length, id).toBeGreaterThan(0); }
  });
  it('takes the place of the plain strings in a show, and goes up beside them in a town', () => {
    for (const [id, plain] of [['little-india', false], ['toa-payoh', true]] as const) {
      const world = getRegion(id).build(), camera = new THREE.PerspectiveCamera();
      try {
        setEnvironmentSettings({ weather: 'sunny', celebration: 'none' }); const atmosphere = createWorldAtmosphere(world.scene, getRegion(id).stamps, world.obstacles), strings = atmosphere.root.getObjectByName('plain-strings')!;
        setEnvironmentSettings({ celebration: 'deepavali' }); atmosphere.update(.1, camera); expect(world.scene.getObjectByName('deepavali-lights')?.visible, id).toBe(true); expect(strings.visible, id).toBe(plain); expect(world.scene.userData.festiveLamps.length).toBeGreaterThan(0);
        setEnvironmentSettings({ celebration: 'christmas' }); atmosphere.update(.1, camera); expect(world.scene.getObjectByName('deepavali-lights')?.visible, id).toBe(false);
        atmosphere.dispose(); expect(world.scene.getObjectByName('deepavali-lights')).toBeUndefined();
      } finally { world.dispose(); setEnvironmentSettings({ celebration: 'auto', weather: 'auto' }); }
    }
  }, 240000);
});
