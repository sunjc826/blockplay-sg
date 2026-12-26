import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Glow } from './christmas-lights';

/**
 * What the Lunar New Year decorations are made of (lunar-lights.ts puts them up, lunar-layouts.ts says where). Each is modelled about its own foot
 * or hook, and whatever stands within a player's reach is thin, or too low to crouch behind, because none of it stops a shot.
 */
const RED = '#e01b1f', HOT = '#ff5a1c', GOLD = '#ffc545', PALE = '#efe4ff', LEAF = '#2f9a3f', PINK = '#ff8fae';
type Paint = (x: number, y: number, z: number) => string;

export type Silks = ReturnType<typeof silks>;
/** Pieces of lit silk gathered into one coloured mesh. */
export function silks() {
  const parts: THREE.BufferGeometry[] = [], glows: Glow[] = [];
  const add = (geometry: THREE.BufferGeometry, color: string | Paint) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.getAttribute('position'), out = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { c.set(typeof color === 'string' ? color : color(p.getX(i), p.getY(i), p.getZ(i))); out.set([c.r, c.g, c.b], i * 3); }
    g.deleteAttribute('uv'); g.deleteAttribute('normal'); g.setAttribute('color', new THREE.BufferAttribute(out, 3)); parts.push(g);
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string | Paint) => add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color);
  return { glows, add, box, geometry() { const g = mergeGeometries(parts, false)!; parts.forEach(p => p.dispose()); return g; } };
}
/** A round lantern: ribbed silk, gold caps and a tassel. */
export function roundLantern(s: ReturnType<typeof silks>, x: number, y: number, z: number, r: number, detail = 10) {
  s.add(new THREE.SphereGeometry(r, detail, 6).scale(1, .84, 1).translate(x, y, z), (_x, py) => { const v = Math.abs(py - y) / (r * .84); return v > .8 ? '#c01016' : v > .35 ? '#f0281e' : '#ff5526'; });
  for (const side of [-1, 1]) s.add(new THREE.CylinderGeometry(r * .36, r * .36, r * .16, 8).translate(x, y + side * r * .86, z), GOLD);
  s.add(new THREE.CylinderGeometry(r * .05, r * .14, r * .95, 5).translate(x, y - r * 1.4, z), '#e8202a'); s.glows.push({ x, y, z, size: r * 4.6, color: '#ff4a22' });
}
/** Five petals and an eye on each face, so one does for both sides. */
export function flower(s: ReturnType<typeof silks>, x: number, y: number, z: number, r: number, color: string) {
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 + x; s.add(new THREE.SphereGeometry(1, 6, 3).scale(r * .4, r * .58, r * .3).translate(0, r * .52, 0).rotateZ(a).translate(x, y, z), i % 2 ? color : '#ffb9c8'); }
  for (const side of [-1, 1]) s.add(new THREE.SphereGeometry(r * .26, 5, 3).translate(x, y, z + side * r * .24), '#ffe27a');
}
/** A beam across a road: two swags of red silk with a gold hem, a round of light at each end and the middle, flowers along the top, and pale cubes below. */
export function beam(half: number) {
  const s = silks(), at = (x: number) => .55 * Math.abs(Math.cos(x / half * Math.PI)) ** 1.6 - .28, N = 48, depth = .22;
  for (let i = 0; i < N; i++) {
    const x0 = (i / N * 2 - 1) * half, x1 = ((i + 1) / N * 2 - 1) * half, y0 = at(x0), y1 = at(x1), slab = (lo: number, hi: number, d: number, color: string) => {
      const g = new THREE.BoxGeometry(x1 - x0, 1, d * 2), p = g.getAttribute('position'); for (let k = 0; k < p.count; k++) { const right = p.getX(k) > 0, up = p.getY(k) > 0; p.setXYZ(k, right ? x1 : x0, (right ? y1 : y0) + (up ? hi : lo), p.getZ(k)); } s.add(g, color); };
    // Bulbs stand upright inside the silk, so it is lit in bars.
    slab(-.3, .3, depth, i % 2 ? RED : HOT); slab(-.38, -.3, depth + .03, GOLD); slab(.3, .36, depth + .03, GOLD);
    if (i % 2 === 0) s.glows.push({ x: x0, y: y0, z: 0, size: 1.5, color: '#ff3a18' });
  }
  for (const x of [-half, 0, half]) for (const side of [-1, 1]) {
    const z = side * (depth + .1), y = at(x); s.add(new THREE.CylinderGeometry(.62, .62, .1, 20).rotateX(Math.PI / 2).translate(x, y, z), RED);
    s.add(new THREE.TorusGeometry(.6, .06, 4, 16).translate(x, y, z), GOLD); s.add(new THREE.TorusGeometry(.26, .05, 4, 10).translate(x, y, z + side * .06), GOLD);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; s.add(new THREE.BoxGeometry(.06, .26, .05).translate(0, .43, 0).rotateZ(a).translate(x, y, z + side * .06), GOLD); }
    s.glows.push({ x, y, z, size: 2.6, color: '#ff6a24' });
  }
  const blooms = Math.round(half * 1.7); for (let i = 0; i < blooms; i++) {
    const x = ((i + .5) / blooms * 2 - 1) * (half - .7), y = at(x) + .5, big = i % 3 === 1;
    flower(s, x, y + (big ? .16 : 0), 0, big ? .44 : .32, i % 2 ? PINK : '#ff6d74');
    for (const dx of [-.34, .34]) s.add(new THREE.SphereGeometry(1, 5, 4).scale(.3, .13, .16).rotateZ(dx * 2).translate(x + dx, y - .1, 0), LEAF); s.glows.push({ x, y, z: 0, size: 1, color: '#ff8a7a' });
  }
  for (const f of [-.78, -.4, 0, .4, .78]) { const x = f * half, y = at(x) - 1.25; s.box(.02, .95, .02, x, y + .72, 0, '#7a4a34'); s.box(.52, .52, .52, x, y, 0, (_x, py) => Math.abs(py - y) > .25 ? '#d9c4f4' : PALE); for (const e of [-.27, .27]) s.box(.57, .04, .57, x, y + e, 0, '#b483d8'); s.glows.push({ x, y, z: 0, size: 1.9, color: '#cda8ff' }); }
  return s;
}
/** A string of round lanterns over a road, a coin between each two. */
export function lanternString(half: number) {
  const s = silks(), sag = (x: number) => -.8 * (1 - (x / half) ** 2), n = 5;
  for (let i = 0; i < 16; i++) { const a = (i / 16 * 2 - 1) * half, b = ((i + 1) / 16 * 2 - 1) * half, g = new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(a, sag(a), 0), new THREE.Vector3(b, sag(b), 0)), 1, .015, 3); s.add(g, '#5b2c20'); }
  for (let i = 0; i < n; i++) { const x = ((i + .5) / n * 2 - 1) * half; roundLantern(s, x, sag(x) - .72, 0, .52); }
  for (let i = 1; i < n; i++) { const x = (i / n * 2 - 1) * half, y = sag(x) - .42; s.add(new THREE.TorusGeometry(.24, .07, 5, 16).translate(x, y, 0), GOLD); s.add(new THREE.BoxGeometry(.15, .15, .05).translate(x, y, 0), '#ff9f2a'); s.glows.push({ x, y, z: 0, size: 1, color: GOLD }); }
  return s;
}
/** Orchard Road's: a branch of plum blossom across the road from each side, coins and small lanterns hung from it. */
export function blossomString(half: number) {
  const s = silks(), sag = (x: number) => -.7 * (1 - (x / half) ** 2), n = Math.round(half * 5);
  for (let i = 0; i < 16; i++) { const a = (i / 16 * 2 - 1) * half, b = ((i + 1) / 16 * 2 - 1) * half; s.add(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(a, sag(a), 0), new THREE.Vector3(b, sag(b), 0)), 1, .03, 4), '#7a4636'); }
  for (let i = 0; i < n; i++) { const x = ((i + .5) / n * 2 - 1) * half, y = sag(x) + Math.sin(i * 2.4) * .3; s.add(new THREE.OctahedronGeometry(.13 + i % 3 * .05).scale(1, .75, .7).translate(x, y, Math.cos(i * 2.4) * .16), ['#ff9dba', '#ffd0dc', '#ff6f98'][i % 3]); if (i % 2) s.glows.push({ x, y, z: 0, size: .6, color: '#ff9fbf' }); }
  for (const f of [-.75, -.38, 0, .38, .75]) { const x = f * half, y = sag(x) - .95; s.box(.012, .6, .012, x, y + .6, 0, '#7a4636'); if (Math.abs(f) === .38) { s.add(new THREE.TorusGeometry(.3, .08, 5, 18).translate(x, y, 0), GOLD); s.box(.18, .18, .05, x, y, 0, '#ff9f2a'); s.glows.push({ x, y, z: 0, size: 1.6, color: GOLD }); } else roundLantern(s, x, y, 0, .4); }
  return s;
}
/** What holds a beam up: thin legs to above head height, and a column of lit red silk on them. */
export function column(height: number) {
  const s = silks(), low = 2.7, top = height + .9;
  for (const [x, z] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) s.box(.035, top, .035, x, top / 2, z, '#8a1c1a');
  for (let y = .5; y < low; y += .55) for (const r of [0, 1]) s.add(new THREE.BoxGeometry(.36, .02, .02).rotateZ(y % 1.1 > .55 ? .6 : -.6).translate(0, y, .17).rotateY(r * Math.PI / 2), '#8a1c1a');
  for (let y = low; y < top - .3; y += .3) s.box(.3, .26, .3, 0, y + .15, 0, Math.round((y - low) / .3) % 2 ? RED : HOT);
  s.box(.42, .07, .42, 0, low, 0, GOLD); s.box(.42, .07, .42, 0, top - .28, 0, GOLD); for (let y = low + .4; y < top; y += .8) s.glows.push({ x: 0, y, z: 0, size: 1.6, color: '#ff3a18' });
  return s;
}
/** Small motifs of lit wire that hang among the fairy lights: a mandarin orange, a coin and a red packet. */
export function motif(kind: number) {
  const s = silks();
  if (kind === 0) { s.add(new THREE.SphereGeometry(.42, 12, 8).scale(1, .9, 1), (_x, y) => y > .2 ? '#ffb02e' : '#ff8a12'); for (const side of [-1, 1]) s.add(new THREE.SphereGeometry(1, 6, 4).scale(.26, .09, .13).rotateZ(side * .5).translate(side * .2, .45, 0), LEAF); s.glows.push({ x: 0, y: 0, z: 0, size: 2, color: '#ff9a2a' }); }
  if (kind === 1) { s.add(new THREE.TorusGeometry(.36, .1, 6, 22), GOLD); s.box(.24, .24, .08, 0, 0, 0, '#ff8f1f'); s.glows.push({ x: 0, y: 0, z: 0, size: 2, color: GOLD }); }
  if (kind === 2) { s.box(.5, .74, .1, 0, 0, 0, RED); for (const side of [-1, 1]) { s.add(new THREE.CylinderGeometry(.13, .13, .03, 12).rotateX(Math.PI / 2).translate(0, .04, side * .06), GOLD); s.box(.5, .035, .03, 0, .2, side * .05, GOLD); } s.glows.push({ x: 0, y: 0, z: 0, size: 2, color: '#ff4a2a' }); }
  return s;
}

