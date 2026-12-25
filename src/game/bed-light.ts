import * as THREE from 'three';
import type { Steps } from './district-standby';
import { waterSurfaceLevel, waterSurfaceMaterials, isWaterObject, type WaterMaterial } from './water';

/**
 * The moving net of sunlight on the bed under shallow water. Waves focus light the same way whichever pool it is, so it is
 * traced once (scripts/bake-water-pattern.mjs) and stored as a loop: a bed's own material looks it up, twice a pixel, and
 * brightens only the sun's part of its light. Shade, rain and night so take it away by themselves. What shots and boats do to
 * the water is Ultra's own light (water-caustics.ts), on top of this.
 *
 * A bed says so with `userData.waterBed`, the height of the water over it, and carries its depth in every vertex. One shader
 * change serves every bed: a program is dear (docs/PIPELINE-BUDGET.md).
 */
export const BED_LIGHT = { size: 256, frames: 32, step: 3, mean: 50.5, tile: 4.2, seconds: 5 } as const;
/** How far below the surface each vertex of a bed lies; nought or less where no water stands over it. */
export const BED_DEPTH = 'waterDepth';

/** Shared by every bed: the setting is the player's, not a district's. */
const shared = { bedPattern: { value: new THREE.DataArrayTexture(new Uint8Array([BED_LIGHT.mean]), 1, 1, 1) }, bedLit: { value: 0 } };
shared.bedPattern.value.format = THREE.RedFormat; shared.bedPattern.value.unpackAlignment = 1; shared.bedPattern.value.needsUpdate = true;
let wanted = false, coming: Promise<void> | null = null, loaded = false;

