import * as THREE from 'three';
import { silks, type Silks } from './lunar-pieces';

/**
 * What the Hari Raya decorations are made of (raya-lights.ts puts them up). The garlands, crescents and post medallions follow
 * photographs of Geylang Serai's 2025 and 2026 light-ups: flat shapes edged in rope light over a dark painted panel, the
 * same from both sides. No writing and nothing off a mosque.
 */
const GOLD = '#ffc24a', DEEP = '#6e4310', PINK = '#ff4fa3', WINE = '#5c1240', VIOLET = '#a259ff', INDIGO = '#2c1660', BLUE = '#5b7dff', GREEN = '#3fe08a', WARM = '#ffe0a0';
export type P = readonly [x: number, y: number];
/** Rope light laid along a line of points, with a soft glow every so often. */
export function rope(s: Silks, pts: readonly P[], color: string, { closed = false, r = .035, glow = .6, z = 0 } = {}) {
  let since = 0; const n = pts.length - (closed ? 0 : 1);
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], length = Math.hypot(bx - ax, by - ay); if (length < 1e-4) continue;
    s.add(new THREE.CylinderGeometry(r, r, length + r, 3, 1, true).rotateZ(Math.atan2(by - ay, bx - ax) - Math.PI / 2).translate((ax + bx) / 2, (ay + by) / 2, z), color);
    since += length; if (since > .3) { s.glows.push({ x: bx, y: by, z, size: glow, color }); since = 0; }
  }
}
export const panel = (s: Silks, pts: readonly P[], color: string, z = 0) => s.add(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))).translate(0, 0, z), color);
/** A shape with a dark panel in it and rope light round its edge. */
export const edged = (s: Silks, pts: readonly P[], line: string, fill: string, r = .035) => { panel(s, pts, fill); rope(s, pts, line, { closed: true, r }); };
const ring = (x: number, y: number, r: number, n = 12): P[] => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, y + Math.sin(i / n * Math.PI * 2) * r]);