/** Red cloth draped over a shopfront, a rosette in the middle and a lantern at each end: flat against the wall behind it. */
export function swag() {
  const s = silks(), half = 2, N = 24, hem = (x: number) => -.22 - .42 * Math.abs(Math.sin(x / half * Math.PI));
  for (let i = 0; i < N; i++) {
    const x0 = (i / N * 2 - 1) * half, x1 = ((i + 1) / N * 2 - 1) * half, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([x0, hem(x0), .05, x1, hem(x1), .05, x1, 0, 0, x0, hem(x0), .05, x1, 0, 0, x0, 0, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(18).fill(0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); s.add(g, i % 3 ? RED : '#c21218');
  }
  s.box(half * 2, .06, .04, 0, 0, .03, GOLD); flower(s, 0, -.3, .09, .3, '#ff4a3c');
  for (const side of [-1, 1]) { s.box(.02, .3, .02, side * 1.75, -.2, .22, '#5b2c20'); roundLantern(s, side * 1.75, -.62, .24, .24, 8); }
  return s;
}
/** A blossom tree of silk and light: a trunk no wider than a hand, and everything else overhead. */
export function blossomTree() {
  const s = silks(), limb = (points: [number, number, number][], r: number) => s.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), points.length * 3, r, 5), '#6a3f33');
  limb([[0, 0, 0], [.1, 1.1, .04], [-.06, 2.1, -.05], [.05, 3, 0]], .085);
  for (let b = 0; b < 9; b++) {
    const a = b * 2.399963, low = 2.35 + b % 3 * .35, reach = 1.5 + b % 4 * .24, rise = .9 + b % 5 * .3, tip: [number, number, number] = [Math.cos(a) * reach, low + rise, Math.sin(a) * reach];
    limb([[0, low - .2, 0], [tip[0] * .5, low + rise * .35, tip[2] * .5], tip], .03);
    for (let k = 0; k < 15; k++) {
      const q = k * 2.399963 + b, r = .62 * Math.sqrt((k + .5) / 15), at = .35 + .65 * ((k * .618034) % 1), x = tip[0] * at + Math.cos(q) * r, y = low + rise * at + Math.sin(q * 1.7) * .34 + .1, z = tip[2] * at + Math.sin(q) * r;
      s.add(new THREE.OctahedronGeometry(.15 + k % 3 * .035).scale(1, .7, 1).translate(x, y, z), ['#ff9dba', '#ffc3d2', '#ff7fa4'][k % 3]); if (k % 3 === 0) s.glows.push({ x, y, z, size: .5, color: '#ff9fbf' });
    }
  }
  return s;
}
/** A mandarin orange tree in a red pot, knee high. */
export function orangePot() {
  const s = silks(); s.add(new THREE.CylinderGeometry(.19, .14, .26, 10).translate(0, .13, 0), '#c9161c'); s.add(new THREE.CylinderGeometry(.21, .21, .05, 10).translate(0, .26, 0), GOLD);
  s.add(new THREE.CylinderGeometry(.018, .024, .2, 5).translate(0, .34, 0), '#5a3a26');
  // Clumps of leaf in two greens, with the fruit half hidden among them.
  for (let i = 0; i < 22; i++) { const y = 1 - (i + .5) / 11, r = Math.sqrt(1 - y * y), a = i * 2.399963; s.add(new THREE.OctahedronGeometry(.13, 0).scale(1, .72, 1).rotateY(a * 3).translate(Math.cos(a) * r * .19, .6 + y * .21, Math.sin(a) * r * .19), i % 3 ? '#1c5a2a' : '#2f7d38'); }
  for (let i = 0; i < 13; i++) { const y = .95 - (i + .5) / 6.8, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.399963 + 1; s.add(new THREE.OctahedronGeometry(.043, 1).translate(Math.cos(a) * r * .285, .59 + y * .28, Math.sin(a) * r * .285), '#ff8412'); }
  s.glows.push({ x: 0, y: .6, z: 0, size: .8, color: '#ff9a3a' }); return s;
}
/** Three round lanterns one above another on a pole, the largest lowest. */
export function lanternTower() {
  const s = silks(); s.add(new THREE.CylinderGeometry(.05, .07, 10, 6).translate(0, 5, 0), '#8a1c1a');
  for (const [y, r] of [[4.5, 1.5], [7.25, 1.08], [9.2, .74]]) { roundLantern(s, 0, y, 0, r, 18); s.glows.push({ x: 0, y, z: 0, size: r * 5.4, color: '#ff5a24' }); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; s.add(new THREE.TorusGeometry(r * 1.005, .018, 3, 14, Math.PI * .8).rotateZ(-Math.PI * .4).scale(1, .84, 1).rotateY(a).translate(0, y, 0), GOLD); } }
  return s;
}
/** A lotus of silk that floats. */
export function lotus() {
  const s = silks();
  for (const [n, long, lift, color] of [[9, 1.45, .32, '#ff6f9c'], [8, 1.1, .8, '#ff9dbb'], [6, .7, 1.25, '#ffd0dc']] as const) for (let i = 0; i < n; i++) s.add(new THREE.SphereGeometry(1, 7, 5).scale(long * .5, .06, .3).translate(long * .55, 0, 0).rotateZ(lift).rotateY((i + n * .13) * Math.PI * 2 / n).translate(0, .2, 0), color);
  for (let i = 0; i < 5; i++) s.add(new THREE.CylinderGeometry(.8, .8, .03, 12).translate(Math.cos(i * 1.257) * 1.25, .03, Math.sin(i * 1.257) * 1.25), '#2f8f4e');
  s.add(new THREE.SphereGeometry(.24, 9, 6).translate(0, .55, 0), '#ffe27a'); s.glows.push({ x: 0, y: .6, z: 0, size: 3.6, color: '#ff8fb4' }, { x: 0, y: .6, z: 0, size: 1.2, color: '#ffe27a' }); return s;
}
/** A round of light on two thin legs, for one large word (`PAPERS`) to stand in the middle of. */
export const WORD_HEIGHT = 4.1;
export function wordRing() {
  const s = silks(), r = 1.7; for (const x of [-.7, .7]) s.add(new THREE.CylinderGeometry(.035, .045, WORD_HEIGHT - 1.5, 6).translate(x, (WORD_HEIGHT - 1.5) / 2, 0), '#8a1c1a');
  s.add(new THREE.TorusGeometry(r, .07, 6, 44).translate(0, WORD_HEIGHT, 0), GOLD); s.add(new THREE.TorusGeometry(r - .17, .035, 5, 44).translate(0, WORD_HEIGHT, 0), '#ff3b2a');
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; s.glows.push({ x: Math.cos(a) * r, y: WORD_HEIGHT + Math.sin(a) * r, z: 0, size: .55, color: '#ffc35a' }); }
  for (let i = 0; i < 9; i++) { const a = Math.PI * (1.12 + i / 8 * .76); flower(s, Math.cos(a) * (r + .06), WORD_HEIGHT + Math.sin(a) * (r + .06), 0, i % 2 ? .3 : .4, i % 3 ? PINK : '#ff5f5f'); }
  s.glows.push({ x: 0, y: WORD_HEIGHT, z: 0, size: 4.4, color: '#ff4a22' }); return s;
}
/** A lion dance on its poles, caught still: two thin rows of steel, and the lion rearing on the tallest. */
export function lionOnPoles() {
  const s = silks(), top = 2.45, WOOL = '#fff4dc', AMBER = '#ffc02e';
  for (const [x, z, h] of [[-3.4, -.45, 1.0], [-3.4, .45, 1.0], [-2.2, -.45, 1.7], [-2.2, .45, 1.7], [-.75, -.4, top], [-.75, .4, top], [.75, -.4, top], [.75, .4, top], [2.3, 0, 1.8], [3.5, 0, 1.1]]) { s.add(new THREE.CylinderGeometry(.04, .05, h, 6).translate(x, h / 2, z), '#aeb4b8'); s.add(new THREE.CylinderGeometry(.19, .19, .06, 10).translate(x, h, z), RED); }
  // The two dancers' legs: gold trousers with two ruffs of wool.
  for (const x of [-.75, .75]) for (const z of [-.36, .36]) { s.add(new THREE.CylinderGeometry(.17, .13, 1.0, 8).translate(x, top + .62, z), AMBER); for (const h of [.28, .56]) s.add(new THREE.TorusGeometry(.15, .075, 5, 10).rotateX(Math.PI / 2).translate(x, top + h, z), WOOL); s.add(new THREE.BoxGeometry(.36, .13, .19).translate(x + .06, top + .09, z), '#c8161e'); }
  // The cloth is one long drape over both of them, scaled in red and gold, with a deep hem of wool.
  const spine = new THREE.CatmullRomCurve3([[-1.5, top + 1.05], [-1.0, top + 1.62], [-.2, top + 1.5], [.55, top + 1.72], [1.15, top + 1.95]].map(([x, y]) => new THREE.Vector3(x, y, 0))), N = 22, M = 12, rows = Array.from({ length: N + 1 }, (_, i) => { const c = spine.getPoint(i / N), w = .56 - .2 * Math.max(0, .18 - i / N) / .18; return Array.from({ length: M + 1 }, (_, k) => { const a = (k / M - .5) * Math.PI * 1.06; return new THREE.Vector3(c.x, c.y - (1 - Math.cos(a)) * .78, Math.sin(a) * w); }); });
  for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) {
    const [a, b, c, d] = [rows[i][k], rows[i + 1][k], rows[i + 1][k + 1], rows[i][k + 1]], g = new THREE.BufferGeometry().setFromPoints([a, b, c, a, c, d]); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(18).fill(0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2));
    const middle = Math.abs(k - M / 2 + .5) < 1; s.add(g, middle ? AMBER : (i + k) % 2 ? '#d9181f' : (i * 2 + k) % 5 === 0 ? '#ffb52e' : '#f0352a');
  }
  for (let i = 0; i <= N; i++) { for (const k of [0, M]) { const p = rows[i][k]; s.add(new THREE.SphereGeometry(.085, 6, 4).scale(1, 1.6, 1).translate(p.x, p.y - .06, p.z), WOOL); } if (i % 2 === 0) { const p = rows[i][M / 2]; s.add(new THREE.SphereGeometry(.07, 6, 4).translate(p.x, p.y + .04, 0), WOOL); } }
  for (let k = 0; k < 5; k++) s.add(new THREE.SphereGeometry(.1 - k * .008, 7, 5).translate(-1.55 - k * .1, top + 1.2 + k * .13, 0), k % 2 ? AMBER : WOOL);
  // The head, far too big for the body, as they are: a domed brow with a horn, mirror-round eyes under brows of wool, and a wide mouth open over a beard.
  const x0 = 1.55, y0 = top + 2.15, put = (g: THREE.BufferGeometry, x: number, y: number, z: number, color: string | Paint) => s.add(g.rotateZ(.12).translate(x0 + x, y0 + y, z), color);
  put(new THREE.SphereGeometry(.78, 18, 12, 0, Math.PI * 2, 0, Math.PI * .62).scale(.92, 1, 1), 0, -.12, 0, '#e8201f');
  put(new THREE.SphereGeometry(.3, 12, 8).scale(1, .72, 1.25), .66, .02, 0, '#ff9a1f'); put(new THREE.SphereGeometry(.13, 8, 6), .95, .04, 0, '#ff4a3c');
  put(new THREE.CylinderGeometry(.74, .7, .14, 18).scale(1, 1, .98), .14, -.3, 0, AMBER); put(new THREE.CylinderGeometry(.62, .56, .3, 16), .12, -.5, 0, '#4a090c'); put(new THREE.CylinderGeometry(.66, .5, .16, 18), .16, -.72, 0, '#e8201f'); put(new THREE.TorusGeometry(.65, .05, 5, 20).rotateX(Math.PI / 2), .16, -.64, 0, AMBER);
  put(new THREE.SphereGeometry(.3, 10, 6).scale(1.2, .2, .8), .4, -.58, 0, '#ff6f7c');
  for (let i = -4; i <= 4; i++) { const a = i * .24; put(new THREE.BoxGeometry(.05, .1, .1), .14 + Math.cos(a) * .68, -.41, Math.sin(a) * .66, '#fffdf2'); for (let k = 0; k < 3; k++) put(new THREE.SphereGeometry(.085 - k * .016, 6, 4).scale(1, 1.5, 1), .16 + Math.cos(a) * .6, -.88 - k * .17, Math.sin(a) * .58, WOOL); }
  for (const z of [-1, 1]) {
    put(new THREE.CylinderGeometry(.27, .27, .1, 16).rotateZ(Math.PI / 2 - .35).rotateY(-z * .5), .6, .3, z * .36, AMBER); put(new THREE.SphereGeometry(.21, 12, 9), .62, .31, z * .37, '#fffdf2'); put(new THREE.SphereGeometry(.115, 9, 7), .765, .32, z * .42, '#17110f');
    for (let k = 0; k < 6; k++) put(new THREE.SphereGeometry(.095, 6, 4), .57 - k * .05, .56 + Math.sin(k / 5 * Math.PI) * .1, z * (.12 + k * .1), WOOL);
    put(new THREE.SphereGeometry(.26, 9, 6).scale(.5, 1, .32).rotateX(z * .95), -.12, .52, z * .72, AMBER); put(new THREE.SphereGeometry(.15, 8, 6).scale(.5, 1, .3).rotateX(z * .95), -.05, .53, z * .75, '#ff8fae');
    for (const [dx, dy, r, c] of [[.3, -.06, .15, '#3fb56a'], [.02, .1, .17, '#ffd257'], [-.28, -.08, .15, '#3fb56a']] as const) put(new THREE.TorusGeometry(r, .035, 5, 14), dx, dy, z * (.72 + (dx === .02 ? .03 : -.05)), c);
    for (let k = 0; k < 7; k++) put(new THREE.SphereGeometry(.1, 6, 4), -.5 - (k % 2) * .06, .45 - k * .17, z * (.42 + Math.sin(k / 6 * Math.PI) * .3), WOOL);
  }
  put(new THREE.ConeGeometry(.11, .42, 8).rotateZ(-.25), .12, .98, 0, AMBER); put(new THREE.SphereGeometry(.17, 10, 6).scale(.4, 1, 1), .62, .56, 0, '#ffd257');
  s.glows.push({ x: x0 + .3, y: y0, z: 0, size: 3.2, color: '#ff7a3a' }, { x: 0, y: top + 1.3, z: 0, size: 3.2, color: '#ff5a2a' }); return s;
}
/** What residents tie up under a block, along x and down from its ceiling at 0: lanterns, strings of blossom, and pineapples of folded paper or, in the newer towns, coins. */
export function deckSet(length: number, homemade: boolean) {
  const s = silks(), half = length / 2;
  for (const z of [-1.15, 1.15]) for (let i = 0; i < 4; i++) { const x = ((i + .5) / 4 * 2 - 1) * half; s.box(.012, .25, .012, x, -.12, z, '#5b2c20'); roundLantern(s, x, -.45, z, .26, 9); }
  for (const z of [-1.6, 0, 1.6]) for (let i = 0; i < length * 5; i++) { const x = -half + i / 5, y = -.1 - .16 * Math.abs(Math.sin(i * .42)); s.add(new THREE.OctahedronGeometry(.065).translate(x, y, z), i % 3 ? '#ff8fb0' : '#ffd0dc'); if (i % 5 === 2) for (let k = 1; k < 4; k++) s.add(new THREE.OctahedronGeometry(.05).translate(x, y - k * .12, z), '#ff8fb0'); }
  for (let i = 0; i < 5; i++) {
    const x = ((i + .5) / 5 * 2 - 1) * half, y = -.62 - i % 2 * .12; s.box(.008, -y, .008, x, y / 2, 0, '#cfc8ba');
    if (homemade) { s.add(new THREE.SphereGeometry(.15, 8, 6).scale(1, 1.25, 1).translate(x, y - .15, 0), (px, py) => Math.sin(px * 60) * Math.sin(py * 50) > 0 ? '#ffc02e' : '#f0951a'); for (let k = 0; k < 5; k++) s.add(new THREE.ConeGeometry(.035, .22, 4).rotateZ((k - 2) * .35).translate(x + (k - 2) * .035, y + .1, 0), LEAF); }
    else { s.add(new THREE.TorusGeometry(.14, .045, 5, 14).translate(x, y - .1, 0), GOLD); s.box(.09, .09, .03, x, y - .1, 0, '#ff9f2a'); }
  }
  for (let i = 0; i < length * 2; i++) for (const z of [-1.7, 1.7]) s.glows.push({ x: -half + i / 2, y: -.08, z, size: .3, color: i % 2 ? '#ffc766' : '#ff7a5a' });
  return s;
}

