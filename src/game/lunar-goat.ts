import * as THREE from 'three';
import type { LunarAnimal } from './lunar-animals';

/**
 * The Year of the Goat's lantern (lunar-animals.ts says which year gets which): silk over a wire frame, lit from inside and cut with white
 * paper flowers, as the street's centrepiece is each year. The animal is this game's own. It is modelled as a few rounded limbs run together, and its
 * body is over head height on thin legs, so that it needs no collider and hides nobody.
 */
type P = readonly [x: number, y: number, z: number];
type Limb = readonly [from: P, to: P, r0: number, r1: number];
const both = (l: (side: number) => Limb): Limb[] => [l(-1), l(1)];
const LIMBS: readonly Limb[] = [
  [[-1.75, 4.5, 0], [-.2, 4.35, 0], 1.12, 1.08], [[-.2, 4.35, 0], [1.25, 4.6, 0], 1.08, 1.16],
  [[1.35, 4.95, 0], [2.1, 6.0, 0], 1.0, .62], [[2.15, 6.35, 0], [3.2, 5.88, 0], .62, .34],
  // The chest's fleece, and a short tail turned up.
  [[1.7, 4.1, 0], [2.0, 5.0, 0], .6, .55], [[-2.75, 5.0, 0], [-3.2, 5.7, 0], .3, .16],
  ...both(s => [[-1.95, 4.0, s * .55], [-2.15, 2.75, s * .62], .72, .34]), ...both(s => [[-2.15, 2.75, s * .62], [-2.5, 1.95, s * .62], .34, .2]), ...both(s => [[-2.5, 1.95, s * .62], [-2.25, .55, s * .62], .2, .17]),
  [[1.35, 3.8, .5], [1.4, 2.2, .55], .5, .22], [[1.4, 2.2, .55], [1.36, .55, .55], .2, .16],
  // The near foreleg is lifted.
  [[1.5, 3.9, -.5], [2.45, 3.05, -.55], .5, .23], [[2.45, 3.05, -.55], [2.15, 1.95, -.55], .21, .16],
];
const HOOVES: readonly P[] = [[-2.22, .38, -.62], [-2.22, .38, .62], [1.36, .38, .55], [2.1, 1.78, -.55]];
/** Distance to the goat's skin, the limbs run together where they meet. */
function skin(x: number, y: number, z: number) {
  let sum = 0; const k = 5.5;
  for (const [[ax, ay, az], [bx, by, bz], r0, r1] of LIMBS) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz)));
    sum += Math.exp(-k * (Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - (r0 + (r1 - r0) * t)));
  }
  return -Math.log(Math.max(sum, 1e-30)) / k;
}
/** A surface from a distance, one point to each cell it passes through. */
function surface(at: (x: number, y: number, z: number) => number, min: P, max: P, cell: number) {
  const n = min.map((v, i) => Math.ceil((max[i] - v) / cell)), [nx, ny, nz] = n, field = new Float32Array((nx + 1) * (ny + 1) * (nz + 1)), id = (i: number, j: number, k: number) => i + (nx + 1) * (j + (ny + 1) * k);
  for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) field[id(i, j, k)] = at(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
  const point = new Int32Array(field.length).fill(-1), position: number[] = [], index: number[] = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let x = 0, y = 0, z = 0, hits = 0;
    const edge = (a: P, b: P) => { const p = field[id(i + a[0], j + a[1], k + a[2])], q = field[id(i + b[0], j + b[1], k + b[2])]; if (p < 0 === q < 0) return; const t = p / (p - q); x += a[0] + (b[0] - a[0]) * t; y += a[1] + (b[1] - a[1]) * t; z += a[2] + (b[2] - a[2]) * t; hits++; };
    for (const u of [0, 1]) for (const v of [0, 1]) { edge([0, u, v], [1, u, v]); edge([u, 0, v], [u, 1, v]); edge([u, v, 0], [u, v, 1]); }
    if (!hits) continue;
    point[id(i, j, k)] = position.length / 3; position.push(min[0] + (i + x / hits) * cell, min[1] + (j + y / hits) * cell, min[2] + (k + z / hits) * cell);
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (Math.min(a, b, c, d) < 0) return; if (flip) index.push(a, c, b, a, d, c); else index.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) {
    const s = field[id(i, j, k)] < 0;
    if (s !== field[id(i + 1, j, k)] < 0) quad(point[id(i, j - 1, k - 1)], point[id(i, j, k - 1)], point[id(i, j, k)], point[id(i, j - 1, k)], !s);
    if (s !== field[id(i, j + 1, k)] < 0) quad(point[id(i - 1, j, k - 1)], point[id(i - 1, j, k)], point[id(i, j, k)], point[id(i, j, k - 1)], !s);
    if (s !== field[id(i, j, k + 1)] < 0) quad(point[id(i - 1, j - 1, k)], point[id(i, j - 1, k)], point[id(i, j, k)], point[id(i - 1, j, k)], !s);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}