/** The stored loop, unpacked: each texel was kept as its difference from its neighbours. */
export function unpackBedPattern(packed: Uint8Array) {
  const { size: n, frames, step } = BED_LIGHT, out = new Uint8Array(n * n * frames);
  if (packed.length !== out.length) throw new Error(`The water pattern holds ${packed.length} texels, not ${out.length}`);
  for (let f = 0, i = 0; f < frames; f++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, i++)
    out[i] = packed[i] * step + (x ? out[i - 1] : 0) + (y ? out[i - n] : 0) - (x && y ? out[i - n - 1] : 0);
  return out;
}
async function load() {
  const response = await fetch(new URL('./water-pattern.bin', import.meta.url)); if (!response.ok) throw new Error(`The server answered ${response.status}`);
  const packed = new Uint8Array(await new Response(response.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const { size, frames } = BED_LIGHT, texture = new THREE.DataArrayTexture(unpackBedPattern(packed), size, size, frames);
  texture.format = THREE.RedFormat; texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter; texture.generateMipmaps = true; texture.anisotropy = 4; texture.unpackAlignment = 1; texture.needsUpdate = true;
  shared.bedPattern.value.dispose(); shared.bedPattern.value = texture; loaded = true;
}
/** Turns the light on the beds on or off. The first time on fetches the loop; without it the beds stay as they were. */
export function setBedLight(on: boolean) {
  wanted = on; shared.bedLit.value = on && loaded ? 1 : 0;
  if (on && !loaded) coming ??= load().then(() => { shared.bedLit.value = wanted ? 1 : 0; }, error => console.warn('The light on the water beds could not be loaded.', error));
  return coming ?? Promise.resolve();
}

/** Has a bed's material look the loop up. `water` is any of the district's: they all keep one clock and one sun. */
function lightMaterial(material: THREE.Material, water: WaterMaterial, strength: number) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey, u = water.uniforms;
  const uniforms = { ...shared, bedStrength: { value: strength }, bedTime: u.uTime, bedSunlight: u.uCausticLight, bedRain: u.uRain, bedSun: u.uSun };
  material.onBeforeCompile = function (shader, renderer) {
    before.call(this, shader, renderer); Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float ${BED_DEPTH};\nvarying vec3 vBed;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvBed = vec3((modelMatrix * vec4(transformed, 1.0)).xz, ${BED_DEPTH});`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vBed; uniform highp sampler2DArray bedPattern; uniform vec3 bedSun;
        uniform float bedLit, bedStrength, bedTime, bedSunlight, bedRain;`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        {
          // Where the ray that ends here came in through the surface: the pattern slides with the depth, as the sun slants.
          vec3 bedRay = refract(-normalize(bedSun), vec3(0.0, 1.0, 0.0), 1.0 / 1.333);
          vec2 bedAt = (vBed.xy + bedRay.xz / min(bedRay.y, -.2) * vBed.z) / ${BED_LIGHT.tile.toFixed(1)};
          vec2 bedDx = dFdx(bedAt), bedDy = dFdy(bedAt); // Taken out here: inside the branch they are undefined.
          // Waves need some depth to focus in, and further down the water swallows it.
          float bedAmount = bedLit * bedStrength * bedSunlight * (1.0 - .85 * bedRain)
            * smoothstep(.02, .45, vBed.z) * exp(-.35 * vBed.z) * (1.0 - smoothstep(2.0, 2.8, vBed.z));
          if (bedAmount > .001) {
            float bedFrame = fract(bedTime / ${BED_LIGHT.seconds.toFixed(1)}) * ${BED_LIGHT.frames.toFixed(1)}, bedFirst = floor(bedFrame);
            float bedFocus = mix(textureGrad(bedPattern, vec3(bedAt, bedFirst), bedDx, bedDy).r,
              textureGrad(bedPattern, vec3(bedAt, mod(bedFirst + 1.0, ${BED_LIGHT.frames.toFixed(1)})), bedDx, bedDy).r, bedFrame - bedFirst) * ${(255 / BED_LIGHT.mean).toFixed(2)} - 1.0;
            // Broad patches of more and less, so that the tile's repeat does not show.
            bedAmount *= .72 + .28 * sin(vBed.x * .61 + vBed.y * .33) * sin(vBed.y * .53 - vBed.x * .27);
            reflectedLight.directDiffuse *= max(.3, 1.0 + bedFocus * bedAmount);
          }
        }`);
  };
  material.customProgramCacheKey = function () { return `${key.call(this)}|bed-light-v1`; };
  material.needsUpdate = true;
  return () => { material.onBeforeCompile = before; material.customProgramCacheKey = key; material.needsUpdate = true; };
}

/** A bed's own stone or silt, made of the same kind of material as every other bed's (water-beds.ts): vertex colours, both sides.
 * The kinds are different programs, and Marina Bay has none to spare. Ground with a shader change of its own keeps it. */
function alikeMaterial(material: THREE.Material) {
  if (!(material instanceof THREE.MeshStandardMaterial) || material.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile || material.map || material.flatShading) return null;
  if (material.vertexColors && material.side === THREE.DoubleSide) return null;
  const alike = material.clone(); alike.vertexColors = true; alike.side = THREE.DoubleSide;
  // It casts as it did: a two-sided caster would split the shadow pass's one program in two.
  alike.shadowSide = material.shadowSide ?? (material.side === THREE.FrontSide ? THREE.BackSide : material.side === THREE.BackSide ? THREE.FrontSide : THREE.DoubleSide);
  return alike;
}

/** Whether open water at about this height lies over a point: a hollow in the lawn below a lake's level is dry. */
function waterOver(scene: THREE.Scene, height: number) {
  const CELL = 16, cells = new Map<string, number[]>(), sheets: Float32Array[] = [];
  scene.traverse(object => {
    if (!isWaterObject(object) || !(object instanceof THREE.Mesh)) return;
    const level = waterSurfaceLevel(object); if (Math.abs(level.height - height) > .05) return;
    const f = level.faces, sheet = sheets.push(f) - 1;
    for (let k = 0; k < f.length; k += 6) {
      const [x0, x1] = [Math.min(f[k], f[k + 2], f[k + 4]), Math.max(f[k], f[k + 2], f[k + 4])], [z0, z1] = [Math.min(f[k + 1], f[k + 3], f[k + 5]), Math.max(f[k + 1], f[k + 3], f[k + 5])];
      // A sea's one great triangle would fill the grid: those are tried for every point.
      const names = (x1 - x0) * (z1 - z0) > 2e5 ? ['far'] : [];
      if (!names.length) for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) names.push(`${i}/${j}`);
      for (const name of names) { const cell = cells.get(name); if (cell) cell.push(sheet, k); else cells.set(name, [sheet, k]); }
    }
  });
  const inside = (list: number[] | undefined, x: number, z: number) => {
    for (let n = 0; list && n < list.length; n += 2) {
      const f = sheets[list[n]], k = list[n + 1], side = (a: number, b: number) => (f[k + b] - f[k + a]) * (z - f[k + a + 1]) - (f[k + b + 1] - f[k + a + 1]) * (x - f[k + a]);
      const a = side(0, 2), b = side(2, 4), c = side(4, 0); if (a >= -1e-3 && b >= -1e-3 && c >= -1e-3 || a <= 1e-3 && b <= 1e-3 && c <= 1e-3) return true;
    }
    return false;
  };
  return (x: number, z: number) => inside(cells.get(`${Math.floor(x / CELL)}/${Math.floor(z / CELL)}`), x, z) || inside(cells.get('far'), x, z);
}

/** Lights every bed the district marked or was given (water-beds.ts), once its water is known. */
export function* bedLightSteps<T extends { scene: THREE.Scene; dispose(): void }>(world: T): Steps<T> {
  const beds: THREE.Mesh[] = []; world.scene.traverse(object => { if (object instanceof THREE.Mesh && typeof object.userData.waterBed === 'number') beds.push(object); });
  const water = [...waterSurfaceMaterials(world.scene)].find(m => m.transparent && !m.uniforms.uFalls.value);
  if (!beds.length || !water) return world;
  const users = new Map<THREE.BufferGeometry, number>(), own: THREE.BufferGeometry[] = [];
  world.scene.traverse(object => { if (object instanceof THREE.Mesh) users.set(object.geometry, (users.get(object.geometry) ?? 0) + 1); });
  const alike = new Map<THREE.Material, THREE.Material | null>(), restore: (() => void)[] = [];
  const over = new Map<number, ReturnType<typeof waterOver>>(), at = new THREE.Vector3(), lit = new Map<THREE.Material, () => void>(); let done = 0;
  for (const bed of beds) {
    // Or the light would lie under a jetty as well, and a wall's shadow stop where the bank meets the floor.
    bed.receiveShadow = true;
    const given = bed.material as THREE.Material;
    if (!bed.userData.terrain) {
      if (!alike.has(given)) alike.set(given, alikeMaterial(given));
      const made = alike.get(given); if (made) { bed.material = made; restore.push(() => { bed.material = given; }); }
    }
    const material = bed.material as THREE.Material; if (!lit.has(material)) lit.set(material, lightMaterial(material, water, bed.userData.waterBedLight ?? 1));
    if (bed.geometry.hasAttribute(BED_DEPTH)) continue;
    // A bay's floor may be the same unit box as half the district. A bed has no picture on it, and a second layout of
    // vertices would be a second pipeline.
    if (users.get(bed.geometry)! > 1) { bed.geometry = bed.geometry.clone(); own.push(bed.geometry); }
    if (material instanceof THREE.MeshStandardMaterial && !material.map) bed.geometry.deleteAttribute('uv');
    const height: number = bed.userData.waterBed, position = bed.geometry.getAttribute('position'), depths = new Float32Array(position.count);
    // Open ground goes on beyond the water; a bed made for it only runs in under the banks.
    let wet = over.get(height); if (bed.userData.terrain && !wet) { wet = waterOver(world.scene, height); over.set(height, wet); }
    bed.updateWorldMatrix(true, false);
    for (let i = 0; i < position.count; i++) {
      if (++done % 20000 === 0) yield 'bed light';
      const depth = height - at.fromBufferAttribute(position, i).applyMatrix4(bed.matrixWorld).y;
      depths[i] = depth > 0 && bed.userData.terrain && !wet!(at.x, at.z) ? 0 : depth;
    }
    bed.geometry.setAttribute(BED_DEPTH, new THREE.BufferAttribute(depths, 1));
    if ((material as THREE.MeshStandardMaterial).vertexColors && !bed.geometry.hasAttribute('color')) bed.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(position.count * 3).fill(1), 3));
  }
  // A hill in the same material as the sand is dry. Left without the depth, it would read whatever was last there.
  world.scene.traverse(object => {
    if (!(object instanceof THREE.Mesh) || object.geometry.hasAttribute(BED_DEPTH) || Array.isArray(object.material) || !lit.has(object.material)) return;
    object.geometry.setAttribute(BED_DEPTH, new THREE.BufferAttribute(new Float32Array(object.geometry.getAttribute('position').count), 1));
  });
  const dispose = world.dispose.bind(world);
  world.dispose = () => { lit.forEach(undo => undo()); restore.forEach(undo => undo()); alike.forEach(material => material?.dispose()); own.forEach(geometry => geometry.dispose()); dispose(); };
  return world;
}