/** Five petals, a second line inside them and a lit eye. */
function bloom(s: Silks, x: number, y: number, r: number, line: string, fill: string, turn = 0) {
  const petals = (k: number, n: number): P[] => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, q = r * k * (.52 + .48 * Math.abs(Math.cos(a * 2.5)) ** .7); return [x + Math.sin(a + turn) * q, y + Math.cos(a + turn) * q]; });
  edged(s, petals(1, 40), line, fill); rope(s, petals(.55, 20), line === PINK ? '#ffb3d6' : '#d9b8ff', { closed: true, r: .02, glow: .3 });
  for (const z of [-.03, .03]) s.add(new THREE.CircleGeometry(r * .17, 8).translate(x, y, z), GOLD); s.glows.push({ x, y, z: 0, size: r * 1.6, color: GOLD });
}
function leaf(s: Silks, x: number, y: number, turn: number, long: number, line = BLUE, fill = INDIGO) {
  const at = (a: number, b: number): P => [x + Math.cos(turn) * a - Math.sin(turn) * b, y + Math.sin(turn) * a + Math.cos(turn) * b], pts: P[] = [];
  for (let i = 0; i <= 6; i++) pts.push(at(i / 6 * long, Math.sin(i / 6 * Math.PI) * long * .24)); for (let i = 5; i > 0; i--) pts.push(at(i / 6 * long, -Math.sin(i / 6 * Math.PI) * long * .24));
  edged(s, pts, line, fill, .028); rope(s, [at(long * .12, 0), at(long * .8, 0)], line, { r: .016, glow: .25 });
}
/** The crescent lies open to its right, with a star or a lantern in its arms. */
function crescent(s: Silks, x: number, y: number, r: number, holds: 'star' | 'lantern') {
  const tilt = -.32, outer: P[] = [], inner: P[] = [], d = .36, q = .8, meet = Math.acos((1 + d * d - q * q) / (2 * d)), meetIn = Math.acos((1 - d * d - q * q) / (2 * d * q));
  for (let i = 0; i <= 26; i++) { const a = meet + (Math.PI * 2 - meet * 2) * i / 26; outer.push([Math.cos(a), Math.sin(a)]); }
  for (let i = 1; i < 20; i++) { const a = Math.PI * 2 - meetIn - (Math.PI * 2 - meetIn * 2) * i / 20; inner.push([d + Math.cos(a) * q, Math.sin(a) * q]); }
  const put = ([a, b]: P): P => [x + (a * Math.cos(tilt) - b * Math.sin(tilt)) * r, y + (a * Math.sin(tilt) + b * Math.cos(tilt)) * r], pts = [...outer, ...inner].map(put);
  edged(s, pts, GOLD, DEEP, .045);
  // Pierced metal: small lit holes over the panel.
  for (let i = 0; i < 26; i++) { const a = Math.PI * (.42 + 1.16 * (i + .5) / 26), k = .92 - (i % 3) * .1 * Math.sin((i + .5) / 26 * Math.PI), [px, py] = put([Math.cos(a) * k, Math.sin(a) * k]); for (const z of [-.02, .02]) s.add(new THREE.CircleGeometry(r * .028, 5).translate(px, py, z), WARM); }
  const [sx, sy] = put([.42, .02]);
  if (holds === 'star') { const star: P[] = Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 + .2, k = r * (i % 2 ? .19 : .46); return [sx + Math.sin(a) * k, sy + Math.cos(a) * k]; }); edged(s, star, GOLD, DEEP, .035); }
  else lamp(s, sx, sy, r * .5, '#d8f4ff', '#4a8cb0');
  s.glows.push({ x: x - r * .5, y, z: 0, size: r * 2.4, color: '#ffae3a' });
}
/** A lantern of pierced metal, seen flat: a ring, a cap, six sides and a foot. */
function lamp(s: Silks, x: number, y: number, h: number, line = GOLD, fill = '#a8641a') {
  const w = h * .3, body: P[] = [[-w * .62, -h * .38], [-w, -h * .12], [-w, h * .2], [0, h * .46], [w, h * .2], [w, -h * .12], [w * .62, -h * .38]].map(([a, b]) => [x + a, y + b]);
  edged(s, body, line, fill, .028); for (const u of [-.36, .36]) rope(s, [[x + w * u, y - h * .36], [x + w * u, y + h * .3]], line, { r: .016, glow: .3 });
  rope(s, [[x - w, y + h * .2], [x + w, y + h * .2]], line, { r: .02 }); rope(s, ring(x, y + h * .54, h * .07, 8), line, { closed: true, r: .018, glow: .2 }); s.glows.push({ x, y, z: 0, size: h * 1.5, color: WARM });
}
/** A garland across a road: a crescent in the middle, a lantern either side of it, flowers among leaves, and a gold spray at each post. */
export function garland(half: number, holds: 'star' | 'lantern' = 'star') {
  const s = silks(), k = Math.min(1, half / 5.8); s.add(new THREE.CylinderGeometry(.012, .012, half * 2, 3, 1, true).rotateZ(Math.PI / 2).translate(0, .75, 0), '#3a3440');
  crescent(s, 0, -.15, 1.12 * k, holds);
  for (const side of [-1, 1]) {
    const X = (a: number) => side * a * k, dir = (a: number) => side > 0 ? a : Math.PI - a;
    lamp(s, X(1.75), -.62, 1.25 * k);
    for (const [a, b, turn, long] of [[2.2, .15, .5, .8], [2.55, -.2, -.7, .75], [3.45, .3, .7, .75], [3.6, -.3, -.6, .8], [4.35, .1, .55, .7], [4.4, -.15, -.5, .7], [2.0, .1, 2.6, .5]] as const) leaf(s, X(a), b, dir(turn), long * k);
    bloom(s, X(2.45), .02, .5 * k, VIOLET, INDIGO, side * .3); bloom(s, X(3.2), .08, .66 * k, PINK, WINE); bloom(s, X(4.02), 0, .56 * k, VIOLET, INDIGO, .4); bloom(s, X(4.7), .1, .44 * k, PINK, WINE, side * .5);
    for (const [turn, long] of [[.75, .75], [.2, .95], [-.4, .7]] as const) leaf(s, X(4.85), .1, dir(turn), long * k, GOLD, DEEP);
  }
  return s;
}
/** What the garland's posts carry: an oval with a flower in it, gold leaves over and a gold hook under. Its own height, foot at y 0. */
export function medallion(height: number) {
  const s = silks(), y = height * .66; s.add(new THREE.CylinderGeometry(.045, .06, height, 6).translate(0, height / 2, 0), '#8d8a98');
  const oval: P[] = Array.from({ length: 22 }, (_, i) => { const a = i / 22 * Math.PI * 2; return [Math.cos(a) * .42 * (1 + .1 * Math.cos(a * 6)), y + Math.sin(a) * .95]; }); edged(s, oval, VIOLET, INDIGO, .035);
  bloom(s, 0, y + .28, .33, PINK, WINE); bloom(s, 0, y - .38, .27, PINK, WINE, .6);
  leaf(s, 0, y + .95, 1.15, .75, GOLD, DEEP); leaf(s, 0, y + .95, 1.99, .75, GOLD, DEEP);
  rope(s, Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1.0 + i / 8 * .95); return [Math.cos(a) * .36, y - .92 + Math.sin(a) * .42] as const; }), GOLD, { r: .045 });
  return s;
}
/** A ketupat: rice in a plaited palm-leaf case, hung by a corner, with its two loose ends. About .4 m across at size 1. */
export function ketupat(tones: readonly [string, string] = ['#6fae28', '#f6e27a']) {
  const s = silks(), h = .26, n = 4;
  // Each side is a square on its corner; strips pass over and under across it.
  for (const side of [0, 1, 2, 3]) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const q = (a: number, b: number) => { const u = a / n, w = b / n, x = (u - w) * h, y = (1 - u - w) * h, bulge = .13 * (1 - Math.abs(1 - u - w)); return new THREE.Vector3(x, y, bulge * (1 - Math.abs(u - w))); };
    if (side > 1) continue; const g = new THREE.BufferGeometry().setFromPoints([q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j), q(i + 1, j + 1), q(i, j + 1)]);
    g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(18).fill(0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); s.add(g.rotateY(side * Math.PI), tones[(i + j) % 2]);
  }
  for (const side of [-1, 1]) s.add(new THREE.BoxGeometry(.03, .34, .008).translate(0, -.17, 0).rotateZ(side * .22).translate(side * .02, -h + .02, 0), tones[side > 0 ? 1 : 0]);
  s.add(new THREE.BoxGeometry(.012, .3, .012).translate(0, h + .14, 0), '#6d7a34'); s.glows.push({ x: 0, y: 0, z: 0, size: .55, color: '#c8e060' }); return s;
}
/** The small lanterns the bazaar is hung with: coloured panes in a gold frame, six-sided. */
export function smallLantern(color: string) {
  const s = silks(); s.add(new THREE.CylinderGeometry(.13, .15, .26, 6), color); s.add(new THREE.ConeGeometry(.17, .15, 6).translate(0, .2, 0), GOLD); s.add(new THREE.CylinderGeometry(.16, .12, .05, 6).translate(0, -.15, 0), GOLD);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; s.add(new THREE.BoxGeometry(.018, .27, .018).translate(Math.sin(a) * .147, 0, Math.cos(a) * .147), GOLD); }
  s.add(new THREE.BoxGeometry(.01, .24, .01).translate(0, .38, 0), '#4a3a20'); s.glows.push({ x: 0, y: 0, z: 0, size: 1.15, color }); return s;
}
/** Oil lamps on a bamboo rail at knee height, as stood along a kampong path in the last nights of the fasting month. Along x. */
export function pelitaRail(length = 3) {
  const s = silks(), h = .62; s.add(new THREE.CylinderGeometry(.028, .028, length, 6).rotateZ(Math.PI / 2).translate(0, h, 0), '#a98a45'); for (const x of [-length / 2 + .1, length / 2 - .1]) s.add(new THREE.CylinderGeometry(.024, .03, h + .06, 5).translate(x, (h + .06) / 2, 0), '#94763a');
  for (let i = 0; i < 5; i++) { const x = ((i + .5) / 5 - .5) * (length - .2); s.add(new THREE.CylinderGeometry(.045, .055, .12, 8).translate(x, h + .09, 0), '#c98a3a'); s.add(new THREE.CylinderGeometry(.012, .016, .05, 5).translate(x, h + .17, 0), '#5a4326'); s.add(new THREE.OctahedronGeometry(.035).scale(.8, 1.9, .8).translate(x, h + .25, 0), '#ffd27a'); s.glows.push({ x, y: h + .25, z: 0, size: .75, color: '#ff9a34' }); }
  return s;
}
/** The showpiece: a crescent with a lantern hung in it over a bed of flowers, all of it above head height on two thin legs, so it hides nobody. Faces ±z. */
export function greatCrescent() {
  const s = silks(), up = 1.75; crescent(s, 0, 4.4 + up, 2.6, 'lantern');
  for (const x of [-1.1, .7]) s.add(new THREE.CylinderGeometry(.05, .07, 2.3 + up, 6).translate(x, (2.3 + up) / 2, 0), '#8d8a98');
  for (const [x, y, r, pink] of [[-2.1, 2.0, .62, 1], [-1.15, 1.75, .8, 0], [-.05, 1.62, .9, 1], [1.05, 1.72, .78, 0], [1.95, 2.0, .6, 1]] as const) bloom(s, x, y + up, r, pink ? PINK : VIOLET, pink ? WINE : INDIGO, x);
  for (const [x, y, t] of [[-2.5, 1.9, 2.7], [2.35, 1.95, .45], [-1.7, 1.35, 3.6], [1.6, 1.35, -.45], [-.6, 1.1, 4.1], [.5, 1.1, -.9]] as const) leaf(s, x, y + up, t, .95, GREEN, '#0f4a30');
  return s;
}
