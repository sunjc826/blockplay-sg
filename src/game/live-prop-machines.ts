/**
 * The hydrant, the parked cars and the drinks machine, whole and spoiled: the mockup the owner approved on 2026-12-28
 * (scripts/fixtures/live-props-two.html), with fewer triangles. docs/STREET-PROPS.md says what each rests on. Every prop
 * faces +z but a car, whose bonnet is at -z.
 */
import * as THREE from 'three';
import { hash, join, lathe, painted, part } from './prop-parts';

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cylinder = (top: number, bottom: number, h: number, sides = 14) => new THREE.CylinderGeometry(top, bottom, h, sides, 1);
type Place = (o: THREE.Object3D) => void;
const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): Place => o => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); };

const RED = '#c4211f', DEEP = '#9c1818';
/** `lost` is the side whose outlet has gone: 1 for +x, -1 for -x, 0 for neither. */
export function hydrantGeometry(lost: -1 | 0 | 1) {
  const y = .1, p = [part(box(.5, .1, .5), '#a39f94', at(0, .05, 0)), part(cylinder(.155, .155, .028, 16), RED, at(0, y + .014, 0)), part(cylinder(.082, .092, .56, 16), RED, at(0, y + .3, 0)),
    part(cylinder(.098, .098, .03, 16), RED, at(0, y + .575, 0)), part(box(.21, .155, .19), RED, at(0, y + .665, 0)), part(box(.225, .12, .2), RED, at(0, y + .665, 0)),
    part(new THREE.SphereGeometry(.088, 14, 6, 0, 7, 0, Math.PI / 2), RED, o => { o.position.y = y + .74; o.scale.y = .62; }), part(cylinder(.022, .026, .04, 6), DEEP, at(0, y + .81, 0))];
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; p.push(part(box(.07, .07, .012), RED, at(Math.cos(a) * .105, y + .055, Math.sin(a) * .105, 0, -a, 0)), part(cylinder(.012, .012, .02, 6), DEEP, at(Math.cos(a + .4) * .13, y + .036, Math.sin(a + .4) * .13))); }
  for (const s of [-1, 1] as const) {
    p.push(part(cylinder(.052, .056, .075), RED, at(s * .148, y + .665, 0, 0, 0, Math.PI / 2)), part(cylinder(.064, .064, .018), DEEP, at(s * .186, y + .665, 0, 0, 0, Math.PI / 2)));
    if (s === lost) { p.push(part(cylinder(.043, .043, .006), '#120a09', at(s * .197, y + .665, 0, 0, 0, Math.PI / 2))); continue; }
    p.push(part(cylinder(.058, .062, .07), RED, at(s * .235, y + .665, 0, 0, 0, -s * Math.PI / 2)), part(new THREE.SphereGeometry(.05, 10, 6), RED, o => { o.position.set(s * .27, y + .665, 0); o.scale.x = .55; }));
    for (const a of [-1, 1]) p.push(part(cylinder(.018, .018, .045, 7), DEEP, at(s * .235, y + .665 + a * .064, 0)));
    // The chain that keeps the cap: it hangs from the flange.
    const links = 12; for (let i = 0; i < links; i++) { const t = i / (links - 1); p.push(part(new THREE.TorusGeometry(.0165, .0055, 3, 6), RED, o => { o.position.set(s * (.105 + t * .145), y + .57 + t * .03 - Math.sin(t * Math.PI) * .2, .035); o.scale.y = 1.7; o.rotation.set(0, i % 2 ? Math.PI / 2 : 0, Math.atan2(.03 - Math.cos(t * Math.PI) * Math.PI * .2, s * .145) + Math.PI / 2); })); }
  }
  return join(p);
}
export const HYDRANT_NUMBERS = ['10017', '8888', '4213', '6350'];
/** The painted number on its head and the maker's casting on the barrel, one strip of the sheet for each number. */
export function hydrantFace(n: number) {
  const head = new THREE.PlaneGeometry(.19, .13).translate(0, .765, .1015), barrel = new THREE.CylinderGeometry(.0885, .0915, .3, 8, 1, true, -.6, 1.2).translate(0, .44, 0);
  const strip = (g: THREE.BufferGeometry, u0: number, u1: number, v0: number, v1: number) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0)); return g; };
  return join([strip(head, 0, .75, 1 - (n + 1) / 4, 1 - n / 4), strip(barrel, .75, 1, 0, 1)]);
}
export const hydrantSheet = () => painted(512, 512, () => [190, 32, 30], (g, w, h) => {
  g.textAlign = 'center'; g.fillStyle = '#f4f1ea'; g.font = 'bold 92px "Arial Narrow",Arial'; HYDRANT_NUMBERS.forEach((t, i) => g.fillText(t, w * .375, h * (i + .5) / 4 + 32));
  for (const [o, c] of [[2, 'rgba(70,5,5,.9)'], [0, 'rgba(226,80,72,.9)']] as const) { g.fillStyle = c; g.font = 'bold 44px Arial'; g.fillText('PUB', w * .875 + o, h * .4 + o); g.fillText('1988', w * .875 + o, h * .56 + o); }
}, 8);