/** The metres of goat the picture covers, seen from its side. */
const FRAME = { x: -3.8, y: 0, size: 8.4 };
/** The silk as seen from the side: orange lit from within, the frame's wires, a red saddle cloth, and flowers and curls cut in white. */
function silk() {
  if (typeof document === 'undefined') return null;
  const N = 1024, canvas = document.createElement('canvas'); canvas.width = canvas.height = N; const c = canvas.getContext('2d')!;
  const px = (x: number) => (x - FRAME.x) / FRAME.size * N, py = (y: number) => N - (y - FRAME.y) / FRAME.size * N, m = N / FRAME.size;
  c.fillStyle = '#ea6408'; c.fillRect(0, 0, N, N);
  // Where the bulbs hang inside, the silk is nearly yellow.
  for (const [x, y, r] of [[-1.8, 4.5, 1.5], [0, 4.4, 1.5], [1.4, 4.7, 1.5], [1.8, 5.5, 1.2], [2.55, 6.2, 1], [-2.1, 3, .8], [1.4, 2.6, .8], [2.2, 3.1, .7]] as const) { const g = c.createRadialGradient(px(x), py(y), 0, px(x), py(y), r * m); g.addColorStop(0, 'rgba(255,196,66,.95)'); g.addColorStop(.55, 'rgba(255,158,34,.55)'); g.addColorStop(1, 'rgba(255,140,20,0)'); c.fillStyle = g; c.fillRect(0, 0, N, N); }
  // The wires: ribs round the body and a few along it.
  c.strokeStyle = 'rgba(140,44,0,.62)'; c.lineWidth = 3; const wire = (points: readonly (readonly [number, number])[]) => { c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(px(x), py(y)) : c.moveTo(px(x), py(y))); c.stroke(); };
  for (let x = -2.8; x < 1.8; x += .42) wire([[x, 3.1], [x + .05, 4.4], [x, 5.8]]); for (const y of [3.7, 4.3, 4.9]) wire([[-2.9, y + .1], [-.2, y - .1], [2.2, y + .15]]);
  for (let i = 0; i < 7; i++) { const t = i / 6; wire([[.9 + t * .7, 5.7 + t * .7], [2.3 + t * .5, 4.7 + t * .9]]); } for (let i = 0; i < 4; i++) wire([[2.2 + i * .3, 6.95 - i * .14], [2.2 + i * .3, 5.4]]);
  for (let y = .6; y < 3.4; y += .36) { wire([[-2.9, y], [-1.7, y]]); wire([[1, y], [2.8, y]]); }
  // The saddle cloth.
  c.save(); c.beginPath(); c.moveTo(px(-1.25), py(5.9)); c.lineTo(px(-1.35), py(4.25)); for (let i = 0; i <= 6; i++) c.quadraticCurveTo(px(-1.35 + (i + .5) * .31), py(3.98), px(-1.35 + (i + 1) * .31), py(4.25)); c.lineTo(px(.72), py(5.9)); c.closePath(); c.fillStyle = '#d3151d'; c.fill(); c.strokeStyle = '#ffd24a'; c.lineWidth = 9; c.stroke(); c.restore();
  // Cut paper, in white.
  c.strokeStyle = c.fillStyle = '#fff6df'; c.lineCap = 'round';
  const flower = (x: number, y: number, r: number, petals = 6) => { for (let i = 0; i < petals; i++) { const a = i * Math.PI * 2 / petals; c.save(); c.translate(px(x), py(y)); c.rotate(a); c.beginPath(); c.ellipse(0, -r * .62 * m, r * .24 * m, r * .4 * m, 0, 0, Math.PI * 2); c.fill(); c.restore(); } c.beginPath(); c.arc(px(x), py(y), r * .17 * m, 0, Math.PI * 2); c.fill(); };
  const curl = (x: number, y: number, r: number, turn: number, way = 1) => { c.lineWidth = r * .2 * m; c.beginPath(); for (let i = 0; i <= 26; i++) { const t = i / 26, a = turn + way * t * 4.6, q = r * (1 - t * .8); const X = px(x + Math.cos(a) * q), Y = py(y + Math.sin(a) * q); if (i) c.lineTo(X, Y); else c.moveTo(X, Y); } c.stroke(); };
  flower(-2.1, 4.35, .62, 8); flower(1.45, 4.25, .5); flower(-.3, 4.95, .42, 8);
  for (const [x, y, r, a, w] of [[-2.65, 5.1, .26, 0, 1], [-1.75, 5.25, .22, 2, -1], [-2.2, 3.3, .24, 1, 1], [-1.65, 3.6, .2, 3, -1], [.95, 5.0, .24, 1, 1], [2.1, 4.7, .24, 2, -1], [1.2, 3.5, .2, 0, 1], [1.45, 5.45, .26, 1, 1], [1.62, 6.0, .22, 3, -1], [.2, 3.75, .2, 0, 1], [-.5, 3.72, .2, 2.6, -1], [-1.05, 4.75, .13, 0, 1], [.42, 4.75, .13, 3, -1]] as const) curl(x, y, r, a, w);
  // The face: an eye with its brow, a nostril and a mouth.
  c.fillStyle = '#fff6df'; c.beginPath(); c.ellipse(px(2.55), py(6.44), .15 * m, .11 * m, .2, 0, Math.PI * 2); c.fill(); c.fillStyle = '#31130a'; c.beginPath(); c.ellipse(px(2.58), py(6.43), .085 * m, .085 * m, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#31130a'; c.lineWidth = 6; c.beginPath(); c.arc(px(2.55), py(6.38), .22 * m, -2.5, -.7); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(px(3.5), py(5.7)); c.quadraticCurveTo(px(3.2), py(5.6), px(2.92), py(5.74)); c.stroke(); c.beginPath(); c.arc(px(3.4), py(5.98), 6, 0, Math.PI * 2); c.fill();
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; return texture;
}
/** Darkens a lantern's edges, where its silk is seen aslant. */
function shade(g: THREE.BufferGeometry, color?: (x: number, y: number, z: number) => string) {
  const n = g.getAttribute('normal'), p = g.getAttribute('position'), out = new Float32Array(n.count * 3), c = new THREE.Color('#fff');
  for (let i = 0; i < n.count; i++) { const lit = .4 + .6 * Math.abs(n.getZ(i)) ** 1.2 + .08 * n.getY(i); if (color) c.set(color(p.getX(i), p.getY(i), p.getZ(i))); out.set([c.r * lit, c.g * lit, c.b * lit], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3)); return g;
}
export function buildGoat(): LunarAnimal {
  const body = shade(surface(skin, [-3.8, .3, -1.7], [4.3, 7.8, 1.7], .13)), p = body.getAttribute('position'), uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) uv.set([(p.getX(i) - FRAME.x) / FRAME.size, (p.getY(i) - FRAME.y) / FRAME.size], i * 2);
  body.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  const trims: THREE.BufferGeometry[] = [], add = (g: THREE.BufferGeometry, color: (x: number, y: number, z: number) => string) => { g.deleteAttribute('uv'); trims.push(shade(g.index ? g.toNonIndexed() : g, color)); };
  for (const side of [-1, 1]) {
    // A ridged horn that sweeps back, and an ear under it.
    const path = new THREE.CatmullRomCurve3([[2.1, 6.75, .24], [2.0, 7.55, .36], [1.4, 8.15, .58], [.5, 8.05, .82], [.05, 7.3, .98], [.2, 6.75, 1.04]].map(([x, y, z]) => new THREE.Vector3(x, y, z * side))), horn = new THREE.TubeGeometry(path, 44, 1, 8), at = horn.getAttribute('position'), mid = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= 44; i++) { const t = i / 44, r = .36 * (1 - t * .78) * (i % 4 < 2 ? 1 : .82); path.getPointAt(t, mid); for (let k = 0; k <= 8; k++) { const n = i * 9 + k; v.fromBufferAttribute(at, n).sub(mid).multiplyScalar(r).add(mid); at.setXYZ(n, v.x, v.y, v.z); } }
    horn.computeVertexNormals(); add(horn, (x, y) => (Math.floor((x * 3.1 + y * 2.3) * 2) % 2 ? '#ffe9b0' : '#ffd070'));
    const ear = new THREE.SphereGeometry(1, 10, 6); ear.scale(.52, .15, .22); ear.rotateZ(.2); ear.rotateY(side * .9); ear.translate(1.75, 6.45, side * .82); add(ear, () => '#ff9a2a');
  }
  const beard = new THREE.ConeGeometry(.2, .95, 7); beard.rotateX(Math.PI); beard.rotateZ(-.2); beard.translate(2.95, 5.1, 0); add(beard, () => '#fff0cc');
  for (const [x, y, z] of HOOVES) { const hoof = new THREE.CylinderGeometry(.17, .25, .42, 8); hoof.translate(x, y, z); add(hoof, () => '#a83a12'); }
  // A collar of flowers, with a bell.
  for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9, x = 1.72 + Math.cos(a) * .72, y = 5.42 - Math.cos(a) * .5, z = Math.sin(a) * .98, f = new THREE.SphereGeometry(.19, 7, 5); f.translate(x + .06, y, z); add(f, () => ['#ff5f8e', '#ffd34f', '#ff3a3a'][i % 3]); }
  const bell = new THREE.SphereGeometry(.24, 9, 7); bell.translate(2.52, 4.75, 0); add(bell, () => '#ffe27a');
  const trim = new THREE.BufferGeometry(); for (const name of ['position', 'color']) trim.setAttribute(name, new THREE.Float32BufferAttribute(trims.flatMap(g => Array.from(g.getAttribute(name).array)), 3)); trims.forEach(g => g.dispose()); body.deleteAttribute('normal');
  return { glows: [{ x: -1.7, y: 4.8, z: 0, size: 7, color: '#ff8a1e' }, { x: 1.2, y: 4.9, z: 0, size: 7, color: '#ff8a1e' }, { x: 2.4, y: 6.3, z: 0, size: 4.4, color: '#ff8a1e' }], parts: [{ geometry: body, map: silk() }, { geometry: trim, map: null }], triangles: body.index!.count / 3 + trim.getAttribute('position').count / 3 };
}
