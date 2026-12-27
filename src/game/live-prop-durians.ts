/**
 * The durian stall: a counter with baskets under it, a sloping rack of durians behind, and where each fruit ends up once the
 * rack gives way. The mockup the owner approved on 2026-12-28, with fewer triangles. It faces +z.
 */
import * as THREE from 'three';
import { hash, join, letters, painted, part } from './prop-parts';

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => (o: THREE.Object3D) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); };
const GREEN = '#2f7a55', WOOD = '#8a6a45', LEAN = -.5;

/** One fruit, upright on its middle: a husk of spikes, darker down between them, and a stub of stalk. */
export function durianGeometry() {
  const spikes = 62, a = .115, b = .15, p: number[] = [], c: number[] = [], core = part(new THREE.SphereGeometry(1, 9, 7).scale(a, b, a), '#4c4a1c'), n = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
  for (let i = 0; i < spikes; i++) {
    const y = 1 - (i + .5) / spikes * 2, r = Math.sqrt(1 - y * y), t = i * 2.39996, k = hash(i, 3); n.set(Math.cos(t) * r, y, Math.sin(t) * r); u.crossVectors(up, n).normalize(); w.crossVectors(n, u);
    const foot = (q: number) => v.set(n.x * a, n.y * b, n.z * a).addScaledVector(u, Math.cos(q * 2.0944) * .031).addScaledVector(w, Math.sin(q * 2.0944) * .031).addScaledVector(n, -.006).toArray(), tip = new THREE.Vector3(n.x * a, n.y * b, n.z * a).addScaledVector(n, .027).toArray();
    const low = new THREE.Color(.2 + k * .08, .21 + k * .02, .045), high = new THREE.Color(.42 + k * .14, .44 + k * .04, .1);
    for (let q = 0; q < 3; q++) { p.push(...foot(q), ...foot((q + 1) % 3), ...tip); c.push(...low.toArray(), ...low.toArray(), ...high.toArray()); }
  }
  const husk = new THREE.BufferGeometry(); husk.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); husk.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); husk.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); husk.computeVertexNormals();
  return join([husk, core, part(new THREE.CylinderGeometry(.012, .014, .06, 5), '#7a6238', at(0, .18, 0, 0, 0, .15))]);
}
function basket(colour: string, x: number, y: number, z: number, w: number, h: number, d: number) {
  const p = [part(box(w, .015, d), colour, at(x, y + .008, z))];
  for (const s of [-1, 1]) {
    for (const t of [.12, .5, .94]) p.push(part(box(w + .02, h * .2, .014), colour, at(x, y + h * t, z + s * d / 2)), part(box(.014, h * .2, d + .02), colour, at(x + s * w / 2, y + h * t, z)));
    for (let i = 0; i <= 4; i++) p.push(part(box(.018, h, .012), colour, at(x - w / 2 + i * w / 4, y + h / 2, z + s * d / 2))); for (let i = 1; i < 3; i++) p.push(part(box(.012, h, .018), colour, at(x + s * w / 2, y + h / 2, z - d / 2 + i * d / 3)));
  }
  return p;
}
/** The counter and what is under it, which is still there afterwards. */
export function stallCounter() {
  const p = [part(box(2.3, .05, .72), WOOD, at(0, .74, .28))];
  for (const x of [-1.08, 1.08]) { for (const z of [0, .56]) p.push(part(box(.05, .74, .05), GREEN, at(x, .37, z))); p.push(part(box(.045, 1.93, .045), GREEN, at(x * 1.02, .97, -.68))); }
  for (const x of [-.74, 0, .74]) { p.push(...basket(x ? '#1f8f4a' : '#cfd2cf', x, 0, .22, .66, .3, .46)); if (x) p.push(...basket('#1f8f4a', x, .32, .22, .66, .3, .46)); }
  return join(p);
}
/** The rack, about its own foot: `rackPose` stands it up or lays it over. */
export function stallRack() {
  const p = [-1.1, 0, 1.1].map(x => part(box(.045, 1.3, .045), GREEN, at(x, .65, 0))); for (let i = 0; i < 7; i++) p.push(part(box(2.24, .035, .03), GREEN, at(0, .1 + i * .19, .03))); return join(p);
}
/** `given` from 0, standing, to 1, tipped over the counter. */
export function rackPose(o: THREE.Object3D, given: number) { o.position.set(0, .77 + given * .06, -.02 + given * .16); o.rotation.set(LEAN + given * .95, 0, given * .06); }
/** Two price cards on the counter. */
export function stallCards() {
  const card = (n: number, x: number) => { const g = new THREE.PlaneGeometry(.26, .165), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + n) / 2); return g.rotateX(-.25).translate(x, 1.1, .7); };
  return join([card(0, -.72), card(1, .72)]);
}
export const cardSheet = () => painted(512, 160, () => [247, 245, 238], (g, w, h) => { g.strokeStyle = '#c62420'; g.lineWidth = 8; for (const x of [0, .5]) g.strokeRect(w * x + 6, 6, w / 2 - 12, h - 12); letters([['猫山王', .25, .45, 64, '#c62420'], ['$18/kg', .25, .85, 58, '#c62420'], ['D24', .75, .45, 64, '#c62420'], ['$12/kg', .75, .85, 58, '#c62420']])(g, w, h); }, 8);

