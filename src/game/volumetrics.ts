import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { canopyMap, treeCrowns } from './canopy-map';
import { SHADOW_SPAN } from './fps-sun-shadows';
import type { SunRayLight } from './sun-rays';
import { MAX_SMOKE_VOLUMES, SMOKE_EXTINCTION, SMOKE_MARGIN, smokeField, visibleSmoke, withoutStandIns, type SmokeVolume } from './smoke-volumes';

/**
 * Smoke and light with depth to them. One half-resolution pass steps along each pixel's line of sight as far as the
 * scenery it ends on, and gathers
 *
 * - the clouds in `smoke-volumes.ts`, lit by the sun or moon through its shadow map, by the sky and by street lamps;
 * - with light on as well, sunlight and moonlight hanging in the air, again through the shadow map, so a shaft is
 *   there with the sun behind you or off screen (`sun-rays.ts` needs it in view), and the cones under street lamps.
 *
 * The distance fog (`THREE.Fog`, and a district look's height haze) is neither: it tints a surface by how far away it
 * is, and knows nothing of what lies between.
 *
 * Smoke goes into the picture over the scenery and under the effects, and leaves its depth there, so a tracer in front
 * of a cloud stays in front and one behind it does not show. Light without smoke is added by the output pass, which needs no extra draw.
 * docs/VOLUMETRICS.md has the reasoning and the costs.
 */
export type VolumetricDetail = 'off' | 'smoke' | 'full';
const LAMPS = 6, LAMP_REACH = 46, AIR_REACH = 70, SHAFT_REACH = 40, SHAFT_STEPS = 32;
/** Share of the view's resolution the pass runs at, and the widest picture a scope's smoke is worked out at. */
const SCALE = .5, SCOPE_LIMIT = 768;
/** What the air scatters per metre: a clear day, and what a low sun, haze and the night add; the air under street lamps, and among trees (`shaftScatter`). */
const AIR = { clear: .00045, low: .0008, haze: .002, night: .0014, lamps: .05, broken: .08 } as const;

/** Light scattered per metre of open air. Nothing under rain cloud, or with reduced effects. */
export function airScatter(light: SunRayLight | undefined) {
  if (!light || light.reduced) return 0;
  const low = 1 - THREE.MathUtils.smoothstep(light.elevation, 8, 38), day = THREE.MathUtils.smoothstep(light.elevation, -4, 2), moon = Math.max(0, Math.min(1, light.moon ?? 0));
  return light.sunlight ** 2 * (day * (AIR.clear + AIR.low * low) + moon * AIR.night) + (day + moon > 0 ? AIR.haze * (light.haze ?? 0) * Math.max(.25, light.sunlight) : 0);
}

/**
 * What is added per metre where sun and shade lie close together under thick leaves (`LEAFY`). The air there is damp,
 * and the contrast is what the eye takes for a beam. As much air everywhere would lay a veil over every open street.
 */
export function shaftScatter(light: SunRayLight | undefined) {
  if (!light || light.reduced) return 0;
  // A low sun throws shafts along the ground, many deep to the eye; a high one throws short ones, seen from the side.
  const high = THREE.MathUtils.smoothstep(light.elevation, 12, 60), day = THREE.MathUtils.smoothstep(light.elevation, -4, 2), moon = Math.max(0, Math.min(1, light.moon ?? 0));
  return AIR.broken * light.sunlight ** 2 * Math.max(day * (.7 + .4 * high), moon * .5);
}

export interface LampLight { light: THREE.Color; heads: Float32Array }
/** The lamps nearest the eye, each with a weight that has reached 0 by the time another takes its place. */
export function nearestLamps(heads: ArrayLike<number>, eye: { x: number; y: number; z: number }, out: THREE.Vector4[], weights: number[], reach = LAMP_REACH) {
  const near: { i: number; d: number }[] = [];
  for (let i = 0; i < heads.length; i += 4) {
    const d = Math.hypot(heads[i] - eye.x, heads[i + 1] - eye.y, heads[i + 2] - eye.z);
    if (d < reach) near.push({ i, d });
  }
  near.sort((a, b) => a.d - b.d);
  const edge = Math.min(reach, near[out.length]?.d ?? reach), count = Math.min(out.length, near.length);
  for (let n = 0; n < count; n++) {
    const { i, d } = near[n]; out[n].set(heads[i], heads[i + 1], heads[i + 2], Math.max(1, heads[i + 3]));
    weights[n] = Math.max(0, Math.min(1, (edge - d) / 8));
  }
  return count;
}

