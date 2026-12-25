import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BED_DEPTH, BED_LIGHT, bedLightSteps, unpackBedPattern } from './bed-light';
import { takeAllSteps } from './district-standby';
import { REGIONS } from './regions';
import { createDistrictWater, isWaterObject, waterSurfaceLevel } from './water';
import { withWaterBeds } from './water-beds';
import type { RegionWorld } from './regions';

const pattern = unpackBedPattern(gunzipSync(readFileSync(new URL('./water-pattern.bin', import.meta.url))));

describe('the stored light', () => {
  const { size: n, frames, mean } = BED_LIGHT, step = (a: (i: number) => number, b: (i: number) => number, count: number) => { let sum = 0; for (let i = 0; i < count; i++) sum += Math.abs(pattern[a(i)] - pattern[b(i)]); return sum / count; };
  it('gathers light and makes none: every picture is as bright as still water', () => {
    for (let f = 0; f < frames; f++) { let sum = 0; for (let i = 0; i < n * n; i++) sum += pattern[f * n * n + i]; expect(Math.abs(sum / (n * n) - mean)).toBeLessThan(1.5); }
    expect(pattern.reduce((most, v) => Math.max(most, v), 0)).toBeGreaterThan(mean * 3);
  });
  it('joins up at its edges and at the end of its loop', () => {
    const inside = step(i => i * n + 100, i => i * n + 101, n * frames), edge = step(i => i * n + n - 1, i => i * n, n * frames);
    expect(edge).toBeLessThan(inside * 1.5);
    const next = step(i => 10 * n * n + i, i => 11 * n * n + i, n * n), round = step(i => (frames - 1) * n * n + i, i => i, n * n);
    expect(round).toBeLessThan(next * 1.5);
  });
});

/** A pond in a lawn, over ground the district carved: a basin, the lawn, and a hollow in the lawn as low as the pond's floor. */
function pond() {
  const scene = new THREE.Scene(), water = createDistrictWater('#4f8ea6', { sun: new THREE.Vector3(0, 1, 0), background: '#88aacc' }); water.userData.modelledBed = true;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), water); sheet.position.y = -.1; scene.add(sheet);
  const ground = new THREE.PlaneGeometry(80, 80, 40, 40).rotateX(-Math.PI / 2), at = ground.getAttribute('position');
  for (let i = 0; i < at.count; i++) { const x = at.getX(i), z = at.getZ(i); at.setY(i, Math.max(Math.abs(x), Math.abs(z)) < 9 || x > 24 && x < 30 ? -1.1 : 0); }
  const material = new THREE.MeshStandardMaterial(), lawn = new THREE.Mesh(ground, material); lawn.userData.terrain = true; lawn.userData.waterBed = -.1; scene.add(lawn);
  const hill = new THREE.Mesh(new THREE.BoxGeometry(), material); hill.position.set(35, 0, 35); scene.add(hill);
  const world = takeAllSteps(bedLightSteps(withWaterBeds({ scene, obstacles: [], dispose() {} } as unknown as RegionWorld)));
  return { world, lawn, hill, material };
}

describe('beds that take it', () => {
  it('knows how deep the water is over carved ground, and leaves a dry hollow and a hill alone', () => {
    const { lawn, hill } = pond(), at = lawn.geometry.getAttribute('position'), depth = lawn.geometry.getAttribute(BED_DEPTH);
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), z = at.getZ(i);
      if (Math.max(Math.abs(x), Math.abs(z)) < 9) expect(depth.getX(i)).toBeCloseTo(1);
      else expect(depth.getX(i)).toBeLessThanOrEqual(0);
    }
    expect([...hill.geometry.getAttribute(BED_DEPTH).array].every(v => v === 0)).toBe(true);
  });
  it('changes the material once and puts it back', () => {
    const { world, material } = pond(), shader = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <lights_fragment_end>' };
    material.onBeforeCompile(shader as never, null as never);
    expect(shader.fragmentShader.match(/uniform highp sampler2DArray bedPattern/g)).toHaveLength(1); expect(shader.uniforms).toHaveProperty('bedTime');
    expect(material.customProgramCacheKey()).toContain('bed-light');
    world.dispose(); expect(material.customProgramCacheKey()).not.toContain('bed-light');
  });
});

