import * as THREE from 'three';
import type { SceneKit } from './scene-kit';
import { bedMaterial } from './water-scenery';

/** Rings along a koi, and corners round each. */
const RINGS = 11, ROUND = 6, FIN = 3;
/** Metres past which nobody can make out that they swim. */
const SEEN = 45;
/** How far the fin on a koi's back stands over its middle, to its length: the least it swims under the surface. */
const BACK = .19;
const LOOKS = [['#f4efe6', '#e2561c'], ['#e8641e', '#e8641e'], ['#f6f1e8', '#d9401a'], ['#e9b23a', '#e9b23a'], ['#efe9df', '#2a2a2c']].map(pair => pair.map(c => new THREE.Color(c)));

export interface KoiPond { x: number; z: number; surface: number; /** Half its width and depth, to where the fish turn. */ rx: number; rz: number; /** How deep the water is there. */ depth(x: number, z: number): number }

/**
 * Koi going round a pond near the surface. All of them are one mesh, posed on the processor and in the beds' own kind of
 * material, so they cost one draw and no shader. They are only moved when somebody near enough to see had them in view.
 */
export function createKoi(kit: Pick<SceneKit, 'mat' | 'geo' | 'scene'>, pond: KoiPond, count: number, seed = 1) {
  let state = seed * 104729 % 2147483647 || 1; const random = () => (state = state * 16807 % 2147483647) / 2147483647;
  const fish = Array.from({ length: count }, (_, i) => ({
    out: .25 + Math.sqrt(random()) * .75, turn: (random() < .5 ? -1 : 1) * (.09 + random() * .1), from: random() * Math.PI * 2, under: .03 + random() ** 1.8 * .3, long: .5 + random() * .32, look: LOOKS[i % LOOKS.length], wave: random() * 90,
  }));
  const each = RINGS * ROUND + FIN * 5, positions = new Float32Array(count * each * 3), colors = new Float32Array(count * each * 3), indices: number[] = [];
  // The marks lie over the back and stop short of the belly.
  fish.forEach((f, n) => {
    const from = n * each, tint = (i: number, c: THREE.Color, by = 1) => colors.set([c.r * by, c.g * by, c.b * by], (from + i) * 3);
    for (let ring = 0; ring < RINGS; ring++) for (let j = 0; j < ROUND; j++) {
      const up = Math.sin(j / ROUND * Math.PI * 2), mark = up > -.3 && Math.sin(ring * .9 + f.wave) + .6 * Math.sin(ring * .4 + j * 1.3 + f.wave * 3) > .15;
      tint(ring * ROUND + j, f.look[mark ? 1 : 0], up < -.3 ? .8 : 1);
      if (ring < RINGS - 1) { const a = from + ring * ROUND + j, b = from + ring * ROUND + (j + 1) % ROUND; indices.push(a, b, b + ROUND, a, b + ROUND, a + ROUND); }
    }
    for (let fin = 0; fin < 5; fin++) { const a = RINGS * ROUND + fin * FIN; for (let k = 0; k < FIN; k++) tint(a + k, f.look[fin === 4 ? 1 : 0], k === 2 ? 1.05 : .9); indices.push(from + a, from + a + 1, from + a + 2); }
  });
  const geometry = kit.geo(new THREE.BufferGeometry()), position = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', position); geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3)); geometry.setIndex(indices);

  function pose(time: number) {
    fish.forEach((f, n) => {
      const start = n * each * 3, way = Math.sign(f.turn), beat = time * 5 + f.wave, out = Math.min(1, f.out + .08 * Math.sin(time * .17 + f.wave)), size = (pond.rx + pond.rz) / 2 * out;
      const angle = f.from + f.turn * time, mx = pond.x + Math.cos(angle) * pond.rx * out, mz = pond.z + Math.sin(angle) * pond.rz * out, y = pond.surface - Math.min(BACK * f.long + f.under, pond.depth(mx, mz) * .6);
      const put = (i: number, x: number, py: number, z: number) => { positions[start + i * 3] = x; positions[start + i * 3 + 1] = py; positions[start + i * 3 + 2] = z; };
      // A point `back` along the body, `aside` from the middle line and `lift` above it: the tail swings and the head hardly.
      const at = (back: number, aside: number, lift: number, i: number) => {
        const a = angle - way * back * f.long / size, sway = Math.sin(beat - back * 5) * .055 * back * back * f.long * 1.6 + aside;
        put(i, pond.x + Math.cos(a) * (pond.rx * out + sway), y + lift, pond.z + Math.sin(a) * (pond.rz * out + sway));
      };
      const girth = (back: number) => (back < .02 ? .008 : .16 * Math.sin(Math.min(1, back * 1.7 + .16) * 1.62) * (1 - back * .78)) * f.long;
      for (let ring = 0; ring < RINGS; ring++) { const back = ring / (RINGS - 1), g = girth(back); for (let j = 0; j < ROUND; j++) { const a = j / ROUND * Math.PI * 2; at(back, Math.cos(a) * g * .82, Math.sin(a) * g, ring * ROUND + j); } }
      const fins = RINGS * ROUND, L = f.long;
      // Tail above and below, a fin out to each side behind the head, and the one along the back.
      [1, -1].forEach((side, k) => { const i = fins + k * FIN; at(.9, 0, 0, i); at(1.02, 0, 0, i + 1); at(1.24, 0, side * .12 * L, i + 2); });
      [1, -1].forEach((side, k) => { const i = fins + (2 + k) * FIN; at(.26, side * .09 * L, -.03 * L, i); at(.38, side * .1 * L, -.03 * L, i + 1); at(.46, side * (.24 + .03 * Math.sin(beat * .5)) * L, -.05 * L, i + 2); });
      at(.32, 0, .1 * L, fins + 12); at(.66, 0, .06 * L, fins + 13); at(.42, 0, BACK * L, fins + 14);
    });
    position.needsUpdate = true; geometry.computeVertexNormals();
  }
  pose(0); geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(pond.x, pond.surface, pond.z), Math.max(pond.rx, pond.rz) + 1.5);
  const mesh = new THREE.Mesh(geometry, bedMaterial(kit)); mesh.name = 'koi'; mesh.receiveShadow = true; mesh.raycast = () => {};
  mesh.userData.waterBed = pond.surface; mesh.userData.noShadowCast = true;
  let watched = false;
  mesh.onBeforeRender = (_renderer, _scene, camera) => { const e = camera.matrixWorld.elements; if (Math.hypot(e[12] - pond.x, e[14] - pond.z) < SEEN) watched = true; };
  kit.scene.add(mesh);
  return { mesh, count, update(time: number) { if (!watched) return; watched = false; pose(time); } };
}