/** A tile of cloud shapes, the same on every side: rounded cells over soft noise. One byte a point. */
export function smokeNoise(size = 32) {
  const hash = (x: number, y: number, z: number, k: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + k * 53.3) * 43758.5453; return s - Math.floor(s); };
  const cells = [4, 8].map(n => { const points = new Float32Array(n * n * n * 3); for (let i = 0; i < n * n * n; i++) for (let k = 0; k < 3; k++) points[i * 3 + k] = hash(i % n, Math.floor(i / n) % n, Math.floor(i / n / n), k + n); return { n, points }; });
  const round = ({ n, points }: typeof cells[number], x: number, y: number, z: number) => {
    const px = x * n, py = y * n, pz = z * n, cx = Math.floor(px), cy = Math.floor(py), cz = Math.floor(pz); let best = 4;
    for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const at = (((cz + k + n) % n) * n * n + ((cy + j + n) % n) * n + (cx + i + n) % n) * 3;
      const dx = cx + i + points[at] - px, dy = cy + j + points[at + 1] - py, dz = cz + k + points[at + 2] - pz; best = Math.min(best, dx * dx + dy * dy + dz * dz);
    }
    return 1 - Math.min(1, Math.sqrt(best));
  };
  const data = new Uint8Array(size ** 3);
  for (let z = 0, at = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++, at++)
    data[at] = Math.round(255 * Math.min(1, Math.max(0, (round(cells[0], x / size, y / size, z / size) * .68 + round(cells[1], x / size, y / size, z / size) * .32 - .15) * 1.45)));
  return data;
}

