import * as THREE from 'three';
import { silks, type Silks } from './lunar-pieces';
import { edged, panel, rope, type P } from './raya-pieces';

/**
 * What the Deepavali decorations are made of (deepavali-lights.ts puts them up). The frames over the road and the lamps on the posts follow
 * photographs of Serangoon Road's 2026 light-up: an oil lamp in a ring of gold petals, elephants in gold frames and paisley curls. The gods
 * on the real gateways are left out, and there is no writing.
 */
const GOLD = '#ffc24a', DEEP = '#5e3a10', PINK = '#ff4fb4', WINE = '#5c1048', VIOLET = '#a65cff', INDIGO = '#2c1660', BLUE = '#4fb4ff', NAVY = '#123a70', PALE = '#e4ecff', GREY = '#6d7190', GREEN = '#3fe0a0', FIR = '#0d4a44', FLAME = '#ffe9a8';
const oval = (x: number, y: number, a: number, b: number, n = 12): P[] => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * a, y + Math.sin(i / n * Math.PI * 2) * b]);
/** A petal or a flame: round at its foot, a point at its tip, `turn` from upright. */
const drop = (x: number, y: number, wide: number, long: number, turn = 0, n = 12): P[] => Array.from({ length: n }, (_, i) => {
  const t = i / n * Math.PI * 2, u = Math.sin(t) * wide * (.5 + .5 * Math.cos(t / 2) ** 2) * Math.sin(t / 2), v = long * (.5 - .5 * Math.cos(t)); return [x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)];
});
/** Draws a thing on both faces of what is behind it, which would otherwise hide it. */
const bothSides = (s: Silks, draw: (s: Silks) => void) => { for (const z of [-.04, .04]) draw({ ...s, glows: z > 0 ? s.glows : [], add: (g, c) => s.add(g.translate(0, 0, z), c) }); };
/** An oil lamp: a shallow bowl with a lip each side, and its flame. */
function lamp(s: Silks, x: number, y: number, r: number, line = BLUE, fill = NAVY) {
  const bowl: P[] = [[-1, .16], [-.5, .06], [0, .03], [.5, .06], [1, .16], [.72, -.2], [.32, -.42], [-.32, -.42], [-.72, -.2]].map(([a, b]) => [x + a * r, y + b * r]); edged(s, bowl, line, fill, .035);
  rope(s, [[x - r * .6, y - r * .12], [x + r * .6, y - r * .12]], line, { r: .018, glow: .3 });
  const flame = drop(x, y + r * .08, r * .42, r * .95); panel(s, flame, '#ffb43a'); rope(s, flame, FLAME, { closed: true, r: .032, glow: .5 }); s.glows.push({ x, y: y + r * .5, z: 0, size: r * 2.6, color: '#ffb648' });
}
/** A comma of paisley curling up from its fat end, with a frill along its back. `flip` mirrors it, `turn` leans it. */
function paisley(s: Silks, x: number, y: number, r: number, flip: 1 | -1, turn: number, line: string, fill: string, inner: string) {
  const N = 20, at = (t: number, off: number): P => {
    const a = -2.5 + t * 4.3, k = r * (1 - .62 * t), px = Math.cos(a) * k + r * .1 * t, py = Math.sin(a) * k + r * .5 * t, q = off * r * .34 * Math.sin(Math.PI * Math.min(1, t * .86 + .14)) ** .8 * (1 - .45 * t);
    const u = (px + Math.cos(a) * q) * flip, v = py + Math.sin(a) * q; return [x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)];
  };
  const back: P[] = [], front: P[] = [], mid: P[] = [];
  for (let i = 0; i <= N * 2; i++) back.push(at(i / N / 2, 1 + (i % 4 === 2 ? .5 : i % 2 ? .28 : 0))); for (let i = 0; i <= N; i++) front.push(at(1 - i / N, -1)); for (let i = 1; i < N; i++) mid.push(at(i / N, 0));
  edged(s, [...back, ...front], line, fill, .03); rope(s, mid, inner, { r: .028, glow: .4 });
}
// Side on and looking to +x, trunk up, from the top of the tail round by the head.
const ELEPHANT: readonly P[] = [[-.8, .14], [-.75, .4], [-.55, .58], [-.2, .66], [.12, .62], [.3, .57], [.42, .74], [.58, .78], [.72, .68], [.8, .5], [.9, .46], [.97, .56], [.96, .74], [.86, .88], [.95, .97], [1.1, .84], [1.15, .6], [1.09, .36], [.95, .22], [.8, .14], [.66, .1], [.6, -.04], [.6, -.72], [.34, -.72], [.32, -.22], [0, -.26], [-.3, -.2], [-.3, -.72], [-.58, -.72], [-.62, -.26], [-.78, -.12]];
function elephant(s: Silks, x: number, y: number, r: number, face: 1 | -1) {
  const put = (pts: readonly P[]): P[] => pts.map(([a, b]) => [x + a * r * face, y + b * r]); edged(s, put(ELEPHANT), PALE, GREY, .03);
  for (const z of [-.012, .012]) panel(s, put([[-.4, .66], [.08, .64], [.12, .02], [-.44, .02]]), '#a01468', z); rope(s, put([[-.4, .66], [.08, .64], [.12, .02], [-.44, .02]]), PINK, { closed: true, r: .028, glow: .4 }); rope(s, put([[-.36, .16], [.06, .16]]), GOLD, { r: .02, glow: .3 });
  rope(s, put([[.3, .54], [.2, .3], [.28, .06], [.44, .1], [.52, .34], [.46, .52]]), PALE, { closed: true, r: .02, glow: .3 }); rope(s, put([[.76, .2], [.92, .08], [1.02, .1]]), FLAME, { r: .026, glow: .3 });
  for (const z of [-.03, .03]) s.add(new THREE.CircleGeometry(r * .04, 6).translate(x + .66 * r * face, y + .5 * r, z), '#1c1830'); rope(s, put([[-.8, .14], [-.9, -.1], [-.86, -.3]]), PALE, { r: .016, glow: .2 });
}
/** A gold frame of rounded lobes on a stepped foot, which the elephants and the lamps on the posts stand in. */
function niche(s: Silks, x: number, y: number, r: number, back = '#170a24') {
  const pts: P[] = Array.from({ length: 40 }, (_, i) => { const a = -.72 + i / 39 * (Math.PI + 1.44), k = r * (1 + .1 * Math.abs(Math.cos(a * 2.5 + Math.PI * .25))); return [x + Math.cos(a) * k * 1.08, y + Math.sin(a) * k * .92]; });
  panel(s, pts, back); rope(s, pts, GOLD, { r: .045, glow: .7 });
  const foot: P[] = [[-.95, -.6], [.95, -.6], [.86, -.78], [.6, -.84], [.5, -1.02], [.22, -1.08], [0, -1.32], [-.22, -1.08], [-.5, -1.02], [-.6, -.84], [-.86, -.78]].map(([a, b]) => [x + a * r, y + b * r]); edged(s, foot, GOLD, DEEP, .035);
  rope(s, [[x - .66 * r, y - .78 * r], [x + .66 * r, y - .78 * r]], '#ff9a3a', { r: .02, glow: .3 });
}
/** The lamp in the middle: petals of gold round an arch, a blue lamp in it, and a scroll each way beneath. */
function halo(s: Silks, x: number, y: number, r: number, petals = 11) {
  const arc = (k: number, n = 26): P[] => Array.from({ length: n + 1 }, (_, i) => { const a = -.3 + i / n * (Math.PI + .6); return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]; });
  rope(s, arc(1), GOLD, { r: .04, glow: .7 }); rope(s, arc(.88), '#ff9a3a', { r: .02, glow: .3 });
  for (let i = 0; i < petals; i++) { const a = -.22 + i / (petals - 1) * (Math.PI + .44); edged(s, drop(x + Math.cos(a) * r * 1.02, y + Math.sin(a) * r * 1.02, r * .3, r * .36, a - Math.PI / 2, 9), GOLD, DEEP, .026); s.glows.push({ x: x + Math.cos(a) * r * 1.18, y: y + Math.sin(a) * r * 1.18, z: 0, size: r * .6, color: '#ff9a3a' }); }
  lamp(s, x, y - r * .1, r * .66);
  for (const f of [1, -1] as const) for (const [o, c] of [[0, BLUE], [.11, '#7a6cff']] as const) rope(s, Array.from({ length: 17 }, (_, i) => { const t = i / 16, a = -1.9 + t * 5.6, k = r * (.46 - .3 * t); return [x + f * (r * (.18 + .85 * Math.min(1, t * 2.4)) + Math.cos(a) * k * t), y - r * (.72 + o) + Math.sin(a) * k * Math.min(1, t * 2)] as const; }), c, { r: .036, glow: .5 });
  edged(s, drop(x, y - r * .56, r * .3, r * .62, Math.PI, 10), PINK, WINE, .03);
}
/** A frame across the road, `half` to a post. Its middle is at y 0. */
export function streetFrame(half: number) {
  const s = silks(), k = half / 6.8; for (const y of [.95, -.75]) s.add(new THREE.CylinderGeometry(.012, .012, half * 2, 3, 1, true).rotateZ(Math.PI / 2).translate(0, y, 0), '#3a3440');
  halo(s, 0, 0, 1.05 * k);
  for (const f of [1, -1] as const) {
    niche(s, f * 3.75 * k, .05, .98 * k); bothSides(s, on => elephant(on, f * 3.72 * k, .04, .74 * k, f > 0 ? -1 : 1));
    paisley(s, f * 2.2 * k, -.2, .62 * k, f > 0 ? -1 : 1, 0, PINK, WINE, '#ffc0e4'); paisley(s, f * 5.35 * k, -.2, .66 * k, f, f * .15, VIOLET, INDIGO, '#d8c4ff');
  }
  return s;
}
/** What a frame's posts carry: a pink lamp in a gold frame, and a blue scroll down the post. Its own height, foot at y 0. */
export function lampPost(height: number) {
  const s = silks(), y = height - 1.3; s.add(new THREE.CylinderGeometry(.045, .06, height, 6).translate(0, height / 2, 0), '#8d8a98');
  niche(s, 0, y, .58); bothSides(s, on => lamp(on, 0, y - .12, .36, PINK, WINE));
  for (const [f, c] of [[1, BLUE], [-1, VIOLET]] as const) rope(s, Array.from({ length: 15 }, (_, i) => { const t = i / 14; return [f * .3 * Math.sin(t * Math.PI * 2.2) * (1 - t * .35), y - .85 - t * 1.75] as const; }), c, { r: .04, glow: .5 });
  edged(s, oval(0, y - 2.75, .26, .26), PINK, WINE, .03); return s;
}
/** Side on and looking to +x: a blue bird with its train hung down behind it, an eye on every feather. About 3 m from crest to train at size 1. */
function peacock(s: Silks, x: number, y: number, r: number, face: 1 | -1) {
  const put = (pts: readonly P[]): P[] => pts.map(([a, b]) => [x + a * r * face, y + b * r]);
  for (const [row, count, reach, size] of [[0, 9, 1.75, .3], [1, 7, 1.3, .27], [2, 5, .88, .23]] as const) for (let i = 0; i < count; i++) {
    const a = Math.PI + .95 - (i + .5) / count * 1.75, tip = [Math.cos(a) * reach - .3, Math.sin(a) * reach - .05] as const, turn = (a - Math.PI / 2) * face; if (!row) rope(s, put([[-.3, -.05], tip]), GREEN, { r: .016, glow: .3 });
    const [px, py] = put([tip])[0]; edged(s, drop(px - Math.cos(a) * size * r * .5 * face, py - Math.sin(a) * size * r * .5, size * r * 1.1, size * r * 1.3, turn, 9), GREEN, FIR, .024);
    for (const z of [-.02, .02]) { s.add(new THREE.CircleGeometry(size * r * .34, 8).translate(px, py, z), GOLD); s.add(new THREE.CircleGeometry(size * r * .22, 8).translate(px, py, z * 1.4), '#2a48ff'); } s.glows.push({ x: px, y: py, z: 0, size: size * r * 1.7, color: '#5ad0ff' });
  }
  const body: readonly P[] = [[-.5, -.08], [-.2, .22], [.12, .28], [.3, .5], [.32, .8], [.42, 1.0], [.58, 1.02], [.68, .94], [.86, .88], [.68, .84], [.6, .74], [.62, .4], [.5, .02], [.24, -.24], [-.1, -.3]];
  edged(s, put(body), BLUE, '#14328c', .034); rope(s, put([[-.3, .0], [.05, .06], [.28, -.06]]), '#8fd8ff', { r: .02, glow: .3 });
  for (const [a, b] of [[.4, 1.3], [.5, 1.36], [.6, 1.32]] as const) { rope(s, put([[.5, 1.02], [a, b]]), BLUE, { r: .014, glow: .2 }); const [px, py] = put([[a, b]])[0]; s.add(new THREE.CircleGeometry(r * .035, 6).translate(px, py, 0), GOLD); }
  for (const z of [-.03, .03]) s.add(new THREE.CircleGeometry(r * .03, 6).translate(x + .57 * r * face, y + .92 * r, z), '#ffffff'); for (const a of [.02, .2]) rope(s, put([[a, -.27], [a + .03, -.55]]), GOLD, { r: .018, glow: .2 });
}
/** Lights along the steps and down the posts of the arches that stand over Serangoon Road all year (little-india-scene.ts). Foot at y 0. */
export function archTrim() {
  const s = silks(); for (const z of [-.36, .36]) {
    for (const [step, [w, c]] of ([[17.4, GOLD], [13, PINK], [8.6, BLUE], [4.4, GOLD]] as const).entries()) { const y = 8.9 + step * .62; rope(s, [[-w / 2, y - .22], [-w / 2, y + .26], [w / 2, y + .26], [w / 2, y - .22]], c, { r: .035, glow: .5, z }); }
    for (const x of [-8, 8]) rope(s, Array.from({ length: 25 }, (_, i) => [x + (i % 2 ? .24 : -.24), 1.2 + i * .3] as const), x < 0 ? VIOLET : BLUE, { r: .028, glow: .4, z });
    rope(s, oval(0, 11.9, .62, .62, 16), GOLD, { closed: true, r: .035, glow: .6, z });
  }
  return s;
}
/** The way in: a great lamp in its petals over the road, and a peacock each side looking to it. Two thin legs a side, `half` from the middle. Foot at y 0. */
export function gateway(half: number, height: number) {
  const s = silks(), k = half / 7; for (const f of [1, -1] as const) {
    for (const d of [0, .55]) s.add(new THREE.CylinderGeometry(.07, .09, height + 1, 6).translate(f * (half + d), (height + 1) / 2, 0), '#8d8a98');
    peacock(s, f * 5.1 * k, height + 1.25, 1.25 * k, f > 0 ? -1 : 1); paisley(s, f * 2.75 * k, height + .15, .95 * k, f > 0 ? -1 : 1, 0, PINK, WINE, '#ffc0e4');
    for (let i = 0; i < 4; i++) edged(s, oval(f * (half + .27), height - 1.1 - i * .85, .27, .34), i % 2 ? VIOLET : GOLD, i % 2 ? INDIGO : DEEP, .026);
  }
  const rail: P[] = Array.from({ length: 61 }, (_, i) => { const u = i / 30 - 1; return [u * (half + .5), height - .75 + .16 * Math.abs(Math.sin(u * Math.PI * 6))]; }); edged(s, [...rail, ...rail.map(([a]) => [a, height - 1.12] as const).reverse()], VIOLET, INDIGO, .035);
  halo(s, 0, height + 1.25, 1.75 * k, 13); return s;
}
/** A flower head of a garland: ruffled, darker in its folds. */
const bloom = (s: Silks, x: number, y: number, z: number, r: number, tone: string, fold: string) => s.add(new THREE.IcosahedronGeometry(r, 0).rotateY(x * 9 + y * 5).translate(x, y, z), (_x, py) => py < y - r * .3 ? fold : tone);
const MARIGOLD = ['#ff8a12', '#c9540a'], YELLOW = ['#ffc81e', '#d88a08'], JASMINE = ['#fff8e6', '#d2cdae'], ROSE = ['#d8204a', '#8e0f2c'];
/** Marigolds and jasmine on a thread from side to side, with drops hung from it. Its ends are at y 0. */
export function flowerGarland(half: number, sag: number, drops: number) {
  const s = silks(), n = Math.round(half * 2 / .19), y = (u: number) => -sag * (1 - u * u);
  for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, [tone, fold] = i % 9 === 4 ? ROSE : i % 9 > 6 ? JASMINE : Math.floor(i / 9) % 2 ? YELLOW : MARIGOLD; bloom(s, u * half, y(u), 0, .1, tone, fold); }
  for (let d = 0; d < drops; d++) { const u = (d + .5) / drops * 2 - 1, long = d % 2 ? 4 : 6; for (let j = 1; j <= long; j++) { const [tone, fold] = j === long ? ROSE : j % 3 === 0 ? JASMINE : d % 2 ? MARIGOLD : YELLOW; bloom(s, u * half, y(u) - j * .17, 0, .085, tone, fold); } }
  return s;
}
/** A kolam: rings of coloured rice in petals, laid flat, 1 m from middle to edge at size 1. Its lamps are apart, in `clayLamps`. */
export function kolam() {
  const s = silks(); let y = 0; const disc = (r: number, color: string) => s.add(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2).translate(0, y += .0015, 0), color);
  const petals = (n: number, from: number, long: number, wide: number, color: string, turn = 0) => { y += .0015; for (let i = 0; i < n; i++) { const a = (i + turn) / n * Math.PI * 2; s.add(new THREE.ShapeGeometry(new THREE.Shape(drop(0, from, wide, long, 0, 12).map(([a, b]) => new THREE.Vector2(a, b)))).rotateX(-Math.PI / 2).rotateY(a).translate(0, y, 0), color); } };
  petals(16, .7, .3, .19, '#c81e3c'); petals(16, .68, .27, .16, '#f6b21c', .5); disc(.76, '#f4efe2'); disc(.73, '#a3154e'); petals(16, .5, .2, .11, '#f4efe2'); disc(.53, '#1f56b8'); petals(12, .3, .21, .15, '#46b4e6'); disc(.34, '#f4efe2'); disc(.315, '#1f8a4c'); petals(8, .06, .25, .15, '#f6b21c'); petals(8, .04, .18, .1, '#e0451c', .5); disc(.07, '#f4efe2');
  return s;
}
/** Eight clay lamps set round a kolam's edge, ankle high. */
export function clayLamps(count = 8, r = 1.1) {
  const s = silks(); for (let i = 0; i < count; i++) { const a = i / count * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; s.add(new THREE.CylinderGeometry(.07, .035, .045, 8).translate(x, .023, z), '#a8502a'); s.add(new THREE.OctahedronGeometry(.02).scale(.9, 2.1, .9).translate(x, .085, z), FLAME); s.glows.push({ x, y: .09, z, size: .42, color: '#ff9a3a' }); }
  return s;
}
/** A peacock cut from card, as residents hang from a void deck's ceiling: stood up small, its hook at y 0. */
export function cardPeacock() { const s = silks(); peacock(s, .2, -2.1, 1, 1); s.add(new THREE.CylinderGeometry(.012, .012, 1.1, 3).translate(.7, -.55, 0), '#d8d2c4'); return s; }