/** Square metres of an open sheet, near enough to see, turned to its bed. A slab's own underside is matched by its top, and is not that. */
function facingDown(water: THREE.Mesh) {
  const at = water.geometry.getAttribute('position'), index = water.geometry.index, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let up = 0, down = 0;
  for (let i = 0; i < (index?.count ?? at.count); i += 3) {
    [a, b, c].forEach((v, n) => v.fromBufferAttribute(at, index ? index.getX(i + n) : i + n).applyMatrix4(water.matrixWorld));
    if (Math.max(Math.abs(a.x), Math.abs(a.z)) > 500 || Math.max(Math.abs(b.x), Math.abs(b.z)) > 500) continue;
    const y = b.sub(a).cross(c.sub(a)).y / 2; if (y > 0) up += y; else down -= y;
  }
  return Math.abs(up - down) < 1 ? 0 : down;
}

it('every district lights the floor of the water that is deep enough to show it', () => {
  for (const region of REGIONS) {
    const world = region.build(); world.scene.updateMatrixWorld(true);
    const solid: THREE.Mesh[] = [], waters: THREE.Mesh[] = [];
    world.scene.traverse(o => { if (!(o instanceof THREE.Mesh) || !o.visible) return; if (isWaterObject(o)) waters.push(o); else if (!Array.isArray(o.material) && !o.material.transparent) solid.push(o); });
    for (const bank of solid) if (/-banks$/.test(bank.name)) {
      const normal = bank.geometry.getAttribute('normal'); let down = 0; for (let i = 0; i < normal.count; i++) if (normal.getY(i) < 0) down++;
      expect(down / normal.count, `${region.id}: ${bank.name} is lit from below`).toBeLessThan(.05);
    }
    const ray = new THREE.Raycaster(); ray.far = 2.2; let tried = 0; const dark = new Map<string, number>(), hits: THREE.Intersection[] = [];
    for (const water of waters) {
      const m = water.material as THREE.ShaderMaterial; if (!m.transparent || !m.uniforms?.uCausticLight || m.uniforms.uFalls.value) continue;
      if (!(water instanceof THREE.InstancedMesh)) expect(facingDown(water), `${region.id}: ${water.name} has water that faces down, which nobody sees`).toBeLessThan(1);
      const { faces: f, height } = waterSurfaceLevel(water), count = f.length / 6;
      for (let i = 0; i < count; i += Math.max(1, Math.ceil(count / 40))) {
        const k = i * 6; ray.set(new THREE.Vector3((f[k] + f[k + 2] + f[k + 4]) / 3, height - .01, (f[k + 1] + f[k + 3] + f[k + 5]) / 3), new THREE.Vector3(0, -1, 0));
        hits.length = 0; for (const s of solid) if (s.name === 'water-bed') THREE.Mesh.prototype.raycast.call(s, ray, hits); else s.raycast(ray, hits);
        const first = hits.sort((a, b) => a.distance - b.distance)[0]; 
        // A hand's depth shows nothing. The Rain Vortex's stepped basin is one, and a waterfall lands in it.
        if (!first || first.distance < .35) continue;
        tried++; if (typeof first.object.userData.waterBed !== 'number' || !(first.object as THREE.Mesh).geometry.hasAttribute(BED_DEPTH)) { const name = `${first.object.name || first.object.type} at ${first.distance.toFixed(1)}`; dark.set(name, (dark.get(name) ?? 0) + 1); }
      }
    }
    const missed = [...dark.values()].reduce((sum, n) => sum + n, 0);
    expect(missed, `${region.id}: ${JSON.stringify([...dark])} of ${tried}`).toBeLessThanOrEqual(tried * .1);
    world.dispose();
  }
}, 900_000);
