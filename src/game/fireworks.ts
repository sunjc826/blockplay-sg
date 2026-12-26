import * as THREE from 'three';
import { LIGHT_BLENDING } from './light-blending';

/**
 * Aerial shells for National Day and New Year. Each climbs, opens into a ball of stars that slow, sink and burn out, and leaves its
 * colour hanging for a moment. Each star drags a short tail, which is the same star a little earlier. The stars never move on the CPU: a shell is a place, a birth time and two colours, and the
 * shader works out the rest, so a sky full of them is one draw.
 */
export type Show = { /** Where they go up from: thrown about within `spread` of it. */ x: number; z: number; spread: number; low: number; high: number; size: number };
/** Marina Bay's go up over the water; anywhere else, over the middle of the district. */
const BAY: Show = { x: 0, z: -20, spread: 46, low: 62, high: 98, size: 26 };
export function showOver(district: string, places: readonly { x: number; z: number }[]): Show {
  return district === 'marina-bay' || !places.length ? BAY : { x: places.reduce((n, p) => n + p.x, 0) / places.length, z: places.reduce((n, p) => n + p.z, 0) / places.length, spread: 60, low: 72, high: 108, size: 26 };
}
const SHELLS = 7, STARS = 150, TAIL = 9, TRAIL = 14, LIFE = 4.6, CLIMB = 1.3;
/** The colours a shell opens in and burns down to. */
export const FIREWORK_COLOURS: Readonly<Record<'national-day' | 'new-year', readonly (readonly [string, string])[]>> = {
  'national-day': [['#ff3b30', '#ffb340'], ['#ffc24a', '#ff6a2a'], ['#ff2f4a', '#ffffff'], ['#ffd878', '#ffd878'], ['#ffffff', '#ff4a55']],
  'new-year': [['#ffd66b', '#ff9a3c'], ['#5fd8ff', '#ffffff'], ['#ffffff', '#ffd66b'], ['#c08cff', '#ff7ac8'], ['#6dffb0', '#ffe08a']],
};
export function createFireworks(show: Show) {
  const each = STARS * TAIL + TRAIL, count = SHELLS * each, way = new Float32Array(count * 3), kind = new Float32Array(count * 3), geometry = new THREE.BufferGeometry();
  for (let s = 0; s < SHELLS; s++) for (let i = 0; i < each; i++) {
    const n = s * each + i, star = i < STARS * TAIL, one = Math.floor(i / TAIL), y = 1 - 2 * (one + .5) / STARS, q = Math.sqrt(Math.max(0, 1 - y * y)), a = one * 2.399963, jitter = .9 + .2 * ((one * .7548777) % 1), ring = one % 5 === 0 ? .55 : 1;
    way.set(star ? [Math.cos(a) * q * jitter * ring, y * jitter * ring, Math.sin(a) * q * jitter * ring] : [0, (i - STARS * TAIL) / TRAIL, 0], n * 3); kind.set([s, star ? 1 + (i % TAIL) / TAIL : 0, ((star ? one : i) * .618034) % 1], n * 3);
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(way, 3)); geometry.setAttribute('kind', new THREE.BufferAttribute(kind, 3));
  const from = Array.from({ length: SHELLS }, () => new THREE.Vector4(0, 0, 0, -99)), first = Array.from({ length: SHELLS }, () => new THREE.Color()), second = Array.from({ length: SHELLS }, () => new THREE.Color()), size = new Float32Array(SHELLS).fill(20);
  const material = new THREE.ShaderMaterial({
    uniforms: { from: { value: from }, first: { value: first }, second: { value: second }, size: { value: size }, clock: { value: 0 }, level: { value: 1 }, fogNear: { value: 1e4 }, fogFar: { value: 2e4 }, scale: { value: 700 } },
    vertexShader: `uniform vec4 from[${SHELLS}]; uniform vec3 first[${SHELLS}], second[${SHELLS}]; uniform float size[${SHELLS}]; uniform float clock, scale, level, fogNear, fogFar; attribute vec3 kind; varying vec3 vTint;
      void main() { int s = int(kind.x + .5); vec4 shell = from[s]; float age = clock - shell.w, open = age - ${CLIMB.toFixed(2)}; vec3 at = shell.xyz; float light = 0.0, wide = .5;
        if (kind.y > .5) { float back = kind.y - 1.0, t = max(open - back * .3, 0.0), reach = (1.0 - exp(-t * 2.1)) * size[s]; at += position * reach; at.y -= t * t * .95; float end = ${(LIFE - CLIMB).toFixed(2)} * (.72 + .28 * kind.z);
          light = open < 0.0 ? 0.0 : pow(max(0.0, 1.0 - t / end), 1.15) * (t > end * .55 ? .55 + .45 * sin(clock * 31.0 + kind.z * 40.0) : 1.0); light *= (1.0 - back) * (1.0 - back) * .85 + .1; wide = (.66 - .3 * back) + .8 * exp(-t * 6.0); vTint = mix(mix(vec3(1.0, .95, .8), first[s], min(1.0, t * 3.0)), second[s], smoothstep(end * .35, end * .75, t)); }
        else { float up = clamp(age / ${CLIMB.toFixed(2)}, 0.0, 1.0), ease = 1.0 - (1.0 - up) * (1.0 - up); at.y = mix(shell.y * .1, shell.y, ease) - position.y * 5.0 * (1.0 - up); light = age < 0.0 || up >= 1.0 ? 0.0 : (1.0 - position.y) * .8; wide = .4; vTint = vec3(1.0, .72, .38); }
        vec4 view = modelViewMatrix * vec4(at, 1.0); gl_Position = projectionMatrix * view; float px = scale * wide * 1.9 / max(1.0, -view.z); gl_PointSize = light > .01 ? clamp(px, 2.0, 64.0) : 0.0; vTint *= light * level * (1.0 - .92 * smoothstep(fogNear, fogFar, -view.z)); if (light <= .01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `varying vec3 vTint; void main() { float r = length(gl_PointCoord - .5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(vTint * (exp(-r * r * 14.0) * 1.7 + pow(1.0 - r, 2.0) * .35), 1.0); }`,
    ...LIGHT_BLENDING,
  });
  const points = new THREE.Points(geometry, material); points.name = 'fireworks'; points.frustumCulled = false; points.renderOrder = 3; points.raycast = () => {}; points.userData.fpsEffect = true;
  let next = 0, slot = 0, turn = 0; const chance = (k: number) => { const v = Math.sin((turn + 1) * 91.7 + k * 37.3) * 43758.5453; return v - Math.floor(v); };
  return {
    points,
    /** Shells go up in threes and fours with a breath between; `level` is how dark the sky is. */
    update(time: number, level: number, pairs: readonly (readonly [string, string])[], fog: THREE.Fog) {
      material.uniforms.fogNear.value = fog.near; material.uniforms.fogFar.value = fog.far;
      if (next < time - 20 || next > time + 20) next = time;
      while (next <= time) { from[slot].set(show.x + (chance(1) - .5) * 2 * show.spread, show.low + chance(2) * (show.high - show.low), show.z + (chance(3) - .5) * show.spread, next); const pair = pairs[Math.floor(chance(4) * pairs.length)]; first[slot].set(pair[0]); second[slot].set(pair[1]); size[slot] = show.size * (.75 + chance(5) * .55); slot = (slot + 1) % SHELLS; turn++; next += turn % 4 ? .35 + chance(6) * .5 : 1.7; }
      material.uniforms.clock.value = time; material.uniforms.level.value = .35 + .95 * level;
    },
    dispose() { points.removeFromParent(); geometry.dispose(); material.dispose(); },
  };
}
