import * as THREE from 'three';
import type { Direction } from './world-lighting';
import { EXPOSURE_HEIGHTS, type ExposureExtension, type NightBlocker } from './night-exposure';
import { bakeBounce, BOX_STRIDE, type BounceInput, type BounceOutput } from './bounce-bake';

/**
 * Baked bounced sunlight for a district that asks for it (`scene.userData.bounceLight`; a
 * prototype on Marina Bay). `bounce-bake` follows the sun off walls and ground for several
 * bounces into a grid of probes over the same cells as the night exposure field; here that
 * grid becomes two 3D textures every lit material reads, in place of the look's one flat
 * ground-coloured bounce.
 *
 * The bake runs in a worker, so entering the district waits for nothing and no frame pays for
 * it; the light fades in when it lands. It is for one sun direction, so it is baked again each
 * time the sun has moved `REBAKE_DEGREES`; the sun's colour and strength, and so the weather,
 * are applied in the shader and need no new bake. Off at night, on reduced effects and on
 * software renderers, where the look has no indirect light either.
 */
const REBAKE_DEGREES = 4, FADE_SECONDS = 1.5;
const levels = EXPOSURE_HEIGHTS;

let enabled = true;
/** The `r_gi` console switch: baked bounce light on or off, for comparing with the flat bounce it replaces. Not saved. */
export const bounceLightEnabled = () => enabled;
export function setBounceLight(on: boolean) { enabled = on; }

export const BOUNCE_GLSL = /* glsl */`
uniform highp sampler3D bounceMean;
uniform highp sampler3D bounceLean;
uniform vec3 bounceSun;
uniform float bounceAmount;
// Probe layers are not evenly spaced: the height as a layer number, which the texture then filters between.
float bounceLayer(float y) {
  ${levels.slice(0, -1).map((h, i) => `if (y <= ${levels[i + 1].toFixed(1)}) return ${i.toFixed(1)} + clamp((y - ${h.toFixed(1)}) / ${(levels[i + 1] - h).toFixed(1)}, 0.0, 1.0);`).join('\n  ')}
  return ${(levels.length - 1).toFixed(1)};
}
// Bounced sunlight on a face at p with normal n, in units of the sun's irradiance.
vec3 bounceLight(vec3 p, vec3 n) {
  vec2 uv = (p.xz - nightExposureBounds.xy) * nightExposureBounds.zw;
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return vec3(0.0);
  vec3 uvw = vec3(uv, (bounceLayer(p.y) + 0.5) / ${levels.length.toFixed(1)});
  vec3 lean = texture(bounceLean, uvw).xyz * 2.0 - 1.0;
  return texture(bounceMean, uvw).rgb * max(0.0, 1.0 + dot(lean, n));
}
`;
/** After the look's indirect code: its flat bounce gives way to the baked one as `bounceAmount` rises. */
export const BOUNCE_INDIRECT_GLSL = /* glsl */`
  if (bounceAmount > 0.001) {
    vec3 bounceFlat = lookBounce * (1.0 - lookSky + lookWarm * 0.6 * (1.0 - lookFoot)) * nightExposureDay;
    irradiance += (bounceSun * bounceLight(vExposureWorld + lookNormal, lookNormal) - bounceFlat) * bounceAmount;
  }
`;

/** The scene as the bake wants it: one row of numbers per blocker, and the ground under each cell. */
export function bounceInput(blockers: readonly NightBlocker[], bounds: THREE.Box3, width: number, depth: number, sun: Direction,
  ground?: (x: number, z: number) => number, water?: (x: number, z: number) => number | null): BounceInput {
  const boxes = new Float32Array(blockers.length * BOX_STRIDE);
  blockers.forEach((b, i) => {
    const o = i * BOX_STRIDE, albedo = b.albedo ?? [.5, .5, .5];
    boxes.set([b.box.min.x, b.box.min.y, b.box.min.z, b.box.max.x, b.box.max.y, b.box.max.z, b.local.min.x, b.local.min.y, b.local.min.z, b.local.max.x, b.local.max.y, b.local.max.z], o);
    boxes.set(b.inverse.elements, o + 12); boxes[o + 28] = b.transmission;
    // Nothing built bounces more than about four fifths of the light it gets.
    for (let a = 0; a < 3; a++) boxes[o + 29 + a] = Math.min(.8, Math.max(0, albedo[a]));
  });
  const heights = new Float32Array(width * depth), wet = new Uint8Array(width * depth);
  for (let z = 0; z < depth; z++) for (let x = 0; x < width; x++) {
    const wx = bounds.min.x + (x + .5) / width * (bounds.max.x - bounds.min.x), wz = bounds.min.z + (z + .5) / depth * (bounds.max.z - bounds.min.z);
    const g = ground?.(wx, wz) ?? 0, w = water?.(wx, wz) ?? null, i = z * width + x;
    if (w !== null && w >= g - .01) { heights[i] = w; wet[i] = 1; } else heights[i] = g;
  }
  const length = Math.hypot(sun.x, sun.y, sun.z) || 1;
  return { boxes, bounds: [bounds.min.x, bounds.min.z, bounds.max.x, bounds.max.z], width, depth, heights: [...levels], top: bounds.max.y, ground: heights, water: wet, sun: [sun.x / length, sun.y / length, sun.z / length] };
}