/** Red paper with gold writing, cut from one picture: long couplets, the diamond that goes on a door, and the words of light for `wordRing`. */
export type Word = '福' | '春' | '吉';
const COUPLETS = ['恭喜发财', '大吉大利', '出入平安', '年年有余'], WORDS: readonly Word[] = ['福', '春', '吉'];
export function papers() {
  const position: number[] = [], uv: number[] = [];
  /** A sheet facing the way `yaw` turns +z, printed on its front only, so that no writing is ever seen backwards. */
  const sheet = (x: number, y: number, z: number, w: number, h: number, yaw: number, [u, v, du, dv]: readonly [number, number, number, number]) => {
    const c = Math.cos(yaw), d = Math.sin(yaw), out = .012, at = (a: number, b: number) => position.push(x + c * a * w / 2 + d * out, y + b * h / 2, z - d * a * w / 2 + c * out), map = (a: number, b: number) => uv.push(u + (a + 1) / 2 * du, v + (b + 1) / 2 * dv);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { at(a, b); map(a, b); }
  };
  const both = (x: number, y: number, z: number, w: number, h: number, yaw: number, part: readonly [number, number, number, number]) => { sheet(x, y, z, w, h, yaw, part); sheet(x, y, z, w, h, yaw + Math.PI, part); };
  return {
    get empty() { return !position.length; },
    couplet(x: number, y: number, z: number, h: number, yaw: number, n: number) { both(x, y, z, h * .25, h, yaw, [n % 4 / 8, 0, 1 / 8, 1]); },
    diamond(x: number, y: number, z: number, size: number, yaw: number, n: number) { both(x, y, z, size, size, yaw, [n % 2 ? .75 : .5, 0, .25, .5]); },
    word(x: number, y: number, z: number, size: number, yaw: number, word: Word) { both(x, y, z, size, size, yaw, [.5 + WORDS.indexOf(word) / 6, .5, 1 / 6, .5]); },
    geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; },
  };
}
export function paperPrint() {
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas'), c = canvas?.getContext('2d'); if (!canvas || !c) return null;
  canvas.width = 1536; canvas.height = 768; c.textAlign = 'center'; c.textBaseline = 'middle'; const font = (px: number, weight = 700) => `${weight} ${px}px "Kaiti SC", "STKaiti", "KaiTi", "Songti SC", "SimSun", "Noto Serif CJK SC", serif`;
  COUPLETS.forEach((text, i) => { const x = i * 192; c.fillStyle = '#c9151b'; c.fillRect(x, 0, 192, 768); c.strokeStyle = '#f0bd48'; c.lineWidth = 6; c.strokeRect(x + 12, 12, 168, 744); c.fillStyle = '#ffd76a'; c.font = font(150); [...text].forEach((ch, k) => c.fillText(ch, x + 96, 108 + k * 184)); });
  for (const [i, ch] of ['福', '春'].entries()) { const x = 768 + i * 384 + 192, y = 576; c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillStyle = '#cf161c'; c.fillRect(-130, -130, 260, 260); c.strokeStyle = '#f0bd48'; c.lineWidth = 8; c.strokeRect(-116, -116, 232, 232); c.restore(); c.fillStyle = '#ffd76a'; c.font = font(190); c.fillText(ch, x, y + 6); }
  WORDS.forEach((ch, i) => { const x = 768 + i * 256 + 128, y = 192; c.font = font(226, 900); c.lineJoin = 'round'; c.strokeStyle = '#ff3b1f'; c.lineWidth = 26; c.strokeText(ch, x, y + 4); c.strokeStyle = '#ffe9a0'; c.lineWidth = 12; c.strokeText(ch, x, y + 4); c.fillStyle = '#ffd34f'; c.fillText(ch, x, y + 4); });
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; return texture;
}
