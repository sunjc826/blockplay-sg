import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { setEnvironmentSettings } from './environment-settings';
import { createHalloweenLights, HALLOWEEN_LAYOUTS } from './halloween-lights';
import type { KerbedStreets } from './kerbed-streets';
import { insideFootprint } from './region-collision';
import { getRegion, type RegionId } from './regions';
import { createWorldAtmosphere } from './world-atmosphere';

const IDS = Object.keys(HALLOWEEN_LAYOUTS) as RegionId[], SHOWS = ['marina-bay', 'raffles-place', 'upper-thomson', 'yishun'];
describe('a district’s own Halloween', () => {
  it.each(IDS)('%s: hides nobody, blocks no way or road, runs through nothing and stops no shot', id => {
    const region = getRegion(id), world = region.build(), ground = region.bounds.groundHeight ?? (() => 0);
    try {
      const layout = HALLOWEEN_LAYOUTS[id], obstacles = world.obstacles.length, lights = createHalloweenLights(world.scene, layout, ground, world.obstacles), wrong: string[] = []; lights.root.updateMatrixWorld(true); world.scene.updateMatrixWorld(true);
      expect(lights.counts.lights).toBeGreaterThan(20); expect(lights.counts.lights).toBeLessThan(6000); expect(lights.counts.triangles).toBeLessThan(200000); expect(world.obstacles).toHaveLength(obstacles);
      const streets = world.scene.userData.kerbedStreets as KerbedStreets | undefined, m = new THREE.Matrix4(), p = new THREE.Vector3(), ray = new THREE.Raycaster(), from = new THREE.Vector3(), to = new THREE.Vector3(), at = (v: THREE.Vector3) => v.toArray().map(n => n.toFixed(1));
      const each = (name: string, see: (spot: THREE.Vector3, matrix: THREE.Matrix4) => void) => { let n = 0; lights.root.traverse(o => { if (o.name !== name || !(o instanceof THREE.InstancedMesh)) return; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); see(p.setFromMatrixPosition(m), m); n++; } }); return n; };
      const inWall = (x: number, z: number, r: number) => world.obstacles.find(o => x + r > o.minX && x - r < o.maxX && z + r > o.minZ && z - r < o.maxZ && (o.maxY ?? 99) > ground(x, z) + .3 && (o.minY ?? -99) < ground(x, z) + 2.4 && (!o.footprint || insideFootprint(o.footprint, x, z)));
      const open = (what: string, a: THREE.Vector3, b: THREE.Vector3) => { ray.far = a.distanceTo(b); ray.set(a, to.copy(b).sub(a).normalize()); const hit = ray.intersectObjects(world.scene.children, true)[0]; if (hit) wrong.push(`${what} through ${hit.object.name || hit.object.type} at ${at(hit.point)}`); };
      each('posts', s => { if (inWall(s.x, s.z, .1)) wrong.push(`post in a wall at ${at(s)}`); if (streets && streets.height(s.x, s.z) < -.01) wrong.push(`post in a road at ${at(s)}`); });
      const strings = each('bat-strings', (s, matrix) => { if (s.y - 2.3 - ground(s.x, s.z) < 3) wrong.push(`string low at ${at(s)}`); for (const y of [-.2, -1.2, -2]) open('string', from.set(-6, y, 0).applyMatrix4(matrix).clone(), new THREE.Vector3(6, y, 0).applyMatrix4(matrix)); });
      each('deck-strings', s => { if (s.y - .92 - ground(s.x, s.z) < 1.9) wrong.push(`deck string low at ${at(s)}`); });
      // A pumpkin on the ground comes no higher than a knee; the rest are on a garden wall or hang well overhead.
      const mesh = lights.root.getObjectByName('pumpkins') as THREE.Mesh, spot = mesh.geometry.getAttribute('spot'); expect(spot.count).toBeGreaterThan(8);
      for (let i = 0; i < spot.count; i++) { const x = spot.getX(i), y = spot.getY(i), z = spot.getZ(i), size = spot.getW(i), up = y - size * .74 - ground(x, z); if (up < .1) { if (up < -.05 || size * 1.6 > .65) wrong.push(`pumpkin of ${size.toFixed(2)} at ${up.toFixed(2)}`); if (inWall(x, z, 0)) wrong.push(`pumpkin in a wall at ${x.toFixed(1)},${z.toFixed(1)}`); if (streets && streets.height(x, z) < -.01) wrong.push(`pumpkin in a road at ${x.toFixed(1)},${z.toFixed(1)}`); } else if (Math.abs(up - 1.2) < .02) { if (!world.obstacles.some(o => Math.abs((o.maxY ?? 99) - 1.2 - ground(x, z)) < .1 && x > o.minX - .02 && x < o.maxX + .02 && z > o.minZ - .02 && z < o.maxZ + .02)) wrong.push(`pumpkin on no wall at ${x.toFixed(1)},${z.toFixed(1)}`); } else if (up < 3) wrong.push(`pumpkin in the air at ${x.toFixed(1)},${up.toFixed(1)},${z.toFixed(1)}`); }
      // The giants stand in water, or hang far overhead: nothing of theirs is where anyone can walk.
      for (const name of ['bone-giant', 'kraken', 'tower-web']) { const giant = lights.root.getObjectByName(name) as THREE.Mesh | undefined; if (!giant) continue; const g = giant.geometry.getAttribute('position'), down = new THREE.Vector3(0, -1, 0), seen = new Set<string>(); for (let i = 0; i < g.count; i += 3) { from.fromBufferAttribute(g as THREE.BufferAttribute, i).applyMatrix4(giant.matrixWorld); if (from.y < 0 || from.y > 5 || seen.size > 400) continue; const key = `${from.x.toFixed(0)},${from.z.toFixed(0)}`; if (seen.has(key)) continue; seen.add(key); ray.far = 30; ray.set(to.copy(from).setY(from.y + .5), down); const hit = ray.intersectObjects(world.scene.children, true)[0], x = from.x, z = from.z, b = region.bounds; if (hit && hit.point.y > .05 && x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) wrong.push(`${name} over ${hit.object.name || hit.object.type} at ${at(hit.point)}`); } }
      // The face lies on its wall all over.
      for (const f of layout.faces ?? []) { const out = new THREE.Vector3(Math.sin(f.yaw), 0, Math.cos(f.yaw)), side = new THREE.Vector3(out.z, 0, -out.x); for (const u of [-.48, 0, .48]) for (const v of [-.48, 0, .48]) { from.set(f.x, f.y + v * f.h, f.z).addScaledVector(side, u * f.w).addScaledVector(out, 6); ray.far = 9; ray.set(from, to.copy(out).negate()); const hit = ray.intersectObjects(world.scene.children, true)[0]; if (!hit || hit.distance < 5.98 || hit.distance > 7) wrong.push(`face ${hit ? (hit.distance - 6).toFixed(2) : 'off'} the wall at ${u},${v}`); } }
      if (id === 'upper-thomson') { expect(strings).toBeGreaterThan(4); each('house-webs', (s, matrix) => { from.set(0, 0, 1).transformDirection(matrix); ray.far = 2; ray.set(to.copy(s).addScaledVector(from, .5), from.clone().negate()); const hit = ray.intersectObjects(world.scene.children, true)[0]; if (!hit || hit.distance < .5) wrong.push(`web off its wall at ${at(s)}`); }); }
      expect([...new Set(wrong)].slice(0, 16).join('\n'), id).toBe('');
      world.scene.add(lights.root); expect(new THREE.Raycaster(new THREE.Vector3(spot.getX(0), 60, spot.getZ(0)), new THREE.Vector3(0, -1, 0)).intersectObject(lights.root, true)).toEqual([]);
      lights.dispose(); expect(world.scene.children).not.toContain(lights.root);
    } finally { world.dispose(); }
  }, 240000);
  it('is a show in four districts, and only under the blocks in the other HDB towns', () => {
    expect(IDS.filter(id => SHOWS.includes(id)).sort()).toEqual(SHOWS); for (const id of IDS.filter(id => !SHOWS.includes(id))) { expect(Object.keys(HALLOWEEN_LAYOUTS[id]).sort(), id).toEqual(['decks', 'moon']); expect(HALLOWEEN_LAYOUTS[id].decks!.length, id).toBeGreaterThan(0); }
  });
  it('keeps still, but for the candles, and has a moon only at night', () => {
    const world = getRegion('raffles-place').build(), lights = createHalloweenLights(world.scene, HALLOWEEN_LAYOUTS['raffles-place'], () => 0, world.obstacles), fog = new THREE.Fog('#000', 100, 800), moon = lights.root.getObjectByName('moon') as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
    try { const places = () => { const all: number[] = []; lights.root.updateMatrixWorld(true); lights.root.traverse(o => all.push(...o.matrixWorld.elements)); return all; }; lights.update(1, 1, false, fog); const before = places(); expect(moon.material.uniforms.dark.value).toBe(1); lights.update(50, 0, false, fog); expect(places()).toEqual(before); expect(moon.material.uniforms.dark.value).toBe(0); } finally { lights.dispose(); world.dispose(); }
  }, 120000);
  it('takes the place of the plain strings in a show, and goes up beside them in a town', () => {
    for (const [id, plain] of [['yishun', false], ['toa-payoh', true]] as const) {
      const world = getRegion(id).build(), camera = new THREE.PerspectiveCamera();
      try {
        setEnvironmentSettings({ weather: 'sunny', celebration: 'none' }); const atmosphere = createWorldAtmosphere(world.scene, getRegion(id).stamps, world.obstacles), strings = atmosphere.root.getObjectByName('plain-strings')!;
        setEnvironmentSettings({ celebration: 'halloween' }); atmosphere.update(.1, camera); expect(world.scene.getObjectByName('halloween-lights')?.visible, id).toBe(true); expect(strings.visible, id).toBe(plain);
        setEnvironmentSettings({ celebration: 'christmas' }); atmosphere.update(.1, camera); expect(world.scene.getObjectByName('halloween-lights')?.visible, id).toBe(false); atmosphere.dispose(); expect(world.scene.getObjectByName('halloween-lights')).toBeUndefined();
      } finally { world.dispose(); setEnvironmentSettings({ celebration: 'auto', weather: 'auto' }); }
    }
  }, 240000);
});
