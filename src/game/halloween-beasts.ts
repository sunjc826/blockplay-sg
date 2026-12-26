import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Glow } from './christmas-lights';

/**
 * Halloween's giants (halloween-lights.ts puts them up): each is one mesh, its moonlight painted into its colours, and it keeps still, as a balloon or a float would.
 * They stand on water, on roofs or across a gap between towers, out of every player's reach.
 */
type V3 = readonly [number, number, number];
type Paint = string | ((x: number, y: number, z: number, n: THREE.Vector3) => string);
export type Beast = ReturnType<typeof beast>;
/** Parts gathered into one mesh. `moon` is where the light comes from and `under` the colour thrown up from below. */
export function beast(moon: V3, under = '#3dff8a', cold = '#c8dcff') {
  const parts: THREE.BufferGeometry[] = [], glows: Glow[] = [], lamp = new THREE.Vector3(...moon).normalize(), low = new THREE.Color(under), high = new THREE.Color(cold), c = new THREE.Color(), n = new THREE.Vector3();
  /** `lit` parts shine by themselves. */
  const add = (geometry: THREE.BufferGeometry, color: Paint, { lit = 0 } = {}) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry; if (!g.getAttribute('normal')) g.computeVertexNormals();
    const p = g.getAttribute('position'), q = g.getAttribute('normal'), tint = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i); n.set(q.getX(i), q.getY(i), q.getZ(i)); c.set(typeof color === 'string' ? color : color(x, y, z, n));
      const key = Math.max(0, n.dot(lamp)), up = Math.max(0, .25 - n.y) * .5, r = lit || .1; tint.set(lit ? [c.r * r, c.g * r, c.b * r] : [c.r * (r + key * .8 * high.r + up * low.r), c.g * (r + key * .8 * high.g + up * low.g), c.b * (r + key * .8 * high.b + up * low.b)], i * 3);
    }
    for (const name of Object.keys(g.attributes)) if (name !== 'position') g.deleteAttribute(name); g.setAttribute('color', new THREE.BufferAttribute(tint, 3)); parts.push(g);
  };
  return { glows, add, geometry() { const g = mergeGeometries(parts, false)!; parts.forEach(p => p.dispose()); return g; } };
}
/** A round limb along a line of points, as thick at each as `r` says. */
export function limb(points: readonly V3[], r: (t: number) => number, rings = 24, sides = 10) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), frames = curve.computeFrenetFrames(rings, false), at: number[] = [], normal: number[] = [], index: number[] = [], p = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i <= rings; i++) { const t = i / rings; curve.getPointAt(t, p); for (let k = 0; k <= sides; k++) { const a = k / sides * Math.PI * 2; q.copy(frames.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[i], Math.sin(a)); at.push(p.x + q.x * r(t), p.y + q.y * r(t), p.z + q.z * r(t)); normal.push(q.x, q.y, q.z); if (i < rings && k < sides) { const a0 = i * (sides + 1) + k, b0 = a0 + sides + 1; index.push(a0, a0 + 1, b0, b0, a0 + 1, b0 + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setIndex(index); return g;
}
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const BONE = '#e6dfc4', GRIME = '#8b8260', HOLLOW = '#0b0d08';
/** A skull, chin at -1.25 and crown at 1, looking along +z. */
function skull(s: Beast, put: THREE.Matrix4, eye: string, open = .22) {
  const socket = (x: number, y: number) => Math.hypot((Math.abs(x) - .36) / .27, (y + .06 + Math.abs(Math.abs(x) - .36) * .2) / .25), nose = (x: number, y: number) => Math.max(Math.abs(x) / .13 + (y + .42) / .2, (-.6 - y) / .06 + .9, 0), cheek = (x: number, y: number) => Math.hypot((Math.abs(x) - .62) / .2, (y + .58) / .2);
  const shape = (g: THREE.BufferGeometry, jaw: boolean) => {
    const p = g.getAttribute('position'), q = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      q.set(p.getX(i), p.getY(i), p.getZ(i)); const front = smooth(.05, .6, q.z);
      if (!jaw) { const down = smooth(.1, -.85, q.y); q.x *= .86 - down * .3; q.z = q.z * (q.z < 0 ? 1.12 : 1) - (q.z < 0 ? -down * .35 : -down * .12); if (q.y < -.82) q.y = -.82; q.z += front * .1 * smooth(.3, .08, Math.abs(q.y - .2)); q.z -= front * (.42 * smooth(1.1, .55, socket(q.x, q.y)) + .22 * smooth(1.2, .5, nose(q.x, q.y)) + .1 * smooth(1, .3, cheek(q.x, q.y))); }
      p.setXYZ(i, q.x, q.y, q.z);
    }
    g.computeVertexNormals(); return g;
  };
  const paint = (x: number, y: number, z: number) => z > .1 && (socket(x, y) < .92 || nose(x, y) < .8) ? HOLLOW : z > .3 && y < -.62 ? (Math.abs(((x * 7.5) % 1 + 1) % 1 - .5) > .4 || y > -.655 ? GRIME : '#f4eed8') : y > .3 && Math.abs(x * 1.4 - .3 + .12 * Math.sin(y * 19)) < .022 ? GRIME : cheek(x, y) < .8 ? GRIME : BONE;
  const colour = (g: THREE.BufferGeometry, tint: Paint) => { const marks: string[] = [], flat = g.toNonIndexed(), f = flat.getAttribute('position'); for (let i = 0; i < f.count; i++) marks.push(typeof tint === 'string' ? tint : tint(f.getX(i), f.getY(i), f.getZ(i), new THREE.Vector3())); flat.applyMatrix4(put); let n = 0; s.add(flat, () => marks[n++]); };
  colour(shape(new THREE.SphereGeometry(1, 72, 56), false), paint);
  // The jaw: a horseshoe hung open under the cheeks, with its own row of teeth.
  const arch: V3[] = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (i / 12), wide = Math.sin(a); return [-Math.cos(a) * .52, -.72 - open * (.3 + wide) - .16 * wide, -.18 + wide * .86] as const; });
  colour(limb(arch, t => .1 + .05 * Math.sin(t * Math.PI), 30, 10), BONE); for (const side of [-1, 1]) colour(limb([[side * .52, -.78 - open * .3, -.18], [side * .56, -.5, -.24], [side * .55, -.2, -.2]], () => .09, 8, 8), GRIME);
  for (let i = 1; i < 12; i++) { const a = Math.PI * (.2 + .6 * i / 12); colour(new THREE.BoxGeometry(.085, .16, .07).translate(-Math.cos(a) * .5, -.72 - open * (.3 + Math.sin(a)) - .16 * Math.sin(a) + .16, -.16 + Math.sin(a) * .88), '#f4eed8'); }
  const v = new THREE.Vector3(), size = new THREE.Vector3().setFromMatrixScale(put).x;
  for (const side of [-1, 1]) { const g = new THREE.SphereGeometry(.11, 12, 8).translate(side * .35, -.06, .5).applyMatrix4(put); s.add(g, eye, { lit: 2.2 }); v.set(side * .35, -.06, .62).applyMatrix4(put); s.glows.push({ x: v.x, y: v.y, z: v.z, size: size * 1.5, color: eye }); }
}
/** A giant of bones standing waist-deep in water, one hand on the bank and the other raised. It looks along +z and is about 58 m to the crown. */
export function boneGiant(moon: V3) {
  const s = beast(moon), bone = (points: readonly V3[], a: number, b = a, rings = 12) => { s.add(limb(points, t => (a + (b - a) * t) * (1 + .32 * (Math.abs(t - .5) * 2) ** 5), rings, 9), (_x, y) => Math.sin(y * 1.7) > .93 ? GRIME : BONE); };
  const spine: V3[] = [[0, -6, -2], [0, 6, -3.4], [0, 18, -3.6], [0, 30, -2], [0, 41, 1.4], [0, 46, 2.6]], curve = new THREE.CatmullRomCurve3(spine.map(p => new THREE.Vector3(...p))), at = new THREE.Vector3(), way = new THREE.Vector3(), turn = new THREE.Quaternion(), y = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 24; i++) { curve.getPointAt(i / 23, at); curve.getTangentAt(i / 23, way); turn.setFromUnitVectors(y, way); const w = 1.75 - i * .03; s.add(new THREE.CylinderGeometry(w, w * .86, 1.7, 10).applyQuaternion(turn).translate(at.x, at.y, at.z), BONE); s.add(new THREE.ConeGeometry(.6, 3.2, 5).rotateX(-1.9).translate(at.x, at.y, at.z - 2.4), GRIME); }
  for (let i = 0; i < 9; i++) { const h = 36 - i * 2.7, w = 9.4 + Math.sin((i + 1) / 9 * Math.PI) * 2.6, d = 8 + Math.sin((i + 1) / 9 * Math.PI) * 2, end = i < 6; for (const side of [-1, 1]) bone([[side * 1.2, h, -2.6], [side * w * .72, h + .6, -4.6], [side * w, h - 2.2, 1], [side * w * .74, h - 4.4, d], ...(end ? [[side * 1.2, h - 4.8, d + 1.6] as V3] : [])], .62, .46, 18); }
  s.add(new THREE.BoxGeometry(2.6, 17, 1.1, 2, 6, 1).rotateX(.1).translate(0, 23.6, 9.4), BONE);
  // The hips, just clear of the water.
  for (const side of [-1, 1]) bone([[side * 1, 5, -3], [side * 7, 7.4, -3], [side * 9.4, 4, 0], [side * 6, -1, 3]], 2.1, 1.3, 14);
  const arm = (side: number, shoulder: V3, elbow: V3, wrist: V3, reach: V3, spread: V3, curl: number) => {
    bone([[side * .8, 38, 3.4], [side * 6, 40, 3.4], shoulder], .9); s.add(new THREE.SphereGeometry(2.1, 14, 10).translate(...shoulder), BONE);
    bone([shoulder, elbow], 1.35, 1.1); s.add(new THREE.SphereGeometry(1.7, 12, 8).translate(...elbow), BONE); for (const o of [-.75, .75]) bone([[elbow[0] + o, elbow[1], elbow[2]], [wrist[0] + o * .8, wrist[1], wrist[2]]], .72, .66);
    const f = new THREE.Vector3(...reach).normalize(), u = new THREE.Vector3(...spread).normalize(), palm = f.clone().cross(u); s.add(new THREE.SphereGeometry(1.5, 10, 8).scale(1.1, 1, 1).translate(...wrist), GRIME);
    for (let k = 0; k < 5; k++) { const o = k - 2, thumb = k === 4, base = new THREE.Vector3(...wrist).addScaledVector(u, (thumb ? 2.2 : o) * 1), long = thumb ? 5 : 8.4 - Math.abs(o + .5) * .7; let from = base.clone(), bend = thumb ? .3 : .05; for (let j = 0; j < 4; j++) { const step = long * [.42, .3, .2, .16][j], dir = f.clone().multiplyScalar(Math.cos(bend)).addScaledVector(palm, Math.sin(bend)).addScaledVector(u, (thumb ? .75 : o * .16) * (j < 2 ? 1 : .4)).normalize(), to = from.clone().addScaledVector(dir, step); bone([[from.x, from.y, from.z], [to.x, to.y, to.z]], .52 - j * .07, .46 - j * .08, 5); from = to; bend += curl; } }
  };
  arm(1, [11, 38.5, 1.4], [20, 48, 6], [17, 63, 9], [-.12, 1, .12], [1, .12, .1], .34); arm(-1, [-11, 38, 1.4], [-20, 25, 8], [-19, 10, 24], [.06, -.5, 1], [-1, 0, .1], .3);
  skull(s, new THREE.Matrix4().compose(new THREE.Vector3(0, 53, 5.4), new THREE.Quaternion().setFromEuler(new THREE.Euler(.16, 0, .07)), new THREE.Vector3(8.2, 8.2, 8.2)), '#7dffa0'); s.glows.push({ x: 0, y: 28, z: 0, size: 34, color: '#1c7a46' });
  return s;
}
/** Arms out of deep water, each rising, leaning and curling at its tip, with lit suckers along its inside. */
export function kraken(moon: V3, arms: readonly { x: number; z: number; height: number; lean: number; curl: number; thick: number }[]) {
  const s = beast(moon, '#28d0b8', '#b8b4ff');
  arms.forEach(({ x, z, height: h, lean, curl, thick }) => {
    const dx = Math.cos(lean), dz = Math.sin(lean), line: V3[] = [[0, -5], [.1, h * .2], [h * .04, h * .45], [h * .16, h * .7], [h * .34, h * .87], [h * .52, h * .9]].map(([a, y]) => [x + dx * a, y, z + dz * a] as const);
    for (let k = 1; k <= 7; k++) { const a = k / 7 * Math.PI * 1.75 * curl, r = h * .15 * (1 - k * .085); line.push([x + dx * (h * .52 + Math.sin(a) * r), h * .9 - h * .15 + Math.cos(a) * r, z + dz * (h * .52 + Math.sin(a) * r)]); }
    const wide = (t: number) => thick * (1 - t * .93) ** .8;
    s.add(limb(line, wide, 74, 14), (px, py, pz) => { const spot = Math.sin(px * 1.9 + py * .7) * Math.sin(pz * 1.7 - py * 1.1); return spot > .62 ? '#c25bd8' : spot < -.55 ? '#38206e' : '#6a3a9c'; });
    const curve = new THREE.CatmullRomCurve3(line.map(p => new THREE.Vector3(...p))), at = new THREE.Vector3(), way = new THREE.Vector3(), side = new THREE.Vector3(-dz, 0, dx), out = new THREE.Vector3(), turn = new THREE.Quaternion(), front = new THREE.Vector3(0, 0, 1);
    for (let k = 0; k < 30; k++) { const t = .13 + k / 30 * .8; curve.getPointAt(t, at); curve.getTangentAt(t, way); out.copy(side).cross(way).normalize().negate(); if (out.x * dx + out.z * dz < 0 && t < .3) out.negate(); for (const o of [-1, 1]) { const r = wide(t) * .3, q = out.clone().addScaledVector(side, o * .55).normalize(); turn.setFromUnitVectors(front, q); const p = at.clone().addScaledVector(q, wide(t) * 1.01); s.add(new THREE.RingGeometry(r * .42, r, 10).applyQuaternion(turn).translate(p.x, p.y, p.z), '#66ffdf', { lit: .95 }); if (k % 2) s.glows.push({ x: p.x, y: p.y, z: p.z, size: r * 5, color: '#1fae98' }); } }
  });
  return s;
}
/** A web hung between two walls `half` metres either side, `tall` metres high and low in its middle, with its owner on it. It faces +z. */
export function towerWeb(moon: V3, half: number, tall: number) {
  const s = beast(moon, '#8a5cff', '#e8e6ff'), spokes = 22, thread = (a: V3, b: V3, r: number) => s.add(limb([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - Math.hypot(a[0] - b[0], a[1] - b[1]) * .03, (a[2] + b[2]) / 2], b], () => r, 3, 4), '#dfe4ff', { lit: .5 });
  const ends = Array.from({ length: spokes }, (_, i) => { const a = i / spokes * Math.PI * 2 + .1, c = Math.cos(a), q = Math.sin(a), k = Math.min(1 / Math.max(1e-3, Math.abs(c)), 1.25); return [c * half * (Math.abs(c) > .55 ? k : 1.0), q * tall * (q > 0 ? .72 : .62)] as const; });
  for (const [x, y] of ends) thread([0, 0, 0], [x, y, 0], .16);
  for (let ring = 1; ring <= 11; ring++) for (let i = 0; i < spokes; i++) { const k = (ring + i / spokes * .9) / 12.2, a = ends[i], b = ends[(i + 1) % spokes], l = (ring + (i + 1) / spokes * .9) / 12.2; thread([a[0] * k, a[1] * k, 0], [b[0] * l, b[1] * l, 0], .1); if ((i + ring) % 2) s.glows.push({ x: a[0] * k, y: a[1] * k, z: 0, size: 1.5, color: '#9fb4ff' }); }
  const X = 9, Y = 7, fur = (_x: number, y: number) => Math.sin(y * 9) > .2 ? '#3a2a4c' : '#251a34';
  s.add(new THREE.SphereGeometry(8, 28, 20).scale(1, 1.18, .82).translate(X, Y + 11, 5.6), (x, y, z) => z > 9.4 && Math.abs(x - X) < (Math.abs(y - Y - 11) * .55 + .5) && Math.abs(y - Y - 11) < 4.6 ? '#ff4a2a' : fur(x, y)); s.add(new THREE.SphereGeometry(5, 22, 16).scale(1, .95, .8).translate(X, Y - 1.2, 5), fur);
  for (const side of [-1, 1]) for (let k = 0; k < 4; k++) { const up = [1.15, .45, -.35, -1.1][k], reach = [23, 22, 21, 24][k]; s.add(limb([[X + side * 3, Y - .5 + up, 5], [X + side * reach * .42, Y + up * 9 + 4, 14], [X + side * reach * .78, Y + up * 17, 7], [X + side * reach, Y + up * 23, .6]], t => 1.15 - t * .85, 20, 8), (x, y) => Math.sin(Math.hypot(x - X, y - Y) * .9) > .5 ? '#6a4a88' : '#2c203c'); }
  for (const [x, y, r] of [[-1.3, 0, .95], [1.3, 0, .95], [-3, .9, .6], [3, .9, .6], [-1.1, 1.8, .5], [1.1, 1.8, .5], [-2.5, 2.3, .4], [2.5, 2.3, .4]] as const) { s.add(new THREE.SphereGeometry(r, 10, 8).translate(X + x, Y - 1.8 + y, 8.8 - Math.abs(x) * .35), '#ff3a26', { lit: 1.7 }); s.glows.push({ x: X + x, y: Y - 1.8 + y, z: 10, size: r * 5, color: '#ff2a1a' }); }
  for (const side of [-1, 1]) s.add(limb([[X + side * 1.2, Y - 4, 8], [X + side * 1.7, Y - 6.4, 9.4], [X + side * .5, Y - 8, 9]], t => .75 - t * .68, 8, 7), '#d8c8a8');
  return s;
}
export function beastPaint() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { level: { value: 1 }, haze: { value: new THREE.Color() }, fogNear: { value: 200 }, fogFar: { value: 850 } },
    vertexShader: `attribute vec3 color; varying vec3 vTint; varying float vDepth;
      void main() { vec4 view = modelViewMatrix * vec4(position, 1.0); vDepth = -view.z; vTint = color; gl_Position = projectionMatrix * view; }`,
    fragmentShader: `uniform float level, fogNear, fogFar; uniform vec3 haze; varying vec3 vTint; varying float vDepth;
      void main() { gl_FragColor = vec4(mix(vTint * level, haze, .8 * smoothstep(fogNear, fogFar, vDepth)), 1.0); }`,
  });
}