/** Share of leaf cover (`canopy-map.ts`) at which shafts begin, and at which they are full. */
export const LEAFY = [.27, .58] as const;
const vertexShader = /* glsl */`varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }`;
const n = (value: number) => value.toFixed(4);
const MARCH = /* glsl */`
#include <packing>
layout(location = 0) out highp vec4 lightAndCover; layout(location = 1) out highp float solidAt; layout(location = 2) out highp vec4 shafts;
varying vec2 vUv;
uniform sampler2D tDepth, tShadow, tCanopy; uniform vec4 canopyPlace; uniform highp sampler3D tNoise;
uniform mat4 projectionInverse, cameraWorld, shadowMatrix;
uniform vec3 eye, sunDirection, sunColor, skyColor, groundColor, lampColor;
uniform float shadowOn, air, lampAir, time, broken;
uniform int volumeCount, lampCount;
uniform vec4 volumeAt[${MAX_SMOKE_VOLUMES}], volumeLook[${MAX_SMOKE_VOLUMES}]; uniform vec3 volumeColor[${MAX_SMOKE_VOLUMES}];
uniform vec4 lampAt[${LAMPS}]; uniform float lampWeight[${LAMPS}];

const float WIDE = ${n(2.5 / (2 * SHADOW_SPAN))}, SOFT = ${n(.08 / (2 * SHADOW_SPAN))};
float sunSeen(vec3 p){
  if (shadowOn < .5) return 1.0;
  vec3 s = (shadowMatrix * vec4(p, 1.0)).xyz;
  if (min(min(s.x, s.y), min(1.0 - s.x, 1.0 - s.y)) < 0.0 || s.z > 1.0) return 1.0;
  return step(s.z - .0006, unpackRGBAToDepth(textureLod(tShadow, s.xy, 0.0)));
}
float lit(vec2 at, float z){ return step(z, unpackRGBAToDepth(textureLod(tShadow, at, 0.0))); }
/**
 * How far a point is a sunlit gap with shade round it: 0 in the open and in the shade. The light is that of a patch a hand
 * across, which takes the edge off the pinholes between leaves; at half a metre the fine shafts melt into a haze. The
 * places asked turn from one step to the next but are the same for every pixel, or neighbours would disagree as grain.
 */
float shaftAt(vec3 p, float turn){
  vec3 s = (shadowMatrix * vec4(p, 1.0)).xyz;
  if (min(min(s.x, s.y), min(1.0 - s.x, 1.0 - s.y)) < WIDE || s.z > 1.0) return 0.0;
  float z = s.z - .0006; vec2 a = vec2(cos(turn), sin(turn)), b = vec2(-a.y, a.x), near = a * SOFT, side = b * SOFT;
  float sun = .25 * (lit(s.xy + near, z) + lit(s.xy - near, z) + lit(s.xy + side, z) + lit(s.xy - side, z)); if (sun <= 0.0) return 0.0;
  float shade = 1.0 - .25 * (lit(s.xy + a * WIDE, z) + lit(s.xy - a * WIDE, z) + lit(s.xy + b * WIDE, z) + lit(s.xy - b * WIDE, z));
  return sun * shade * shade;
}
/** Damp air under trees: how much of the ground round here has leaves over it. canopyPlace is the corner of the map, and one over its size. */
float leafy(vec3 p){ return smoothstep(${n(LEAFY[0])}, ${n(LEAFY[1])}, textureLod(tCanopy, (p.xz - canopyPlace.xy) * canopyPlace.zw, 0.0).r); }
/** Forward scattering, 1 where light goes every way alike. */
float phase(float c, float g){ return (1.0 - g*g) / pow(max(1e-3, 1.0 + g*g - 2.0*g*c), 1.5); }
/** Light from the lamps near enough to matter: strongest straight down, none above the head. */
vec3 lampsAt(vec3 p){
  float sum = 0.0;
  for (int i = 0; i < ${LAMPS}; i++) { if (i >= lampCount) break;
    vec3 away = p - lampAt[i].xyz; float d2 = dot(away, away), h = lampAt[i].w;
    sum += lampWeight[i] * smoothstep(.35, .8, -away.y / sqrt(d2 + 1e-4)) * h*h / (d2 + 2.5);
  }
  return lampColor * min(sum, 9.0);
}
/** The same line as smokeShape in smoke-volumes.ts. */
float shapeOf(int i, vec3 p){
  vec3 q = p - volumeAt[i].xyz; float r = length(q.xz) / (volumeAt[i].w * ${n(SMOKE_MARGIN)}), h = max(0.0, q.y) / (volumeLook[i].x * ${n(SMOKE_MARGIN)});
  return q.y < -1.0 ? -1.0 : 1.0 - r*r*r*r - h*h*h*h;
}
float puff(vec3 p, float seed){
  vec3 q = p * .115 + vec3(seed, -time * .021, seed * 1.7);
  float big = textureLod(tNoise, q, 0.0).r, small = textureLod(tNoise, q * 2.7 + vec3(time * .017, -time * .05, 0.0), 0.0).r;
  return big * .68 + small * .32;
}
/** Smoke at a point, and which colour. Only the rim is eaten into: the middle of a cloud has no holes. */
float smokeAt(vec3 p, out vec3 color){
  float most = 0.0; color = vec3(1.0);
  for (int i = 0; i < ${MAX_SMOKE_VOLUMES}; i++) { if (i >= volumeCount) break;
    float shape = shapeOf(i, p); if (shape <= 0.0) continue;
    float thick = smoothstep(0.0, .22, shape - (1.0 - puff(p, volumeLook[i].z)) * .62 * (1.0 - smoothstep(.45, .95, shape))) * volumeLook[i].y;
    if (thick > most) { most = thick; color = volumeColor[i]; }
  }
  return most;
}
/** Metres of smoke towards the light, roughly: enough to shade the far side of a cloud and its folds. */
float smokeTowards(vec3 p, vec3 d){
  vec3 unused; return smokeAt(p + d * .7, unused) * 1.3 + smokeAt(p + d * 2.4, unused) * 2.4;
}
/** Where the line enters and leaves the upright cylinder round a cloud. */
vec2 span(int i, vec3 d){
  vec3 q = eye - volumeAt[i].xyz; float R = volumeAt[i].w * ${n(SMOKE_MARGIN)}, top = volumeLook[i].x * ${n(SMOKE_MARGIN)};
  float a = max(1e-6, dot(d.xz, d.xz)), b = dot(q.xz, d.xz), c = dot(q.xz, q.xz) - R*R, k = b*b - a*c;
  if (k <= 0.0) return vec2(1.0, 0.0);
  k = sqrt(k); float y = abs(d.y) < 1e-5 ? 1e-5 : d.y, t1 = (-1.0 - q.y) / y, t2 = (top - q.y) / y;
  return vec2(max(max((-b - k) / a, min(t1, t2)), 0.0), min((-b + k) / a, max(t1, t2)));
}
void main(){
  float depth = textureLod(tDepth, vUv, 0.0).r;
  vec4 view = projectionInverse * vec4(vUv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0); view.xyz /= view.w;
  float far = depth >= 1.0 ? 1e4 : length(view.xyz);
  vec3 d = mat3(cameraWorld) * normalize(view.xyz);
  // A fixed 4 x 4 pattern of starting points. The composite averages exactly that many pixels, so it does not show.
  ivec2 cell = ivec2(gl_FragCoord.xy) & 3; int x = cell.x ^ cell.y, y = cell.y;
  float jitter = (float(((x & 1) << 3) | ((y & 1) << 2) | ((x & 2) << 0) | ((y & 2) >> 1)) + .5) / 16.0;
  float towards = dot(d, sunDirection);
  shafts = vec4(0.0); vec3 gathered = vec3(0.0); float left = 1.0, reach = far, solid = 6e4;

  float t = 1e5, end = 0.0;
  for (int i = 0; i < ${MAX_SMOKE_VOLUMES}; i++) { if (i >= volumeCount) break; vec2 s = span(i, d); if (s.y > s.x && s.x < far) { t = min(t, s.x); end = max(end, s.y); } }
  end = min(end, far);
  if (t < end) {
    vec3 sun = sunColor * (.62 + .2 * min(6.0, phase(towards, .55)));
    float dt = .5; t += jitter * dt;
    for (int i = 0; i < 40; i++) {
      if (t >= end || left < .03) break;
      vec3 p = eye + d * t, color; float thick = smokeAt(p, color);
      if (thick > .003) {
        float cover = smokeTowards(p, sunDirection), over = smokeTowards(p, vec3(0.0, 1.0, 0.0));
        // Smoke passes light on many times over, so shade inside it is soft: a quick loss, and a slow one.
        vec3 light = sun * sunSeen(p) * (.6 * exp(-cover * .75) + .4 * exp(-cover * .16));
        light += mix(groundColor, skyColor, .5 + .5 * exp(-over * .45)) * (.75 + .65 * exp(-over * .3));
        if (lampCount > 0) light += lampsAt(p) * .5;
        float kept = exp(-thick * ${n(SMOKE_EXTINCTION)} * min(dt, end - t + dt));
        gathered += left * (1.0 - kept) * color * light; left *= kept;
        if (left < .5) { reach = min(reach, t); solid = min(solid, (t + (1.0 - jitter) * dt) * -normalize(view.xyz).z); }
        t += dt;
      } else {
        // Between clouds, on to the next one.
        float next = 1e5; bool within = false;
        for (int k = 0; k < ${MAX_SMOKE_VOLUMES}; k++) { if (k >= volumeCount) break; vec2 s = span(k, d); if (s.y <= t || s.y <= s.x) continue; if (s.x <= t) within = true; else next = min(next, s.x); }
        t = within ? t + dt : next + jitter * dt;
      }
      dt = min(1.1, dt * 1.035);
    }
    // Thick smoke hides everything. The last trace would still show a figure behind it as a faint outline.
    left = max(0.0, (left - .03) / .97);
  }

  // The sky is painted with the light its air scatters already, and is near white behind leaves; here it is only added in front of things.
  if (air > 0.0 && depth < 1.0) {
    float along = min(reach, ${n(AIR_REACH)}), dt = along / 12.0, sum = 0.0;
    for (int i = 0; i < 12; i++) { float at = (float(i) + jitter) * dt; sum += sunSeen(eye + d * at) * (1.0 - smoothstep(${n(AIR_REACH * .6)}, ${n(AIR_REACH)}, at)); }
    gathered += sunColor * min(3.0, phase(towards, .62)) * air * sum * dt;
    // Shafts end sooner and are far finer, so they have steps of their own, all of them where a shaft can be.
    along = min(reach, ${n(SHAFT_REACH)}); dt = along / ${n(SHAFT_STEPS)}; float mixed = 0.0;
    for (int i = 0; i < ${SHAFT_STEPS}; i++) { float at = (float(i) + jitter) * dt; vec3 p = eye + d * at;
      float damp = leafy(p) * (1.0 - smoothstep(${n(SHAFT_REACH * .35)}, ${n(SHAFT_REACH)}, at)); if (damp > .01) mixed += damp * shaftAt(p, float(i) * 2.4); }
    mixed *= broken * dt; shafts = vec4(sunColor * min(2.4, phase(towards, .42)) * mixed, mixed);
  }
  if (lampAir > 0.0) for (int i = 0; i < ${LAMPS}; i++) { if (i >= lampCount) break;
    // Samples crowd round where the line passes nearest the lamp, evenly in angle as seen from it.
    vec3 q = lampAt[i].xyz - eye; float h = lampAt[i].w, close = dot(q, d), miss = sqrt(max(.04, dot(q, q) - close * close));
    float a = atan(max(-close, -h * 1.6) / miss), b = atan((min(reach, close + h * 1.6) - close) / miss); if (b <= a) continue;
    float sum = 0.0;
    for (int k = 0; k < 5; k++) {
      float at = miss * tan(mix(a, b, (float(k) + jitter) / 5.0)); vec3 away = eye + d * (close + at) - lampAt[i].xyz; float d2 = dot(away, away), down = -away.y;
      sum += smoothstep(.5, .86, down / sqrt(d2 + 1e-4)) * (1.0 - smoothstep(h * .7, h * 1.05, down)) * (at*at + miss*miss) / (d2 + .6);
    }
    gathered += lampColor * lampWeight[i] * lampAir * h * sum * (b - a) / (5.0 * miss);
  }
  lightAndCover = vec4(min(gathered, vec3(40.0)), left); solidAt = solid;
}`;