const WHEEL = .315, L = 2.26, HALF = .885, BELT = .93, FRONT = -1.36, BACK = 1.36, ARCH = WHEEL + .055;
export type CarBody = 'saloon' | 'estate';
const roofOf = (body: CarBody) => body === 'saloon' ? 1.45 : 1.53;
const LINES: Record<CarBody, readonly (readonly [number, number])[]> = {
  saloon: [[-L, .7], [-L + .16, .8], [-1.75, .885], [-1.02, .95], [1.55, .975], [L - .3, .985], [L - .08, .95], [L, .86]],
  estate: [[-L, .72], [-L + .16, .82], [-1.75, .9], [-1.05, .96], [1.9, .965], [L - .08, .95], [L, .88]],
};
function topAt(body: CarBody, z: number) {
  const pts = LINES[body]; for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) { const [a, b] = pts[i - 1], [c, d] = pts[i], t = (z - a) / (c - a); return b + (d - b) * (t * .6 + t * t * (3 - 2 * t) * .4); }
  return pts[pts.length - 1][1];
}
/** Half the car's width at a height, so whatever lies on its side can follow it. */
export function carSkin(z: number, y: number) {
  const e = Math.max(0, (Math.abs(z) - 1.2) / (L - 1.2)), tip = Math.max(0, (Math.abs(z) - (L - .1)) / .1), t = (y - .58) / .38;
  return (HALF * (1 - e ** 2.4 * .13) - tip * tip * .07) * (1 - Math.max(0, t) ** 2 * .055 - Math.max(0, -t) ** 2 * .05) + Math.exp(-(((y - .74) / .035) ** 2)) * .006;
}
const shape = (position: number[], index?: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); if (index) g.setIndex(index); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(position.length / 3 * 2), 2)); return g; };
const flat = (points: readonly (readonly [number, number, number])[]) => { const q: number[] = []; for (let i = 1; i < points.length - 1; i++) q.push(...points[0], ...points[i], ...points[i + 1]); return shape(q); };
/** Turned so that both of its faces show. */
const both = (g: THREE.BufferGeometry) => { const plain = g.index ? g.toNonIndexed() : g, back = plain.clone(), p = back.attributes.position, n = back.attributes.normal; for (let i = 0; i < p.count; i += 3) for (const a of [p, n]) { const [x, y, z] = [a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)]; a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2)); a.setXYZ(i + 2, x, y, z); } for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return join([plain, back]); };
/** A strip lying on the car's side, from one height to another at each end. */
function strip(s: number, z0: number, z1: number, lo0: number, hi0: number, lo1: number, hi1: number, out = .005, along = 4, up = 2) {
  const p: number[] = [], index: number[] = [];
  for (let a = 0; a <= along; a++) for (let b = 0; b <= up; b++) { const t = a / along, z = z0 + (z1 - z0) * t, l = lo0 + (lo1 - lo0) * t, y = l + (hi0 + (hi1 - hi0) * t - l) * b / up; p.push(s * (carSkin(z, y) + out), y, z); if (a < along && b < up) { const k = a * (up + 1) + b, n = k + up + 1; if (s > 0) index.push(k, k + 1, n, k + 1, n + 1, n); else index.push(k, n, k + 1, k + 1, n, n + 1); } }
  return shape(p, index);
}
/** The painted steel: a loft along the car whose bottom edge rises over each wheel, and the cabin on it. */
export function carShell(body: CarBody) {
  const zs = [-L, -L + .03, -L + .08, -L + .16, -L + .32, -1.6, -1.15, -.7, -.2, .3, .8, 1.15, 1.6, L - .32, L - .16, L - .08, L - .03, L];
  for (const c of [FRONT, BACK]) { zs.push(c - ARCH - .002, c + ARCH + .002); for (let i = 0; i <= 8; i++) zs.push(c - Math.cos(i / 8 * Math.PI) * ARCH * .999); } zs.sort((a, b) => a - b);
  const under = (z: number) => { let y = .25 + Math.max(0, Math.abs(z) - 1.75) * .12; for (const c of [FRONT, BACK]) { const d = Math.abs(z - c); if (d < ARCH) y = Math.max(y, WHEEL + Math.sqrt(ARCH * ARCH - d * d)); } return y; };
  const p: number[] = [], index: number[] = []; let row = 0;
  for (const z of zs) {
    const tip = Math.max(0, (Math.abs(z) - (L - .1)) / .1), high = topAt(body, z) - tip * tip * .03, low = under(z) + tip * tip * .05, shoulder = high - .075, half: [number, number][] = [];
    for (let k = 0; k <= 6; k++) { const y = low + (shoulder - low) * k / 6; half.push([carSkin(z, y), y]); }
    const edge = half[half.length - 1][0]; for (let k = 1; k <= 3; k++) { const a = k / 3 * Math.PI / 2; half.push([edge - .09 * (1 - Math.cos(a)), shoulder + .06 * Math.sin(a)]); } half.push([(edge - .09) * .5, shoulder + .077], [0, shoulder + .082]);
    for (const [x, y] of half) p.push(x, y, z); for (const [x, y] of half.slice(0, -1).reverse()) p.push(-x, y, z); row = half.length * 2 - 1;
  }
  for (let a = 0; a < zs.length - 1; a++) for (let b = 0; b < row - 1; b++) { const q = a * row + b, n = q + row; index.push(q, q + 1, n, q + 1, n + 1, n); }
  const parts = [shape(p, index)];
  for (const [a, dir] of [[0, 1], [zs.length - 1, -1]] as const) { const q: number[] = [], base = a * row * 3, middle = [0, .45, zs[a]]; for (let b = 0; b < row; b++) { const n = (b + 1) % row, one = p.slice(base + b * 3, base + b * 3 + 3), two = p.slice(base + n * 3, base + n * 3 + 3); q.push(...middle, ...(dir > 0 ? [...two, ...one] : [...one, ...two])); } parts.push(shape(q)); }
  const [a0, a1, b1, b0] = cabin(body), roof = roofOf(body), rows: [number, number][] = [[BELT - .04, 1], [(BELT + roof) / 2, 1], [roof - .05, 1]], c = .1, corner = 3, cp: number[] = [], ci: number[] = [];
  for (let k = 1; k <= 3; k++) { const a = k / 3 * Math.PI / 2; rows.push([roof - .05 + .05 * Math.sin(a), 1 - .16 * (1 - Math.cos(a))]); } rows.push([roof + .022, .45], [roof + .028, 0]);
  for (const [y, k] of rows) { const t = (Math.min(y, roof - .05) - BELT) / (roof - BELT), z0 = a0 + (a1 - a0) * t, z1 = b0 + (b1 - b0) * t, x = side(body, Math.min(y, roof - .05)), half = (z1 - z0) / 2; for (const [sx, sz, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let q = 0; q <= corner; q++) { const g = (a + q / corner) * Math.PI / 2; cp.push((sx * (x - c) + Math.cos(g) * c) * k, y, (z0 + z1) / 2 + (sz * (half - c) + Math.sin(g) * c) * k); } }
  const n = 4 * (corner + 1); for (let a = 0; a < rows.length - 1; a++) for (let b = 0; b < n; b++) { const d = (b + 1) % n; ci.push(a * n + b, (a + 1) * n + b, a * n + d, a * n + d, (a + 1) * n + b, (a + 1) * n + d); }
  parts.push(shape(cp, ci));
  for (const s of [-1, 1]) { parts.push(box(.17, .11, .09).translate(s * (side(body, BELT) + .14), BELT + .075, -.68)); for (const z of [.04, .82]) parts.push(box(.026, .022, .17).translate(s * (carSkin(z, .8) + .012), .8, z)); }
  return join(parts);
}
const cabin = (body: CarBody) => body === 'saloon' ? [-1.12, -.28, .95, 1.72] as const : [-1.12, -.3, 1.72, 2.12] as const;
/** Half the cabin's width at a height. */
const side = (body: CarBody, y: number, out = 0) => .8 + (.585 - .8) * (y - BELT) / (roofOf(body) - BELT) + out;
function windows(body: CarBody) {
  const [a0, a1, b1, b0] = cabin(body), roof = roofOf(body), lo = BELT + .035, hi = roof - .085, lean = (y: number, e0: number, e1: number) => e0 + (e1 - e0) * (y - BELT) / (roof - BELT), front = (y: number) => lean(y, a0, a1) + .14, back = (y: number) => lean(y, b0, b1) - .16;
  const pt = (s: number, z: number, y: number, out: number) => [s * side(body, y, out), y, z] as const;
  return { lo, hi, a0, a1, b0, b1, lean, door: (s: number, out = .006) => flat([pt(s, front(lo) + .05, lo, out), pt(s, front(hi) + .03, hi, out), pt(s, .185, hi, out), pt(s, .185, lo, out)]), rear: (s: number) => flat([pt(s, .255, lo, .006), pt(s, .255, hi, .006), pt(s, back(hi) - .03, hi, .006), pt(s, back(lo) - .1, lo, .006)]) };
}
export function carGlass(body: CarBody) {
  const w = windows(body), slope = (z0: number, z1: number, out: number, inset: number) => { const z = (y: number) => w.lean(y, z0, z1) + out, x = (y: number) => side(body, y) - inset; return flat([[-x(w.lo), w.lo, z(w.lo)], [-x(w.hi), w.hi, z(w.hi)], [x(w.hi), w.hi, z(w.hi)], [x(w.lo), w.lo, z(w.lo)]]); };
  return join([both(join([w.door(1), w.door(-1), w.rear(1), w.rear(-1), slope(w.a0, w.a1, -.008, .1), slope(w.b0, w.b1, .008, .12)])), ...[-1, 1].map(s => box(.13, .085, .008).translate(s * (side(body, BELT) + .14), BELT + .075, -.632))]);
}
/** The front door's window gone, on one side. */
export const carGap = (body: CarBody, s: -1 | 1) => both(windows(body).door(s, .014));
/** The lamps that flash. */
export const carAmber = () => join([-1, 1].flatMap(s => [strip(s, -L + .1, -L + .3, .585, .622, .645, .685, .009, 3, 1), box(.24, .03, .05).rotateY(s * .12).translate(s * .56, .6, -L - .012), box(.22, .035, .054).rotateY(-s * .12).translate(s * .56, .785, L + .008)]).map(g => part(g, '#c9761a')));
/** Everything on a car that is neither paint nor glass, in its own colours. */
export function carTrim(body: CarBody) {
  const DARK = '#15171a', ALLOY = '#aeb3b7', CHROME = '#c9cdd0', p = [part(box(1.36, .4, L * 2 - .4), DARK, at(0, .44, 0)), carAmber()];
  for (const s of [-1, 1]) {
    p.push(part(box(.012, .014, body === 'saloon' ? 2.3 : 2.75), CHROME, at(s * (side(body, BELT) + .008), BELT + .018, body === 'saloon' ? .28 : .5)));
    for (const z of [-.88, .2, .98]) { const high = topAt(body, z) - .09; p.push(part(strip(s, z - .006, z + .006, .31, high, .31, high, .003, 1, 4), '#0b0c0d')); }
    p.push(part(strip(s, -.88, .98, .303, .315, .303, .315, .003, 4, 1), '#0b0c0d'));
    p.push(part(strip(s, -L + .09, -L + .46, .63, .72, .73, .785), '#dfe8ea'), part(box(.26, .1, .05), '#dfe8ea', at(s * .56, .665, -L - .012, 0, s * .12)), part(strip(s, L - .36, L - .09, .77, .85, .7, .87), '#96101a'), part(box(.24, .15, .05), '#96101a', at(s * .56, .785, L + .002, 0, -s * .12)));
    for (const z of [FRONT, BACK]) {
      const x = s * (HALF - .115), tyre = lathe([[WHEEL - .11, -.09], [WHEEL - .03, -.1], [WHEEL, -.075], [WHEEL, .075], [WHEEL - .03, .1], [WHEEL - .11, .09]], 18);
      p.push(part(tyre, '#17181a', at(x, WHEEL, z, 0, 0, Math.PI / 2)), part(cylinder(WHEEL - .1, WHEEL - .1, .1, 14), DARK, at(x, WHEEL, z, 0, 0, Math.PI / 2)), part(new THREE.TorusGeometry(WHEEL - .108, .016, 4, 18), ALLOY, at(x + s * .088, WHEEL, z, 0, Math.PI / 2, 0)), part(cylinder(.04, .04, .03, 8), ALLOY, at(x + s * .083, WHEEL, z, 0, 0, Math.PI / 2)));
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; p.push(part(box(.02, WHEEL - .13, .034), ALLOY, at(x + s * .078, WHEEL + Math.cos(a) * .105, z + Math.sin(a) * .105, a, 0, 0))); }
    }
  }
  p.push(part(box(.8, .17, .05), DARK, at(0, .62, -L - .005)), part(box(1.16, .11, .05), DARK, at(0, .37, -L + .005)), part(box(1.2, .1, .05), DARK, at(0, .37, L - .005))); for (let i = 0; i < 4; i++) p.push(part(box(.76, .012, .02), CHROME, at(0, .565 + i * .036, -L - .025)));
  return join(p);
}
export const CAR_PAINTS = ['#8f979c', '#e2e3df', '#7c1620', '#23314c', '#2e3134', '#6d8798', '#c2b48c', '#41574a'], CAR_PLATES = ['SDX 4417 K', 'SMJ 2093 B', 'SFS 5180 A', 'SGP 7731 J', 'SJB 1864 U', 'SKR 9052 D', 'SLN 3378 X', 'SBA 6249 M'];
export const carPlate = (n: number) => { const make = () => { const g = new THREE.PlaneGeometry(.5, .11), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (n + 1 - uv.getY(i)) / 8); return g; }; return join([make().rotateY(Math.PI).translate(0, .47, -L - .024), make().translate(0, .56, L + .012)]); };
export const plateSheet = () => painted(512, 896, () => [12, 12, 13], (g, w, h) => { g.fillStyle = '#f2f2ee'; g.textAlign = 'center'; g.font = 'bold 88px "Arial Narrow",Arial'; CAR_PLATES.forEach((t, i) => g.fillText(t, w / 2, h * (i + .5) / 8 + 32)); }, 16);
/** Crumbs of a side window, on the ground beside it. */
export const carCrumbs = (s: -1 | 1) => join(Array.from({ length: 46 }, (_, i) => part(box(.014 + hash(i, 1) * .012, .008, .013), '#d6e6e6', at(s * (HALF + .1 + hash(i, 2) * .5), .006, -.65 + hash(i, 3) * .9, 0, hash(i, 4) * 3, 0))));