export interface Durian { from: THREE.Vector3; turn: THREE.Euler; size: number; to: THREE.Vector3; lie: THREE.Euler; after: number; takes: number }
let fruit: Durian[] | undefined;
/** Every durian on the stall, where it rests, and where and when it lands. The same on every stall. */
export function durians(): readonly Durian[] {
  if (fruit) return fruit;
  const rest: THREE.Vector3[] = [], lean = new THREE.Vector3(1, 0, 0), floor: [number, number][] = [];
  for (let row = 0; row < 5; row++) { const n = 9 - row % 2; for (let i = 0; i < n; i++) rest.push(new THREE.Vector3((i - (n - 1) / 2) * .245, .16 + row * .235, .17).applyAxisAngle(lean, LEAN).add(new THREE.Vector3(0, .79, 0))); }
  for (const x of [-.72, .72]) for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) rest.push(new THREE.Vector3(x + (i - (3 - row) / 2) * .235, .9 + row * .19, .46 + row % 2 * .02));
  for (let i = 0; i < 4000 && floor.length < rest.length; i++) { const x = (hash(i, 1) - .5) * 2.9, z = .78 + hash(i, 2) ** 1.25 * 1.55, room = i < 2600 ? .235 : .17; if (floor.every(([a, b]) => Math.hypot(a - x, b - z) > room)) floor.push([x, z]); }
  // The ones on top come down first and roll furthest.
  floor.sort((a, b) => b[1] - a[1]); const order = rest.map((_, i) => i).sort((a, b) => rest[b].y - rest[a].y);
  fruit = rest.map((from, i) => {
    const rank = order.indexOf(i), k = (m: number) => hash(i, m), [x, z] = floor[rank] ?? [from.x, .8];
    return { from, turn: new THREE.Euler((k(5) - .5) * .9, k(6) * 6, (k(7) - .5) * .9), size: .92 + k(8) * .16, to: new THREE.Vector3(x, .118, z), lie: new THREE.Euler(1.1 + k(9) * .8 + Math.PI * 2 * (k(12) > .5 ? 1 : 0), k(10) * 6, 1.2 + k(11) * .6), after: rank / rest.length * .32, takes: .42 + k(13) * .16 };
  });
  return fruit;
}
/** Puts a durian where it is `t` seconds after the rack let go. */
export function poseDurian(o: THREE.Object3D, d: Durian, t: number) {
  const k = Math.max(0, Math.min(1, (t - d.after) / d.takes)), settle = Math.max(0, Math.min(1, (t - d.after - d.takes) / .22));
  o.position.set(d.from.x + (d.to.x - d.from.x) * k, d.from.y + (d.to.y - d.from.y) * k * k + Math.sin(k * Math.PI) * .12 + Math.sin(settle * Math.PI) * .05, d.from.z + (d.to.z - d.from.z) * k);
  o.rotation.set(d.turn.x + (d.lie.x - d.turn.x) * k, d.turn.y + (d.lie.y - d.turn.y) * k, d.turn.z + (d.lie.z - d.turn.z) * k); o.scale.setScalar(d.size);
}