/**
 * The half-resolution result at a full-resolution pixel: nine taps that together average the 4 x 4 start pattern,
 * each counted by how near its surface is to this one, so smoke keeps the edges of what stands in it.
 * Written for either dialect: three's output pass is a raw shader in the older one.
 */
export const VOLUMETRIC_GLSL = /* glsl */`
uniform sampler2D tVolumetric, tShafts; uniform highp sampler2D volumetricDepth; uniform vec2 volumetricTexel, volumetricClip; uniform float volumetricSharp, volumetricReach;
float volumetricDistance(vec2 uv){ return volumetricClip.x * volumetricClip.y / mix(volumetricClip.y, volumetricClip.x, texture2D(volumetricDepth, uv).r); }
vec4 volumetricAt(vec2 uv){
  float here = volumetricSharp > .5 ? volumetricDistance(uv) : 1.0; vec4 sum = vec4(0.0), shafts = vec4(0.0); float total = 0.0;
  // Of two surfaces behind the last cloud, thick smoke looks the same in front of either.
  float beyond = texture2D(tVolumetric, uv).a;
  // A box exactly four pixels wide wherever it falls: three smoothed taps each way, at these places and weights.
  vec2 from = uv / volumetricTexel - 2.0, first = floor(from), f = from - first;
  for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) {
    vec2 wide = vec2(i == 0 ? 2.0 - f.x : i == 1 ? 2.0 : f.x, j == 0 ? 2.0 - f.y : j == 1 ? 2.0 : f.y);
    vec2 p = (first + vec2(i == 0 ? .5 + 1.0 / (2.0 - f.x) : i == 1 ? 3.0 : 4.5, j == 0 ? .5 + 1.0 / (2.0 - f.y) : j == 1 ? 3.0 : 4.5)) * volumetricTexel;
    float there = volumetricSharp > .5 ? volumetricDistance(p) : 1.0, off = abs(there - here) / here * 12.0 * (min(here, there) > volumetricReach ? beyond : 1.0), w = wide.x * wide.y * (1.0 / (1.0 + off * off) + 1e-3);
    sum += texture2D(tVolumetric, p) * w; shafts += texture2D(tShafts, p) * w; total += w;
  }
  sum /= total; shafts /= total;
  // A beam is contrast: the faint light of many small gaps is held down, or it would lie over the wood as a veil. The most is
  // held down too, so nobody hides in it. Done to the averaged light; done before, it would sharpen the grain with the beam.
  return vec4(sum.rgb + shafts.rgb * min(shafts.a / (shafts.a + .1), .2 / max(shafts.a, 1e-4)), sum.a);
}`;
interface Drawn { object: THREE.Object3D; groupOrder: number; renderOrder: number; z: number; id: number }
/**
 * What see-through things are drawn in while there is smoke. Three goes by the place of a whole object, which says
 * nothing for merged glass or for a pool of tracers that share one mesh. So: the scenery, then the smoke over it,
 * then the effects (`fpsEffect` and not `scenery`), which the depth of the smoke sorts out pixel by pixel.
 */