export interface BounceSource {
  blockers: readonly NightBlocker[]; bounds: THREE.Box3; width: number; depth: number;
  ground?: (x: number, z: number) => number; water?: (x: number, z: number) => number | null;
}

export function createBounceVolume() {
  const volume = (type: THREE.TextureDataType, data: Uint16Array | Uint8Array, width = 1, depth = 1, layers = 1) => {
    const texture = new THREE.Data3DTexture(data, width, depth, layers);
    texture.format = THREE.RGBAFormat; texture.type = type; texture.minFilter = texture.magFilter = THREE.LinearFilter;
    texture.wrapS = texture.wrapT = texture.wrapR = THREE.ClampToEdgeWrapping; texture.unpackAlignment = 1; texture.needsUpdate = true;
    return texture;
  };
  let mean = volume(THREE.HalfFloatType, new Uint16Array(4)), lean = volume(THREE.UnsignedByteType, new Uint8Array([128, 128, 128, 255]));
  const uniforms = { bounceMean: { value: mean }, bounceLean: { value: lean }, bounceSun: { value: new THREE.Vector3() }, bounceAmount: { value: 0 } };
  const stats = { ready: false, bakes: 0, ms: 0, rays: 0, hits: 0, worker: false };
  let source: BounceSource | null = null, still: BounceInput | null = null, worker: Worker | null = null, workerFailed = false, job = 0, pending: Direction | null = null, baked: Direction | null = null, fade = 0, disposed = false;
  function land(out: BounceOutput, sun: Direction, ms: number) {
    if (disposed) return;
    const fill = (old: THREE.Data3DTexture, type: THREE.TextureDataType, data: Uint16Array | Uint8Array) => {
      // A texture's size is fixed once uploaded: the first real bake replaces the 1x1x1 stand-in.
      if (old.image.width === out.width && old.image.height === out.depth && old.image.depth === out.layers) { old.image.data = data; old.needsUpdate = true; return old; }
      old.dispose();
      return volume(type, data, out.width, out.depth, out.layers);
    };
    uniforms.bounceMean.value = mean = fill(mean, THREE.HalfFloatType, out.mean);
    uniforms.bounceLean.value = lean = fill(lean, THREE.UnsignedByteType, out.lean);
    baked = sun; pending = null; stats.ready = true; stats.bakes++; stats.ms = ms; stats.rays = out.rays; stats.hits = out.hits;
  }
  /** The scene's boxes and ground are gathered once; only the sun differs from one bake to the next. */
  function input(sun: Direction): BounceInput {
    still ??= bounceInput(source!.blockers, source!.bounds, source!.width, source!.depth, sun, source!.ground, source!.water);
    const length = Math.hypot(sun.x, sun.y, sun.z) || 1;
    return { ...still, sun: [sun.x / length, sun.y / length, sun.z / length] };
  }
  function request(sun: Direction) {
    if (!source || typeof Worker === 'undefined' || workerFailed) return;
    if (!worker) {
      try { worker = new Worker(new URL('./bounce-bake.worker.ts', import.meta.url), { type: 'module' }); } catch { workerFailed = true; return; }
      worker.onmessage = (event: MessageEvent<{ id: number; out: BounceOutput; ms: number }>) => { if (event.data.id === job && pending) land(event.data.out, pending, event.data.ms); };
      worker.onerror = () => { workerFailed = true; pending = null; worker?.terminate(); worker = null; };
      stats.worker = true;
    }
    pending = { ...sun };
    worker.postMessage({ id: ++job, input: input(sun) });
  }
  return {
    uniforms, stats,
    /** Adds the bounce to a district look's material patch. */
    extend(extension: ExposureExtension): ExposureExtension {
      return { ...extension, uniforms: { ...extension.uniforms, ...uniforms }, declarations: extension.declarations + BOUNCE_GLSL,
        ...(extension.figureDeclarations !== undefined ? { figureDeclarations: extension.figureDeclarations + BOUNCE_GLSL } : {}),
        indirect: extension.indirect + BOUNCE_INDIRECT_GLSL };
    },
    /** The scene to bake, once its blockers and ground are known. */
    attach(next: BounceSource) { source = next; still = null; },
    /** Bakes here and now for `sun`, with no worker and no fade: review pages and tests. */
    bakeNow(sun: Direction) {
      if (!source) return;
      const start = performance.now(); job++;
      land(bakeBounce(input(sun)), { ...sun }, performance.now() - start);
      fade = 1;
    },
    /** `key` is the light that casts shadows, `sun` its colour times its strength, `day` 1 by day and 0 at night; `on` false on reduced effects. */
    update(key: Direction, sun: THREE.Color, day: number, dt: number, on: boolean) {
      if (disposed) return;
      const want = on && enabled && day > .01;
      const last = pending ?? baked;
      if (want && (!last || key.x * last.x + key.y * last.y + key.z * last.z < Math.cos(REBAKE_DEGREES * Math.PI / 180)) && !pending) request(key);
      fade = THREE.MathUtils.clamp(fade + (want && stats.ready ? 1 : -1) * Math.max(0, dt) / FADE_SECONDS, 0, 1);
      uniforms.bounceAmount.value = fade * fade * (3 - 2 * fade);
      uniforms.bounceSun.value.set(sun.r, sun.g, sun.b).multiplyScalar(day);
    },
    dispose() { disposed = true; worker?.terminate(); worker = null; mean.dispose(); lean.dispose(); },
  };
}
export type BounceVolume = ReturnType<typeof createBounceVolume>;
