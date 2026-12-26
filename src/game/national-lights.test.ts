import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { setEnvironmentSettings } from './environment-settings';
import type { KerbedStreets } from './kerbed-streets';
import { createNationalLights, NATIONAL_LAYOUTS } from './national-lights';
import { flag, RED, WHITE } from './national-pieces';
import { insideFootprint } from './region-collision';
import { getRegion, type RegionId } from './regions';
import { createWorldAtmosphere } from './world-atmosphere';

const IDS = Object.keys(NATIONAL_LAYOUTS) as RegionId[], TOWNS = ['toa-payoh', 'bishan', 'woodlands', 'jurong-lake', 'punggol', 'yishun', 'tampines', 'queenstown'];
describe('the flag', () => {
  it('is three by two, red over white, with the crescent and stars at the top left as it is seen', () => {
    const g = flag(3).geometry(), p = g.getAttribute('position'), c = g.getAttribute('color'), box = new THREE.Box3().setFromBufferAttribute(p as THREE.BufferAttribute), size = box.getSize(new THREE.Vector3());
    expect(size.x).toBeCloseTo(3, 5); expect(size.y).toBeCloseTo(2, 5); expect(size.z).toBeLessThan(.02);
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), at = (x: number, y: number) => { const hit = new THREE.Raycaster(new THREE.Vector3(x, y, 1), new THREE.Vector3(0, 0, -1)).intersectObject(mesh)[0]; return new THREE.Color(c.getX(hit.face!.a), c.getY(hit.face!.a), c.getZ(hit.face!.a)).getHexString(); };
    const red = new THREE.Color(RED).getHexString(), white = new THREE.Color(WHITE).getHexString(), u = 3 / 54, spot = (x: number, y: number) => at((x - 27) * u, (18 - y) * u);
    expect([spot(40, 9), spot(40, 27), spot(5.5, 27), spot(5.5, 9), spot(15.03, 5.5), spot(15.03, 9), spot(20.5, 9), spot(2, 2)]).toEqual([red, white, white, white, white, red, red, red]);
  });
});
describe('a district’s own National Day', () => {
  it.each(IDS)('%s: stands clear of the roads and of what is built, hangs out of the way, and stops no shot', id => {
    const region = getRegion(id), world = region.build(), ground = region.bounds.groundHeight ?? (() => 0);
    try {
      const layout = NATIONAL_LAYOUTS[id], obstacles = world.obstacles.length, lights = createNationalLights(world.scene, layout, ground, world.obstacles), wrong: string[] = [];
      expect(lights.counts.lights).toBeGreaterThan(80); expect(lights.counts.lights).toBeLessThan(40000); expect(lights.counts.triangles).toBeLessThan(260000); expect(world.obstacles).toHaveLength(obstacles);
      const streets = world.scene.userData.kerbedStreets as KerbedStreets | undefined, m = new THREE.Matrix4(), p = new THREE.Vector3();
      for (const run of layout.streets ?? []) if (!streets?.streets.some(s => s.id === run.street)) wrong.push(`no street ${run.street}`);
      const each = (name: string, see: (at: THREE.Vector3, matrix: THREE.Matrix4) => void) => { let n = 0; lights.root.traverse(o => { if (o.name !== name || !(o instanceof THREE.InstancedMesh)) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); see(p.setFromMatrixPosition(m), m); n++; } }); return n; };
      for (const name of ['posts', 'towers']) each(name, ({ x, z }) => {
        const y = ground(x, z), hit = world.obstacles.find(o => x + .3 > o.minX && x - .3 < o.maxX && z + .3 > o.minZ && z - .3 < o.maxZ && (o.maxY ?? 99) > y + .3 && (o.minY ?? -99) < y + 2.4 && (!o.footprint || insideFootprint(o.footprint, x, z)));
        if (hit) wrong.push(`${name} ${x.toFixed(1)},${z.toFixed(1)} in ${[hit.minX, hit.maxX, hit.minZ, hit.maxZ].map(v => v.toFixed(1))}`); if (streets && streets.height(x, z) < -.01) wrong.push(`${name} ${x.toFixed(1)},${z.toFixed(1)} in a road`);
      });
      each('balls', (at, matrix) => { if (at.y - .6 * matrix.getMaxScaleOnAxis() - ground(at.x, at.z) < 1.9) wrong.push(`ball low at ${at.x.toFixed(1)},${at.z.toFixed(1)}`); });
      for (const [name, under] of [['deck-bunting', .44], ['bunting', 1.2], ['banners', 1.3], ['swags', 1.6]] as const) each(name, at => { if (at.y - under - ground(at.x, at.z) < 1.9) wrong.push(`${name} low at ${at.x.toFixed(1)},${at.z.toFixed(1)}`); });
      // A flag lies flat against a wall, whole: something solid close behind its middle and corners, and nothing on top of it.
      world.scene.updateMatrixWorld(true); const ray = new THREE.Raycaster(), out = new THREE.Vector3(), from = new THREE.Vector3(); let looked = 0;
      const flags = each('flags', (at, matrix) => {
        if (looked++ % 5) return;
        out.set(0, 0, 1).transformDirection(matrix);
        for (const [u, v] of [[0, 0], [-.7, -.45], [.7, .45]]) { ray.set(from.set(u, v, .3).applyMatrix4(matrix), out.clone().negate()); ray.far = .6; const hit = ray.intersectObjects(world.scene.children, true).find(h => !/tree|foliage/i.test(h.object.name)); if (!hit) wrong.push(`flag off the wall at ${at.toArray().map(n => n.toFixed(1))}`); else if (hit.distance < .295) wrong.push(`flag behind something at ${at.toArray().map(n => n.toFixed(1))} by ${hit.distance.toFixed(2)}`); }
      });
      // The rings float on open water: no jetty, bank or bridge in them, and none of the bay show's fountains.
      for (const [x, z] of layout.rings?.at ?? []) for (let i = 0; i < 48; i++) for (const r of [.5, 1.08]) {
        const a = i / 48 * Math.PI * 2, px = x + Math.cos(a) * layout.rings!.radius * r, pz = z + Math.sin(a) * layout.rings!.radius * r; ray.set(from.set(px, 5, pz), out.set(0, -1, 0)); ray.far = 20;
        const hit = ray.intersectObjects(world.scene.children, true)[0]; if (!hit || hit.point.y > -.1) wrong.push(`ring over something at ${px.toFixed(1)},${pz.toFixed(1)}`); if (Math.abs(pz - 12) < 2) wrong.push('ring over the fountains');
      }
      if (TOWNS.includes(id)) { expect(flags, id).toBeGreaterThan(40); expect(flags, id).toBeLessThan(1500); }
      expect(wrong.slice(0, 12).join('\n'), id).toBe('');
      world.scene.add(lights.root); const [x, z] = layout.hall ? [layout.hall.x, layout.hall.z] : [layout.decks![0].x, layout.decks![0].z];
      expect(new THREE.Raycaster(new THREE.Vector3(x, ground(x, z) + 30, z), new THREE.Vector3(0, -1, 0)).intersectObject(lights.root, true)).toEqual([]);
      lights.dispose(); expect(world.scene.children).not.toContain(lights.root);
    } finally { world.dispose(); }
  }, 240000);
  it('is a show at Marina Bay, and flags and decorated decks in the eight HDB towns', () => {
    expect([...IDS].sort()).toEqual(['marina-bay', ...TOWNS].sort()); for (const id of TOWNS) { expect(Object.keys(NATIONAL_LAYOUTS[id]), id).toEqual(['fronts', 'decks']); expect(NATIONAL_LAYOUTS[id].decks!.length, id).toBeGreaterThan(0); }
  });
  it('puts up no flag in the months it may not', () => {
    const world = getRegion('toa-payoh').build(), corners = (national: boolean) => { const lights = createNationalLights(world.scene, NATIONAL_LAYOUTS['toa-payoh'], () => 0, world.obstacles, national), mesh = lights.root.getObjectByName('flags') as THREE.InstancedMesh, made = { count: mesh.count, points: mesh.geometry.getAttribute('position').count }; lights.dispose(); return made; };
    try { const flags = corners(true), fans = corners(false), piece = flag(1.5).geometry().getAttribute('position').count; expect(flags.points).toBe(piece); expect(fans.points).not.toBe(piece); expect(fans.count).toBe(flags.count); } finally { world.dispose(); }
  }, 120000);
  it('sends up shells after dark for National Day and New Year, in any district, unless effects are reduced', () => {
    for (const id of ['marina-bay', 'tuas'] as const) {
      const world = getRegion(id).build(), camera = new THREE.PerspectiveCamera();
      try {
        setEnvironmentSettings({ weather: 'sunny', celebration: 'christmas', timeOfDay: 'night' }); const atmosphere = createWorldAtmosphere(world.scene, getRegion(id).stamps, world.obstacles), shells = () => !!atmosphere.root.getObjectByName('fireworks')?.visible; atmosphere.update(.1, camera); expect(shells(), id).toBe(false);
        for (const celebration of ['national-day', 'new-year'] as const) { setEnvironmentSettings({ celebration, reducedEffects: false }); atmosphere.update(.1, camera); expect(shells(), `${id} ${celebration}`).toBe(true); setEnvironmentSettings({ reducedEffects: true }); atmosphere.update(.1, camera); expect(shells(), id).toBe(false); }
        setEnvironmentSettings({ celebration: 'national-day', reducedEffects: false, timeOfDay: 'noon' }); for (let i = 0; i < 40; i++) atmosphere.update(1, camera); expect(shells(), id).toBe(false); expect(!!world.scene.getObjectByName('national-lights')?.visible, id).toBe(id === 'marina-bay');
        atmosphere.dispose(); expect(world.scene.getObjectByName('fireworks')).toBeUndefined();
      } finally { world.dispose(); setEnvironmentSettings({ celebration: 'auto', weather: 'auto', timeOfDay: 'auto', reducedEffects: false }); }
    }
  }, 120000);
});