export function drawOrder(sheet: THREE.Object3D) {
  const effects = new WeakMap<THREE.Object3D, boolean>();
  const effect = (object: THREE.Object3D) => {
    let known = effects.get(object);
    if (known === undefined) { known = false; for (let o: THREE.Object3D | null = object; o && !known; o = o.parent) known = !!o.userData.fpsEffect; effects.set(object, known); }
    return known;
  };
  // Stars are drawn before everything. Moving water and lightning carry both tags: they stop no ray, and are never nearer than smoke.
  const band = (a: Drawn) => a.object === sheet ? 1 : a.renderOrder < 0 || a.object.userData.scenery || !effect(a.object) ? 0 : 2;
  return (a: Drawn, b: Drawn) => band(a) - band(b) || a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || b.z - a.z || a.id - b.id;
}
const clearAir = () => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; };

export function createVolumetrics(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  const field = smokeField(scene), nothing = clearAir();
  let sun: THREE.DirectionalLight | undefined, sky: THREE.HemisphereLight | undefined;
  scene.traverse(object => { if (object instanceof THREE.DirectionalLight) sun ??= object; else if (object instanceof THREE.HemisphereLight) sky ??= object; });
  let noise: THREE.Data3DTexture | null = null, canopy: THREE.DataTexture | null = null, surveyed = false;
  // Light and cover, how far off the smoke turns solid, and the shafts under trees: their light, and how much of it.
  const target = () => { const t = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, count: 3 }), solid = t.textures[1]; solid.format = THREE.RedFormat; solid.minFilter = solid.magFilter = THREE.NearestFilter; return t; };
  const main = target(); let scoped: THREE.WebGLRenderTarget | null = null;
  const vectors = (count: number) => Array.from({ length: count }, () => new THREE.Vector4());
  const uniforms = {
    tCanopy: { value: nothing as THREE.Texture }, canopyPlace: { value: new THREE.Vector4(0, 0, 0, 0) },
    tDepth: { value: null as THREE.Texture | null }, tShadow: { value: nothing as THREE.Texture }, tNoise: { value: null as THREE.Data3DTexture | null },
    projectionInverse: { value: new THREE.Matrix4() }, cameraWorld: { value: new THREE.Matrix4() }, shadowMatrix: { value: new THREE.Matrix4() },
    eye: { value: new THREE.Vector3() }, sunDirection: { value: new THREE.Vector3(0, 1, 0) }, sunColor: { value: new THREE.Color(0) }, skyColor: { value: new THREE.Color(0) }, groundColor: { value: new THREE.Color(0) },
    lampColor: { value: new THREE.Color(0) }, shadowOn: { value: 0 }, air: { value: 0 }, lampAir: { value: 0 }, broken: { value: 0 }, time: { value: 0 }, volumeCount: { value: 0 }, lampCount: { value: 0 },
    volumeAt: { value: vectors(MAX_SMOKE_VOLUMES) }, volumeLook: { value: vectors(MAX_SMOKE_VOLUMES) }, volumeColor: { value: Array.from({ length: MAX_SMOKE_VOLUMES }, () => new THREE.Color()) },
    lampAt: { value: vectors(LAMPS) }, lampWeight: { value: new Array<number>(LAMPS).fill(0) },
  };
  const march = new THREE.ShaderMaterial({ name: 'Volumetric march', glslVersion: THREE.GLSL3, uniforms, vertexShader, fragmentShader: MARCH, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
  const reading = () => ({ tVolumetric: { value: nothing as THREE.Texture }, tShafts: { value: nothing as THREE.Texture }, volumetricDepth: { value: nothing as THREE.Texture }, volumetricTexel: { value: new THREE.Vector2() }, volumetricClip: { value: new THREE.Vector2(.1, 1000) }, volumetricSharp: { value: 0 }, volumetricReach: { value: 1e6 } });
  const composed = { ...reading(), tSolid: { value: nothing as THREE.Texture } };
  const compose = new THREE.ShaderMaterial({ name: 'Volumetric smoke', uniforms: composed, vertexShader, depthFunc: THREE.AlwaysDepth, toneMapped: false, transparent: true,
    fragmentShader: `varying vec2 vUv; uniform highp sampler2D tSolid;\n${VOLUMETRIC_GLSL}
      void main(){
        vec4 v = volumetricAt(vUv); if (v.a > .9995 && max(v.r, max(v.g, v.b)) < 1e-4) discard;
        gl_FragColor = vec4(v.rgb, 1.0 - v.a); gl_FragDepth = texture2D(volumetricDepth, vUv).r;
        // Thick smoke counts as solid from where it hides things, so what is drawn next is behind it or in front of it, pixel by pixel.
        if (v.a < .1) { float z = max(volumetricClip.x * 1.01, texture2D(tSolid, vUv).r); gl_FragDepth = min(gl_FragDepth, volumetricClip.y * (z - volumetricClip.x) / (z * (volumetricClip.y - volumetricClip.x))); }
      }`,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  const quad = new FullScreenQuad(march);
  // One triangle over the whole view.
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
  const sheet = new THREE.Mesh(geometry, compose); sheet.name = 'volumetric-smoke'; sheet.frustumCulled = false; sheet.visible = false; sheet.raycast = () => {}; sheet.userData.fpsEffect = true; scene.add(sheet);
  const order = drawOrder(sheet);
  const frustum = new THREE.Frustum(), matrix = new THREE.Matrix4(), ray = new THREE.Vector3(), size = new THREE.Vector2();
  /** The uniforms the output pass and the ambient occlusion read. They hold clear air unless this frame has some. `volumetricLight`: 1 with lamps, whose light shows against the sky too; 2 with the sun's alone, which does not. */
  const shared = { ...reading(), volumetricLight: { value: 0 }, volumetricSmoke: { value: 0 } };
  let smoke: SmokeVolume[] = [], light = false, reach = 1e6;

  function see(camera: THREE.PerspectiveCamera) {
    camera.updateMatrixWorld(); uniforms.eye.value.setFromMatrixPosition(camera.matrixWorld);
    return visibleSmoke(field, frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)), uniforms.eye.value);
  }
  function run(camera: THREE.PerspectiveCamera, depth: THREE.Texture, into: THREE.WebGLRenderTarget, volumes: readonly SmokeVolume[], withLight: boolean) {
    if (!noise) {
      noise = new THREE.Data3DTexture(smokeNoise(), 32, 32, 32); noise.format = THREE.RedFormat; noise.unpackAlignment = 1;
      noise.minFilter = noise.magFilter = THREE.LinearFilter; noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping; noise.needsUpdate = true; uniforms.tNoise.value = noise;
    }
    if (withLight && !surveyed) {
      surveyed = true; const map = canopyMap(treeCrowns(scene));
      if (map) {
        canopy = new THREE.DataTexture(map.data, map.width, map.depth, THREE.RedFormat); canopy.unpackAlignment = 1; canopy.minFilter = canopy.magFilter = THREE.LinearFilter; canopy.needsUpdate = true;
        uniforms.tCanopy.value = canopy; uniforms.canopyPlace.value.set(map.x, map.z, 1 / (map.width * map.cell), 1 / (map.depth * map.cell));
      }
    }
    const rays = scene.userData.sunRays as SunRayLight | undefined, lamps = scene.userData.lampLight as LampLight | undefined, u = uniforms;
    u.tDepth.value = depth; u.projectionInverse.value.copy(camera.projectionMatrixInverse); u.cameraWorld.value.copy(camera.matrixWorld); u.eye.value.setFromMatrixPosition(camera.matrixWorld);
    u.time.value = rays?.reduced ? 0 : performance.now() / 1000 % 3600;
    // Three's lights are irradiance; what a pale surface sends back is that over pi.
    if (sun) { u.sunColor.value.copy(sun.color).multiplyScalar(sun.intensity / Math.PI); if (rays) u.sunDirection.value.set(rays.direction.x, rays.direction.y, rays.direction.z).normalize(); else u.sunDirection.value.copy(sun.position).sub(sun.target.position).normalize(); }
    if (sky) { u.skyColor.value.copy(sky.color).multiplyScalar(sky.intensity / Math.PI); u.groundColor.value.copy(sky.groundColor).multiplyScalar(sky.intensity / Math.PI); }
    const map = sun?.castShadow && renderer.shadowMap.enabled ? sun.shadow.map : null;
    u.shadowOn.value = map ? 1 : 0; u.tShadow.value = map?.texture ?? nothing; if (map) u.shadowMatrix.value.copy(sun!.shadow.matrix);
    const lit = !!lamps && lamps.light.r + lamps.light.g + lamps.light.b > .004;
    u.lampCount.value = lit ? nearestLamps(lamps.heads, u.eye.value, u.lampAt.value, u.lampWeight.value) : 0; if (lit) u.lampColor.value.copy(lamps.light);
    // Shafts are the shadows in the light. Without a shadow map there would be an even glow and nothing else.
    u.air.value = withLight && map ? airScatter(rays) : 0;
    u.broken.value = u.air.value > 0 ? shaftScatter(rays) : 0;
    u.lampAir.value = withLight && lit && !rays?.reduced ? AIR.lamps * (1 + 1.5 * (rays?.haze ?? 0)) : 0;
    u.volumeCount.value = volumes.length;
    volumes.forEach((v, i) => { u.volumeAt.value[i].set(v.x, v.y, v.z, v.radius); u.volumeLook.value[i].set(v.height, v.density, v.seed % 97 * .37, 0); u.volumeColor.value[i].copy(v.color); });
    const previous = renderer.getRenderTarget(), auto = renderer.autoClear, shadows = renderer.shadowMap.needsUpdate; renderer.autoClear = false; renderer.shadowMap.needsUpdate = false;
    try { quad.material = march; renderer.setRenderTarget(into); quad.render(renderer); } finally { renderer.setRenderTarget(previous); renderer.autoClear = auto; renderer.shadowMap.needsUpdate = shadows; }
  }
  const fit = (into: THREE.WebGLRenderTarget, width: number, height: number) => { const w = Math.max(1, Math.ceil(width)), h = Math.max(1, Math.ceil(height)); if (into.width !== w || into.height !== h) into.setSize(w, h); };
  function read(from: ReturnType<typeof reading>, into: THREE.WebGLRenderTarget, camera: THREE.PerspectiveCamera, depth: THREE.Texture | null) {
    from.tVolumetric.value = into.texture; from.tShafts.value = into.textures[2]; from.volumetricTexel.value.set(1 / into.width, 1 / into.height); from.volumetricClip.value.set(camera.near, camera.far);
    from.volumetricDepth.value = depth ?? nothing; from.volumetricSharp.value = depth ? 1 : 0; from.volumetricReach.value = reach;
  }
  return {
    field, shared,
    get smoke() { return smoke.length; },
    get light() { return light; },
    /** Decides what this frame needs. Call before drawing; the other steps follow it. */
    prepare(camera: THREE.PerspectiveCamera, detail: VolumetricDetail) {
      smoke = detail === 'off' ? [] : see(camera);
      const eye = uniforms.eye.value; reach = smoke.length ? Math.max(...smoke.map(v => Math.hypot(v.x - eye.x, v.y - eye.y, v.z - eye.z) + SMOKE_MARGIN * Math.hypot(v.radius, v.height))) : 1e6;
      const rays = scene.userData.sunRays as SunRayLight | undefined, lamps = scene.userData.lampLight as LampLight | undefined;
      light = detail === 'full' && !rays?.reduced && (airScatter(rays) > 0 && !!sun?.castShadow && renderer.shadowMap.enabled || !!lamps && lamps.light.r > .004);
      shared.tVolumetric.value = shared.tShafts.value = nothing; shared.volumetricDepth.value = nothing; shared.volumetricSharp.value = 0; shared.volumetricLight.value = shared.volumetricSmoke.value = 0;
      return smoke.length > 0 || light;
    },
    /** Works out the smoke and light in front of `depth`. With smoke, this comes between the solid and the see-through draws. */
    march(camera: THREE.PerspectiveCamera, picture: THREE.WebGLRenderTarget) {
      fit(main, picture.width * SCALE, picture.height * SCALE);
      run(camera, picture.depthTexture!, main, smoke, light);
      read(shared, main, camera, picture.depthTexture!);
      if (smoke.length) { read(composed, main, camera, picture.depthTexture!); composed.tSolid.value = main.textures[1]; shared.volumetricSmoke.value = 1; } else shared.volumetricLight.value = uniforms.lampAir.value > 0 ? 1 : 2;
    },
    /** Draws the world with the smoke's sheet in it: over the scenery, glass and water included, and under the effects. */
    withSheet(draw: () => void) {
      if (!smoke.length) { draw(); return; }
      sheet.visible = true; renderer.setTransparentSort(order);
      try { withoutStandIns(field, draw); } finally { sheet.visible = false; renderer.setTransparentSort(null); }
    },
    /** A scope's own view: `draw` fills `picture`, then any smoke in it goes over the top. */
    through(draw: () => void, picture: THREE.WebGLRenderTarget, camera: THREE.PerspectiveCamera) {
      const seen = see(camera); if (!seen.length || !picture.depthTexture) { withoutStandIns(field, draw); return; }
      withoutStandIns(field, draw);
      scoped ??= target(); const scale = Math.min(1, SCOPE_LIMIT / picture.width); fit(scoped, picture.width * scale, picture.height * scale);
      run(camera, picture.depthTexture, scoped, seen, false);
      // Its depth belongs to the picture being drawn into, so it cannot be read here; at this resolution it is not missed.
      read(composed, scoped, camera, null);
      const auto = renderer.autoClear, shadows = renderer.shadowMap.needsUpdate, previous = renderer.getRenderTarget(); renderer.autoClear = false; renderer.shadowMap.needsUpdate = false;
      compose.depthTest = compose.depthWrite = false;
      try { quad.material = compose; renderer.setRenderTarget(picture); quad.render(renderer); } finally { compose.depthTest = compose.depthWrite = true; renderer.setRenderTarget(previous); renderer.autoClear = auto; renderer.shadowMap.needsUpdate = shadows; }
    },
    /** Stands a cloud before the camera for one draw while loading, so the first grenade compiles nothing. */
    withSample(camera: THREE.PerspectiveCamera, draw: () => void) {
      camera.updateMatrixWorld(); const eye = ray.setFromMatrixPosition(camera.matrixWorld), ahead = new THREE.Vector3(); camera.getWorldDirection(ahead);
      field.volumes.set('sample', [{ x: eye.x + ahead.x * 9, y: eye.y + ahead.y * 9 - 2, z: eye.z + ahead.z * 9, radius: 4, height: 4, density: 1, color: new THREE.Color('#ffffff'), seed: 1 }]);
      try { draw(); } finally { field.volumes.delete('sample'); }
    },
    compile(camera: THREE.Camera) { for (const material of [march, compose]) renderer.compile(new THREE.Mesh(geometry, material), camera); },
    size: () => size.set(main.width, main.height),
    dispose() { sheet.removeFromParent(); geometry.dispose(); main.dispose(); scoped?.dispose(); noise?.dispose(); canopy?.dispose(); nothing.dispose(); march.dispose(); compose.dispose(); quad.dispose(); },
  };
}
