import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LIGHT_BLENDING } from './light-blending';

/** Halloween's moon, its carved pumpkins and the block of flats with a face. All of it keeps still: only the candles in the pumpkins and the lights in the windows flicker. */
export interface Pumpkin { x: number; y: number; z: number; yaw: number; size: number }
const NOISE = `float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); } float cloud(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.0) * .3 + noise(p * 4.3 + 3.0) * .2; }`;
const PLACE = `attribute vec4 spot; attribute vec2 trait; varying float vSeed; vec3 placed(vec3 p) { float c = cos(trait.x), s = sin(trait.x); vSeed = trait.y; return spot.xyz + vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x) * spot.w; }`;
function copies(geometry: THREE.BufferGeometry, spots: readonly Pumpkin[]) {
  const g = new THREE.InstancedBufferGeometry(); for (const [name, a] of Object.entries(geometry.attributes)) g.setAttribute(name, a); if (geometry.index) g.setIndex(geometry.index); g.instanceCount = spots.length;
  g.setAttribute('spot', new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap(p => [p.x, p.y, p.z, p.size])), 4)); g.setAttribute('trait', new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap((p, i) => [p.yaw, (i * .618034 + .13) % 1])), 2)); return g;
}
function pumpkin() {
  const g = new THREE.SphereGeometry(1, 48, 28), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), r = Math.hypot(x, z), k = 1 - .09 * Math.abs(Math.cos(a * 5)) ** 6 * Math.sqrt(r); p.setXYZ(i, x * k * 1.08, (y - Math.sign(y) * .22 * (1 - r) ** 2) * .84, z * k * 1.08); } g.computeVertexNormals();
  const stem = new THREE.CylinderGeometry(.09, .16, .42, 7).rotateZ(.25).translate(-.05, .82, 0); return mergeGeometries([g.toNonIndexed(), stem.toNonIndexed()].map(m => { m.deleteAttribute('uv'); return m; }), false)!;
}
export function createMoonAndPumpkins(root: THREE.Group, moon: { yaw: number; height: number; size: number }, pumpkins: readonly Pumpkin[]) {
  const dark = { value: 0 }, uniforms = { clock: { value: 0 }, level: { value: 1 }, haze: { value: new THREE.Color() }, fogNear: { value: 200 }, fogFar: { value: 850 } }, owned: { dispose(): void }[] = [];
  const show = (g: THREE.BufferGeometry, options: THREE.ShaderMaterialParameters, name: string, order: number) => { const m = new THREE.ShaderMaterial({ ...options, uniforms: { ...uniforms, ...options.uniforms } }), mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.frustumCulled = false; mesh.renderOrder = order; owned.push(g, m); root.add(mesh); };
  const fog = `uniform float fogNear, fogFar; varying float vDepth;`, way = new THREE.Vector3(Math.sin(moon.yaw) * Math.cos(moon.height), Math.sin(moon.height), Math.cos(moon.yaw) * Math.cos(moon.height));
  // It stays as far off as the sky does, wherever the player goes. Its seas make a face, if looked at long enough.
  show(new THREE.PlaneGeometry(2, 2), { transparent: true, depthWrite: false, uniforms: { way: { value: way }, size: { value: moon.size }, dark },
    vertexShader: `uniform vec3 way; uniform float size; varying vec2 vAt; void main() { vAt = position.xy * 2.6; vec3 side = normalize(cross(vec3(0, 1, 0), way)), up = cross(way, side); gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + way * 740.0 + (side * -position.x + up * position.y) * size * 740.0 * 2.6, 1.0); }`,
    fragmentShader: `uniform float dark, clock; varying vec2 vAt; ${NOISE} float blot(vec2 p, vec2 at, vec2 r) { return smoothstep(1.25, .35, length((p - at) / r)); }
      void main() { float r = length(vAt), disc = smoothstep(1.0, .985, r); vec2 p = vAt * (1.0 + .18 * r * r); vec2 w = p + .16 * (vec2(cloud(p * 3.0), cloud(p * 3.0 + 9.0)) - .5);
        float sea = max(max(blot(w, vec2(-.36, .24), vec2(.24, .2)), blot(w, vec2(.38, .27), vec2(.22, .23))), blot(w, vec2(.02, -.04), vec2(.09, .13))); float grin = smoothstep(.17, .05, abs(length((w - vec2(0, .12)) * vec2(.92, 1.0)) - .62)) * smoothstep(-.12, -.34, w.y); sea = max(sea * .85, grin * .9);
        float rock = cloud(p * 5.0) * .35 + cloud(p * 13.0) * .2; vec3 tone = mix(vec3(1.0, .74, .36), vec3(.62, .25, .07), clamp(sea * .8 + rock * .45 - .1, 0.0, 1.0)); tone *= .72 + .4 * sqrt(max(0.0, 1.0 - r * r)); float veil = smoothstep(.52, .78, cloud(vAt * vec2(1.0, 3.2) + vec2(clock * .012, 3.0))) * .55; tone = mix(tone, vec3(.16, .07, .12), veil * disc);
        float halo = exp(-max(0.0, r - 1.0) * 3.4) * .42 * smoothstep(2.6, 1.7, r); gl_FragColor = vec4(mix(vec3(.95, .42, .12), tone, disc), mix(halo, 1.0, disc) * dark); }` }, 'moon', -5);
  if (pumpkins.length) show(copies(pumpkin(), pumpkins), {
    vertexShader: `${PLACE} varying float vDepth; varying vec3 vP, vN; void main() { vP = position; vN = normal; vec4 view = viewMatrix * vec4(placed(position), 1.0); vDepth = -view.z; gl_Position = projectionMatrix * view; }`,
    fragmentShader: `${fog} uniform float level, clock; uniform vec3 haze; varying vec3 vP, vN; varying float vSeed; float tri(vec2 p) { p.x = abs(p.x); return max(p.x * .87 + p.y * .5, -p.y) - .13; }
      void main() { vec2 p = vP.xy; float eyes = tri((vec2(abs(p.x) - .36, p.y - .2)) * mat2(.96, .28, -.28, .96)), nose = tri((p - vec2(0, -.02)) * 1.9) / 1.9; float bow = p.y + .3 - p.x * p.x * .55, teeth = .15 - .1 * step(.45, fract(p.x * 2.6 + .25)); float mouth = max(max(bow - .06, -bow - teeth), abs(p.x) - .64); float cut = min(min(eyes, nose), mouth); bool front = abs(vP.z) > .1;
        float flick = .82 + .12 * sin(clock * 9.0 + vSeed * 50.0) + .1 * sin(clock * 23.0 + vSeed * 9.0); float key = max(0.0, dot(vN, normalize(vec3(.3, .8, -.2)))), rib = .72 + .28 * smoothstep(0.0, .5, abs(sin(atan(vP.x, vP.z) * 5.0))); vec3 skin = vP.y > .66 && length(vP.xz) < .3 ? vec3(.1, .13, .05) : vec3(.62, .2, .03) * rib * (.26 + .6 * key); if (front) { float warm = exp(-max(0.0, cut) * 9.0); skin += vec3(1.0, .34, .04) * warm * .5 * flick; skin = mix(skin, vec3(1.0, .72, .24) * (1.15 + .35 * smoothstep(0.0, -.09, cut)) * flick, smoothstep(.012, -.012, cut)); if (cut > 0.0 && cut < .03) skin = vec3(.75, .36, .08) * flick; }
        gl_FragColor = vec4(mix(skin, haze, .7 * smoothstep(fogNear, fogFar, vDepth)), 1.0); }` }, 'pumpkins', 0);
  if (pumpkins.length) show(copies(new THREE.PlaneGeometry(2, 2), pumpkins), { ...LIGHT_BLENDING, vertexShader: `${PLACE} varying vec2 vAt; varying float vDepth; void main() { vAt = position.xy; vec4 view = viewMatrix * vec4(placed(vec3(0.0)), 1.0); view.xy += (position.xy * 2.3 + vec2(0.0, .35)) * spot.w; view.z += spot.w * 1.3; vDepth = -view.z; gl_Position = projectionMatrix * view; }`,
    fragmentShader: `${fog} uniform float level, clock; varying float vSeed; varying vec2 vAt; void main() { float r = length(vAt); gl_FragColor = vec4(vec3(1.0, .36, .06), pow(max(0.0, 1.0 - r), 2.4) * .42 * level * (.86 + .14 * sin(clock * 9.0 + vSeed * 50.0)) * (1.0 - smoothstep(fogNear, fogFar, vDepth))); }` }, 'pumpkin-glow', 2);
  return { uniforms, /** How far the night has come on: there is no moon by day. */ dark, dispose() { owned.forEach(o => o.dispose()); } };
}
/** A block of flats with a face: the lights are on in just those windows. */
export function windowFace() {
  return { uniforms: { clock: { value: 0 }, level: { value: 1 } }, side: THREE.FrontSide,
    vertexShader: `varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float clock, level; varying vec2 vAt; float tri(vec2 p) { p.x = abs(p.x); return max(p.x * .87 + p.y * .5, -p.y); }
      void main() { vec2 grid = vec2(22.0, 26.0), cell = floor((vAt + .5) * grid), f = fract((vAt + .5) * grid); vec2 p = (cell + .5) / grid * 2.0 - 1.0; float eyes = tri((vec2(abs(p.x) - .46, p.y - .4)) * vec2(1.0, .85) * mat2(.95, .3, -.3, .95)) - .17, nose = tri(p - vec2(0.0, .06)) - .085, bow = p.y + .3 - p.x * p.x * .42, tooth = .3 - .17 * step(.5, fract(p.x * 1.65 + .25)); float mouth = max(max(bow - .04, -bow - tooth), abs(p.x) - .86); float cut = min(min(eyes, nose), mouth);
        if (cut > 0.0 || f.x < .1 || f.x > .9 || f.y < .14 || f.y > .86) discard; float seed = fract(sin(dot(cell, vec2(12.9, 78.2))) * 43758.5); float glow = (.8 + .3 * seed) * (.86 + .1 * sin(clock * 7.0 + seed * 3.0) + .08 * sin(clock * 17.0)); if (abs(f.x - .5) < .035) glow *= .35; gl_FragColor = vec4(mix(vec3(1.0, .3, .03), vec3(1.0, .66, .18), f.y * .5 + seed * .4) * glow * (.3 + 1.0 * level), 1.0); }` };
}
