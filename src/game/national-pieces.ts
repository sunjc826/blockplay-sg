import * as THREE from 'three';
import { silks, type Silks } from './lunar-pieces';

/**
 * What the National Day decorations are made of (national-lights.ts puts them up). City Hall's swags, pennants and orchid cloth
 * follow a photograph of the 2000 parade; the void deck's balls of paper follow one of a block in Sengkang in 2025.
 *
 * The flag is only ever drawn true, by the National Heritage Board's rules: three long by two high, red over white, the crescent
 * and stars at the top left, whole and upright, with nothing laid over it. Whatever is bent, cut or strung up is plain red and white.
 */
export const RED = '#ed2939', WHITE = '#ffffff';
type P = readonly [x: number, y: number];
const flat = (s: Silks, pts: readonly P[], color: string, z = 0) => s.add(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))).translate(0, 0, z), color);
/** The flag, `wide` across and facing +z, its middle at the origin. Its numbers are the drawing's own, on a sheet 54 by 36. */
export function flag(wide: number) {
  const s = silks(), k = wide / 54, at = (x: number, y: number): P => [(x - 27) * k, (18 - y) * k], lift = Math.max(.004, wide * .0006), circle = (x: number, y: number, r: number, n = 28): P[] => Array.from({ length: n }, (_, i) => at(x + Math.cos(i / n * Math.PI * 2) * r, y + Math.sin(i / n * Math.PI * 2) * r));
  flat(s, [at(0, 18), at(54, 18), at(54, 36), at(0, 36)], WHITE); flat(s, [at(0, 0), at(54, 0), at(54, 18), at(0, 18)], RED);
  flat(s, circle(11.405, 9, 6.625), WHITE, lift); flat(s, circle(15.03, 9, 7.25), RED, lift * 2);
  for (let i = 0; i < 5; i++) { const turn = i * Math.PI * .4, x = 15.03 + Math.sin(turn) * 3.65, y = 9 - Math.cos(turn) * 3.65; flat(s, Array.from({ length: 10 }, (_, j) => { const a = turn + j * Math.PI / 5, r = j % 2 ? .716 : 1.875; return at(x + Math.sin(a) * r, y - Math.cos(a) * r); }), WHITE, lift * 3); }
  return s;
}
/** Red and white pleats opened into a half circle: what hangs where a flag would, in the months a flag may not. */
export function fan(wide: number) {
  const s = silks(), r = wide / 2, n = 12; for (let i = 0; i < n; i++) { const a = -Math.PI * i / n, b = -Math.PI * (i + 1) / n, at = (q: number, t: number): P => [Math.cos(t) * q * r, Math.sin(t) * q * r + r / 2]; for (const [q0, q1, color] of [[0, .42, WHITE], [.42, .8, RED], [.8, 1, WHITE]] as const) flat(s, q0 ? [at(q0, a), at(q1, a), at(q1, b), at(q0, b)] : [at(0, 0), at(q1, a), at(q1, b)], `#${new THREE.Color(color).multiplyScalar(i % 2 ? 1 : .86).getHexString()}`); }
  return s;
}
/** Slanting bars of red and white, three long by two high: what is thrown on a wall in those months. */
export function bars(wide: number) {
  const s = silks(), high = wide * 2 / 3, n = 9, step = wide / n, lean = step; for (let i = -1; i < n; i++) { const x0 = -wide / 2 + i * step, clip = (x: number) => Math.max(-wide / 2, Math.min(wide / 2, x)); flat(s, [[clip(x0), -high / 2], [clip(x0 + step), -high / 2], [clip(x0 + step + lean), high / 2], [clip(x0 + lean), high / 2]], i % 2 ? RED : WHITE); }
  return s;
}
/** Vanda Miss Joaquim: three pale petals behind, two wide ones above, and a deep lip with an orange heart. Flat, facing +z. */
export function orchid(s: Silks, x: number, y: number, r: number, turn = 0, z = 0) {
  const petal = (a: number, long: number, wide: number, color: string, lift: number, start = 0) => { const pts: P[] = []; for (const side of [1, -1]) for (let i = 0; i < 6; i++) { const t = side > 0 ? i / 6 : 1 - i / 6, w = Math.sin(Math.PI * Math.min(1, t ** .8)) * wide * side, q = start + t * long; pts.push([x + Math.sin(a + turn) * q * r + Math.cos(a + turn) * w * r, y + Math.cos(a + turn) * q * r - Math.sin(a + turn) * w * r]); } flat(s, pts, color, z + lift); };
  for (const a of [0, 2.2, -2.2]) petal(a, .92, .27, '#e9b9e2', .002); for (const a of [1.05, -1.05]) petal(a, 1, .42, '#d98fd6', .004);
  petal(Math.PI, .78, .4, '#a8309c', .006); petal(Math.PI, .36, .17, '#ff9d2e', .008);
}
/** A swag of cloth `half` to each side: a band of the first colour over one of the second, gathered in folds. */
export function swag(half: number, first: string, second: string) {
  const s = silks(), n = 14, y = (u: number, v: number) => -v * (.35 + 1.25 * (1 - u * u));
  for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) {
    const at = (a: number, b: number) => { const u = a / n * 2 - 1, v = b / 6; return new THREE.Vector3(u * half, y(u, v), .1 + .13 * Math.sin(v * Math.PI) + (b % 2 ? .035 : 0)); }, q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i + 1, j)], g = new THREE.BufferGeometry().setFromPoints(q);
    const shade = new THREE.Color(j < 3 ? first : second).multiplyScalar(j % 2 ? 1 : .86); s.add(g, `#${shade.getHexString()}`);
  }
  for (const side of [-1, 1]) { s.add(new THREE.ConeGeometry(.17, .9, 6).translate(side * half, -.5, .14), RED); s.add(new THREE.SphereGeometry(.15, 7, 5).translate(side * half, 0, .16), WHITE); }
  return s;
}
/** A long pennant, red at the head and white below with a red edge, cut to a point. */
export function pennant(high: number, wide = 1.15) {
  const s = silks(), h = wide / 2, tip = -high;
  flat(s, [[-h, -1.5], [h, -1.5], [h * .62, tip + .9], [0, tip], [-h * .62, tip + .9]], RED); flat(s, [[-h * .74, -1.5], [h * .74, -1.5], [h * .42, tip + 1.2], [0, tip + .55], [-h * .42, tip + 1.2]], WHITE, .006);
  flat(s, [[-h, 0], [h, 0], [h, -1.5], [-h, -1.5]], RED, .004); s.box(wide + .2, .06, .06, 0, .02, 0, '#8d8a98'); return s;
}
/** Cloth wound round a square column: orchids on white, with a red head. */
export function orchidColumn(high: number, wide: number) {
  const s = silks(), h = wide / 2; s.box(wide, high, wide, 0, high / 2, 0, '#fbeef8'); s.box(wide + .04, high * .13, wide + .04, 0, high * .935, 0, RED); s.box(wide + .05, .14, wide + .05, 0, high * .865, 0, WHITE);
  for (let side = 0; side < 4; side++) { const face = silks(); for (let i = 0; i < high * 1.5; i++) orchid(face, ((i * .618 + side * .3) % 1 - .5) * wide * .62, .4 + i / 1.5 * .84, .3 + (i * 7 + side) % 3 * .05, i * 1.7, h + .012); const g = face.geometry(), color = g.getAttribute('color'), hex = new THREE.Color(); g.rotateY(side * Math.PI / 2); let n = 0; const p = g.getAttribute('position'); s.add(g, () => `#${hex.setRGB(color.getX(Math.min(n, p.count - 1)), color.getY(Math.min(n, p.count - 1)), color.getZ(Math.min(n++, p.count - 1))).getHexString()}`); }
  return s;
}
/** An orchid banner for a lamp post: both faces the right way round. */
export function banner(high = 2.6, wide = .95) {
  const s = silks(); s.box(wide, high, .03, 0, 0, 0, WHITE); for (const y of [-1, 1]) { s.box(wide + .02, high * .2, .036, 0, y * high * .4, 0, RED); s.box(wide + .16, .05, .05, 0, y * high / 2, 0, '#8d8a98'); }
  const face = (turn: number) => { const f = silks(); orchid(f, 0, .28, .44, .1, .02); orchid(f, -.16, -.4, .32, -.5, .022); orchid(f, .24, -.3, .22, .7, .024); const g = f.geometry(), color = g.getAttribute('color'), hex = new THREE.Color(); let n = 0; g.rotateY(turn); s.add(g, () => `#${hex.setRGB(color.getX(n), color.getY(n), color.getZ(n++)).getHexString()}`); };
  face(0); face(Math.PI); return s;
}
/** A line of small pennants, red and white by turns, that sags between its ends, with a bulb between each two. */
export function bunting(half: number, sag: number, bulbs = true, size = .34) {
  const s = silks(), n = Math.max(4, Math.round(half * 2 / (size * 1.15))), y = (u: number) => -sag * (1 - u * u);
  for (let i = 0; i < n; i++) { const a = i / n * 2 - 1, b = (i + 1) / n * 2 - 1, m = (a + b) / 2, w = (b - a) * half * .42; flat(s, [[m * half - w, y(m)], [m * half + w, y(m)], [m * half, y(m) - size]], i % 2 ? WHITE : RED); s.add(new THREE.CylinderGeometry(.008, .008, Math.hypot((b - a) * half, y(b) - y(a)), 3, 1, true).rotateZ(Math.atan2(y(b) - y(a), (b - a) * half) - Math.PI / 2).translate(m * half, (y(a) + y(b)) / 2, 0), '#4a4640'); if (bulbs) s.glows.push({ x: a * half, y: y(a) - .02, z: 0, size: size + .02, color: i % 2 ? '#ff4a50' : '#fff0dc' }); }
  return s;
}
/** A ball of folded card, red and white, with ribbons under it. */
export function paperBall(r: number) {
  const s = silks(), n = 32; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - y * y), a = i * 2.399963, out = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q), g = new THREE.CircleGeometry(r * .42, 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), out)).translate(out.x * r * .86, out.y * r * .86, out.z * r * .86); s.add(g, i % 2 ? RED : '#fff4f2'); const eye = new THREE.CircleGeometry(r * .2, 6); eye.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), out)).translate(out.x * r * .9, out.y * r * .9, out.z * r * .9); s.add(eye, i % 2 ? '#fff4f2' : RED); }
  s.add(new THREE.SphereGeometry(r * .8, 8, 6), '#b81c2a'); for (const [x, color] of [[-.04, RED], [.04, WHITE]] as const) s.box(.035, r * 1.9, .006, x, -r * 1.75, 0, color); s.box(.01, .3, .01, 0, r + .12, 0, '#cfc8ba'); s.glows.push({ x: 0, y: 0, z: 0, size: r * 3.2, color: '#ff5a58' }); return s;
}
/** An open steel tower with a bank of lamps on top, as they stand in rows round the parade ground. */
export function lightTower(high: number) {
  const s = silks(), w = .28, steel = '#3b3f47'; for (const x of [-w, w]) for (const z of [-w, w]) s.box(.05, high, .05, x, high / 2, z, steel);
  for (let y = .4; y < high; y += .8) for (const side of [-w, w]) { s.add(new THREE.BoxGeometry(.03, Math.hypot(w * 2, .8), .03).rotateZ(Math.atan2(w * 2, .8) * (side > 0 ? 1 : -1)).translate(0, y, side), steel); s.add(new THREE.BoxGeometry(.03, Math.hypot(w * 2, .8), .03).rotateX(Math.atan2(w * 2, .8) * (side > 0 ? 1 : -1)).translate(side, y, 0), steel); }
  s.box(2.2, .08, .1, 0, high + .1, 0, steel); s.box(2.2, .08, .1, 0, high + .8, 0, steel); for (let i = 0; i < 5; i++) for (const y of [.1, .8]) { s.box(.3, .3, .24, (i - 2) * .46, high + y, .1, '#23262c'); s.glows.push({ x: (i - 2) * .46, y: high + y, z: .26, size: 1.1, color: (i + (y > .5 ? 1 : 0)) % 2 ? '#ff3a44' : '#fff2e6' }); } return s;
}
