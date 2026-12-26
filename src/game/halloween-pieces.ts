import * as THREE from 'three';
import { silks } from './lunar-pieces';
import { rope, type P } from './raya-pieces';

/** What Halloween's strings and house fronts are made of (halloween-lights.ts puts them up). */
const ORANGE = '#ff8a1e', VIOLET = '#9a5cff', PAPER = '#2a1840';
export const SAG = 1.1;
const bat = (x: number, y: number, k: number): P[] => ([[0, .3], [.1, .46], [.16, .28], [.5, .5], [1.1, .34], [1.3, -.02], [1, .06], [.78, -.16], [.52, .04], [.26, -.2], [0, -.42]] as const).flatMap(([a, b]) => [[a, b] as const]).reduce<P[]>((all, [a, b], i, list) => { all.push([x + a * k, y + b * k]); if (i === list.length - 1) for (let j = list.length - 2; j > 0; j--) all.push([x - list[j][0] * k, y + list[j][1] * k]); return all; }, []);
/** A string across a road: orange and violet bulbs, with paper bats hung under it. The pumpkin lanterns are hung from it by halloween-lights.ts. */
export function batString(half: number, sag = SAG) {
  const s = silks(), at = (u: number): P => [u * half, -sag * (1 - u * u)]; let last = at(-1);
  for (let i = 1; i <= 28; i++) { const p = at(i / 14 - 1); s.add(new THREE.CylinderGeometry(.014, .014, Math.hypot(p[0] - last[0], p[1] - last[1]), 3, 1, true).rotateZ(Math.atan2(p[1] - last[1], p[0] - last[0]) - Math.PI / 2).translate((p[0] + last[0]) / 2, (p[1] + last[1]) / 2, 0), '#241a30'); const color = i % 2 ? ORANGE : VIOLET; s.add(new THREE.SphereGeometry(.055, 6, 4).translate(p[0], p[1] - .07, 0), color); s.glows.push({ x: p[0], y: p[1] - .07, z: 0, size: .5, color }); last = p; }
  for (const u of [-.72, -.22, .22, .72]) { const [x, y] = at(u), k = Math.abs(u) > .5 ? .62 : .8, points = bat(x, y - .72, k); s.add(new THREE.CylinderGeometry(.008, .008, .5, 3).translate(x, y - .3, 0), '#241a30'); s.add(new THREE.ShapeGeometry(new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b)))), PAPER); rope(s, points, VIOLET, { closed: true, r: .02, glow: .3 }); for (const e of [-.055, .055]) for (const z of [-.02, .02]) s.add(new THREE.CircleGeometry(.03 * k + .008, 8).translate(x + e, y - .72 + .22 * k, z), '#ffb03a'); }
  return s;
}
export function pole(height: number) { const s = silks(); s.add(new THREE.CylinderGeometry(.05, .07, height, 7).translate(0, height / 2, 0), '#2c2436'); s.add(new THREE.SphereGeometry(.12, 10, 8).translate(0, height + .08, 0), ORANGE); s.glows.push({ x: 0, y: height + .08, z: 0, size: .9, color: ORANGE }); return s; }
/** A rope web as wide as a house's front, with a fat woolly spider on it, after the gates at Woodgrove. It faces +z. */
export function houseWeb() {
  const s = silks(), n = 14, ends = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + .12, k = i % 2 ? 1 : .88; return [Math.cos(a) * 3.4 * k, Math.sin(a) * 2.5 * k] as const; });
  for (const [x, y] of ends) rope(s, [[0, 0], [x, y]], '#cfd2ea', { r: .022, glow: 0 }); for (let ring = 1; ring <= 6; ring++) rope(s, ends.flatMap(([x, y], i) => { const [bx, by] = ends[(i + 1) % n], k = ring / 6.6; return [[x * k, y * k], [(x + bx) / 2 * k * .93, (y + by) / 2 * k * .93]] as P[]; }), '#cfd2ea', { closed: true, r: .017, glow: 0 }); s.glows.length = 0;
  const X = 1.1, Y = -.35; s.add(new THREE.SphereGeometry(.44, 14, 10).scale(1, 1.15, .8).translate(X, Y + .5, .3), '#33204c'); s.add(new THREE.SphereGeometry(.28, 12, 8).translate(X, Y - .06, .3), '#412a5e'); for (const e of [-.1, .1]) { s.add(new THREE.SphereGeometry(.055, 8, 6).translate(X + e, Y - .16, .54), '#ff3a26'); s.glows.push({ x: X + e, y: Y - .16, z: .6, size: .4, color: '#ff2a1a' }); }
  for (const side of [-1, 1]) for (const [dx, dy, ex, ey] of [[.7, .75, 1.15, .4], [.8, .35, 1.3, -.1], [.75, -.05, 1.2, -.6], [.5, -.35, .75, -1]] as const) for (const [ax, ay, bx, by] of [[.2, 0, dx, dy], [dx, dy, ex, ey]] as const) { const l = Math.hypot(bx - ax, by - ay); s.add(new THREE.CylinderGeometry(.05, .05, l, 6).rotateZ(Math.atan2(by - ay, (bx - ax) * side) - Math.PI / 2).translate(X + side * (ax + bx) / 2, Y + (ay + by) / 2, .28), '#33204c'); }
  return s;
}