const W = 1.02, H = 1.83, D = .74, F = D / 2, CANS = ['#e8b520', '#c8232c', '#7a1f56', '#2f8a3a', '#e8e4d8', '#e57a1c', '#1c4fa0', '#d94a7a', '#6fae3a', '#7c1620', '#1f7a6a', '#c99a2c'];
const PROFILE: [number, number, number][] = [[.024, 0, 0], [.033, .014, 0], [.033, .04, 1], [.033, .062, 2], [.033, .1, 1], [.027, .117, 0], [.0285, .121, 0], [0, .119, 0]];
/** A can, or only the half of it that shows behind glass. Its colours: metal ends, a colour, a pale band. */
export function canGeometry(n: number, whole = true) {
  const sides = whole ? 10 : 5, g = new THREE.LatheGeometry([new THREE.Vector2(0, 0), ...PROFILE.map(([r, y]) => new THREE.Vector2(r, y))], sides, whole ? 0 : -Math.PI / 2, whole ? Math.PI * 2 : Math.PI), y = g.attributes.position, rows = PROFILE.length + 1, colours = ['#c9ccce', CANS[n % 12], n % 3 ? '#f2f2ee' : '#f0cf62'].map(c => new THREE.Color(c)), c = new Float32Array(y.count * 3);
  for (let i = 0; i < y.count; i++) { const k = i % rows; colours[k ? PROFILE[k - 1][2] : 0].toArray(c, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
/** The cabinet, painted steel. The dark one has lost most of its cans and its light. */
export function vendingCabinet() {
  const WHITE = '#e4e4df', DARK = '#1b1d1f', p = [part(box(W - .06, .07, D - .08), DARK, at(0, .035, 0)), part(box(W, .07, D), WHITE, at(0, H - .035, 0)), part(box(W, .86, D), WHITE, at(0, .5, 0)), part(box(W, H - .1, .05), WHITE, at(0, .05 + (H - .05) / 2, -F + .025))];
  for (const s of [-1, 1]) p.push(part(box(.06, H - .07, D), WHITE, at(s * (W / 2 - .03), .07 + (H - .07) / 2, 0)));
  for (const [w, h, x, y, colour] of [[.44, .28, -.2, .72, '#d3d5d1'], [.13, .05, .13, .83, DARK], [.17, .085, .31, .815, DARK], [.1, .075, .12, .71, DARK], [.07, .11, .43, .8, '#c9774f'], [.62, .16, -.02, .3, DARK], [.09, .06, .4, .34, DARK]] as const) p.push(part(box(w, h, .012), colour, at(x, y, F + .004)));
  p.push(part(box(.58, .1, .008), '#3c4043', at(-.02, .315, F + .013))); for (const x of [.29, .345]) p.push(part(cylinder(.018, .018, .01, 10), '#b9bcbb', at(x, .815, F + .014, Math.PI / 2, 0, 0)));
  return join(p);
}
/** What its own lamp shows: the shelves, the cans, the buttons. Lit it needs no other light, so it is drawn at full strength. */
export function vendingWindow(lit: boolean) {
  const dim = (c: string, k: number) => `#${new THREE.Color(c).multiplyScalar(lit ? k : k * .16).getHexString()}`, BACK_ = '#dcebf2', p = [part(new THREE.PlaneGeometry(W - .12, .9), dim(BACK_, .8), at(0, 1.35, -.09)), part(box(W - .12, .02, .3), dim('#ffffff', .9), at(0, H - .09, .12))];
  for (const s of [-1, 1]) p.push(part(new THREE.PlaneGeometry(.46, .86), dim(BACK_, .62), at(s * (W / 2 - .062), 1.35, .13, 0, -s * Math.PI / 2, 0)));
  if (lit) p.push(part(box(W - .16, .025, .025), '#ffffff', at(0, H - .14, F - .08)));
  for (let row = 0; row < 3; row++) {
    const y = .98 + row * .275; p.push(part(box(W - .12, .018, .34), dim('#eef0ee', .7), at(0, y - .01, .1)), part(box(W - .12, .05, .03), dim('#eef0ee', .85), at(0, y - .012, F - .06)));
    for (let i = 0; i < 10; i++) {
      const x = -.4 + i * .089; p.push(part(box(.05, .018, .012), lit ? '#3d63e0' : '#1c1f26', at(x, y - .012, F - .043)));
      if (!lit && (i * 7 + row * 5) % 11 > 1) continue;
      // Shaded round by hand, since it takes no light.
      const can = canGeometry(i * 5 + row * 7, false), c = can.attributes.color, n = can.attributes.normal; for (let k = 0; k < c.count; k++) { const s = (lit ? .95 : .14) * (.45 + .55 * Math.max(0, n.getZ(k))); c.setXYZ(k, c.getX(k) * s, c.getY(k) * s, c.getZ(k) * s); } p.push(can.translate(x, y, F - .14));
    }
  }
  return join(p);
}
