/**
 * What the props in live-props look like, whole and spent. Shapes and sizes are the mockup the owner approved on
 * 2026-12-23; docs/STREET-PROPS.md says what each rests on. Each kind is two or three meshes that share geometry and
 * materials, so a whole street of them is a handful of instanced draws.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { LivePropKind } from './live-props';

const hash = (x: number, y: number) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
export const noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
export const fbm = (x: number, y: number, octaves = 4) => { let a = .5, t = 0; for (let i = 0; i < octaves; i++) { t += a * noise(x, y); x = x * 2.03 + 11; y = y * 2.03 + 7; a *= .5; } return t; };
type Rgb = readonly [number, number, number];
const hex = (h: string): Rgb => { const c = parseInt(h.slice(1), 16); return [c >> 16, c >> 8 & 255, c & 255]; };
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
/** A painted picture: worn colour worked out small, then lettering drawn over it at full size. Plain colour where there is no canvas (tests, the simulation thread). */
function painted(w: number, h: number, pixel: (u: number, v: number) => Rgb, draw?: Draw, detail = 4): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const small = document.createElement('canvas'), big = document.createElement('canvas'); small.width = w / detail; small.height = h / detail; big.width = w; big.height = h;
  const s = small.getContext('2d'), g = big.getContext('2d'); if (!s || !g) return null;
  const d = s.createImageData(small.width, small.height);
  for (let y = 0; y < small.height; y++) for (let x = 0; x < small.width; x++) d.data.set([...pixel((x + .5) / small.width, 1 - (y + .5) / small.height), 255], (y * small.width + x) * 4);
  s.putImageData(d, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, w, h); draw?.(g, w, h);
  const t = new THREE.CanvasTexture(big); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
const letters = (list: [text: string, x: number, y: number, size: number, colour: string][], alpha = 1): Draw => (g, w, h) => { g.save(); g.globalAlpha = alpha; g.textAlign = 'center'; for (const [t, x, y, size, colour] of list) { g.fillStyle = colour; g.font = `bold ${size}px "PingFang SC","Microsoft YaHei",Arial`; g.fillText(t, x * w, y * h); } g.restore(); };
const material = (o: THREE.MeshStandardMaterialParameters, map: THREE.Texture | null = null, fallback = '#888888') => new THREE.MeshStandardMaterial({ ...o, ...(map ? { map } : { color: fallback }) });

type Profile = readonly (readonly [number, number])[];
function lathe(profile: Profile, segments = 28) {
  const g = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(p[0], p[1])), segments), y = g.attributes.position, uv = g.attributes.uv, ys = profile.map(p => p[1]), low = Math.min(...ys), high = Math.max(...ys);
  for (let i = 0; i < y.count; i++) uv.setY(i, (y.getY(i) - low) / (high - low || 1)); return g;
}
/** A plain part in one colour, ready to be merged with others that share the vertex-coloured material. */
function part(g: THREE.BufferGeometry, colour: string, place?: (m: THREE.Object3D) => void) {
  if (place) { const o = new THREE.Object3D(); place(o); o.updateMatrix(); g.applyMatrix4(o.matrix); }
  const c = new THREE.Color(colour), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
function join(parts: THREE.BufferGeometry[]) { const plain = parts.map(p => p.index ? p.toNonIndexed() : p), g = mergeGeometries(plain)!; new Set([...parts, ...plain]).forEach(p => p.dispose()); return g; }
const pipe = (points: readonly [number, number, number][], radius: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 14, radius, 6);
const TEAL = '#2f8b90', STEEL = '#aeb4b6', BRASS = '#b88c3c', RUBBER = '#1a1b1d';
const GAS = { radius: .157, top: .44 }, DRUM = .292;

function gasBody() {
  const { radius: r, top: H } = GAS, y0 = .045, p: [number, number][] = [[0, y0]], mid = (y0 + H) / 2;
  for (let i = 1; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push([Math.sin(a) * r, y0 + .075 * (1 - Math.cos(a))]); }
  p.push([r, mid - .012], [r + .0035, mid], [r, mid + .012]);
  for (let i = 7; i >= 0; i--) { const a = i / 7 * Math.PI / 2; p.push([Math.sin(a) * r, H - .09 * (1 - Math.cos(a))]); }
  return lathe(p).rotateY(-Math.PI / 2);
}
function gasFittings(hose: boolean) {
  const { radius, top: H } = GAS, top = H + .125, cr = radius * .74, parts = [
    part(lathe([[cr, 0], [radius * .78, 0], [radius * .8, .07], [radius * .76, .07]], 24), TEAL),
    part(new THREE.TorusGeometry(cr, .0115, 7, 28, Math.PI * 1.72), TEAL, o => { o.rotation.set(Math.PI / 2, 0, -.3 - Math.PI * .36); o.position.y = top; }),
    part(new THREE.CylinderGeometry(.028, .034, .03, 12), TEAL, o => { o.position.y = H + .008; }),
    part(new THREE.CylinderGeometry(.014, .017, .06, 6), BRASS, o => { o.position.y = H + .045; }),
    part(new THREE.CylinderGeometry(.009, .009, .045, 6), BRASS, o => { o.position.set(.024, H + .05, 0); o.rotation.z = Math.PI / 2; }),
  ];
  for (const a of [.5, 2.55, 4.45]) for (const inside of [false, true]) { const g = new THREE.CylinderGeometry(cr + (inside ? -.002 : .002), cr + (inside ? -.002 : .002), .15, 4, 1, true, a - .2, .4); if (inside) { const i = g.index!; for (let n = 0; n < i.count; n += 3) { const q = i.getX(n); i.setX(n, i.getX(n + 1)); i.setX(n + 1, q); } g.attributes.normal.array.forEach((v, n, all) => { (all as Float32Array)[n] = -v; }); } parts.push(part(g, TEAL, o => { o.position.y = top - .072; })); }
  if (hose) parts.push(part(lathe([[0, H + .07], [.03, H + .07], [.034, H + .082], [.055, H + .09], [.057, H + .104], [.03, H + .122], [.022, H + .126], [0, H + .126]], 14), '#8fa9b8'), part(pipe([[-.05, H + .095, 0], [-.13, H + .1, -.02], [-.24, H - .02, -.09], [-.3, H - .28, -.2], [-.31, .02, -.24]], .0085), RUBBER));
  else parts.push(part(new THREE.CylinderGeometry(.0165, .0165, .034, 10), '#c3261d', o => { o.position.y = H + .088; }));
  return join(parts);
}
function drumBody() {
  const p: [number, number][] = [[0, .012], [.235, .012], [.252, .02], [.262, .05]];
  for (let i = 0; i <= 12; i++) { const t = i / 12; p.push([.262 + Math.sin(t * Math.PI) * (DRUM - .262) - (i === 6 ? .004 : 0), .06 + t * .8]); }
  p.push([.258, .872], [.276, .888], [.277, .905], [.266, .912], [.27, .93], [.262, .937], [.253, .93], [.25, .8], [.262, .4], [.24, .03], [0, .025]); return lathe(p, 32);
}
const drumLid = () => join([part(lathe([[.28, .925], [.278, .944], [.262, .95], [.2, .95], [.19, .938], [0, .938]], 32), '#242628'), part(new THREE.TorusGeometry(.279, .0075, 6, 32), STEEL, o => { o.position.y = .925; o.rotation.x = Math.PI / 2; }), part(new THREE.BoxGeometry(.075, .018, .012), STEEL, o => { o.position.set(.12, .925, .262); o.rotation.y = -.43; })]);
function extinguisherBody() {
  const r = .07, H = .36, p: [number, number][] = [[0, .004], [r * .9, .004], [r, .016], [r, H]]; for (let i = 1; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push([Math.cos(a) * (r - .018) + .018 * (1 - i / 6) + .012 * i / 6, H + Math.sin(a) * .055]); } return lathe(p, 20).rotateY(-Math.PI / 2);
}
function extinguisherFittings() {
  const H = .36; return join([part(new THREE.CylinderGeometry(.018, .02, .045, 10), STEEL, o => { o.position.y = H + .07; }), part(new THREE.BoxGeometry(.05, .03, .028), STEEL, o => { o.position.y = H + .1; }),
    part(new THREE.BoxGeometry(.12, .006, .02), RUBBER, o => { o.position.set(.06, H + .135, 0); o.rotation.z = .32; }), part(new THREE.BoxGeometry(.11, .006, .02), RUBBER, o => { o.position.set(.062, H + .09, 0); o.rotation.z = -.12; }),
    part(new THREE.TorusGeometry(.012, .002, 4, 10), '#d9b33a', o => o.position.set(.012, H + .112, .026)), part(new THREE.CylinderGeometry(.014, .014, .012, 10), '#e9efe9', o => { o.position.set(-.006, H + .092, .02); o.rotation.x = Math.PI / 2; }),
    part(pipe([[-.022, H + .095, 0], [-.07, H + .1, .01], [-.1, H + .02, .02], [-.098, H - .12, .03], [-.09, H - .22, .03]], .009), RUBBER), part(new THREE.CylinderGeometry(.013, .009, .055, 8), RUBBER, o => o.position.set(-.09, H - .25, .03)),
    part(new THREE.TorusGeometry(.072, .004, 5, 20), RUBBER, o => { o.position.y = .16; o.rotation.x = Math.PI / 2; o.scale.z = 2.4; })]);
}
/** A filled bag lying flat: two sheets that meet at a seam, sagging and creased. */
function bag(w: number, d: number, h: number, seed = 1, full = 1) {
  const N = 16, M = 12, pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (const top of [1, 0]) for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
    // Bunched toward the edges, where the shape turns.
    const u = Math.sin((i / N - .5) * Math.PI), v = Math.sin((j / M - .5) * Math.PI), f = Math.pow(Math.max(0, 1 - Math.abs(u) ** 4.5), .46) * Math.pow(Math.max(0, 1 - Math.abs(v) ** 3.6), .46), crease = (fbm(u * 5 + seed * 7, v * 5 + seed * 3) - .47) * .32;
    pos.push(u * w / 2, (top ? .32 * h + f * h * .68 * (1 + crease) * full : .32 * h - f * h * .32) + (1 - f) * .004, v * d / 2 * (1 - .1 * Math.abs(u) ** 6 * (1 - Math.abs(v)))); uv.push((u + 1) / 2, (1 - v) / 2);
  }
  const sheet = (N + 1) * (M + 1); for (const k of [0, 1]) for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = k * sheet + j * (N + 1) + i, b = a + N + 1; if (k) index.push(a, a + 1, b, b, a + 1, b + 1); else index.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g;
}
function stack(rows: readonly number[], w: number, d: number, h: number, topFull = 1) {
  const bags: THREE.BufferGeometry[] = []; let y = 0;
  rows.forEach((count, r) => { const last = r === rows.length - 1; for (let i = 0; i < count; i++) { const seed = r * 5 + i + 1, slack = last && i === 0 ? topFull : 1; bags.push(bag(w, d, h, seed, slack).rotateY((hash(seed, 1) - .5) * .1 + ((rows.length - 1 - r) % 2 ? Math.PI : 0)).translate((hash(seed, 2) - .5) * .06, y, (i - (count - 1) / 2) * d * .93)); } y += h * .87; });
  return join(bags);
}
function openSack() {
  const N = 28, M = 12, R = .215, h = .48, pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const t = i / N * Math.PI * 2, v = j / M, k = noise(Math.cos(t) * 2.4 + 5, Math.sin(t) * 2.4 + 5); let r = R * (.86 + Math.sin(Math.min(1, v * 1.15) * Math.PI) * .2) * (1 + (k - .5) * .16 * v) * (v < .06 ? .86 : 1), y = v * h; if (v > .86) { const q = (v - .86) / .14; r += Math.sin(q * Math.PI) * .012 + .028 * q; y = h * .86 + Math.sin(q * Math.PI * .75) * .03 - q * .035; } pos.push(Math.sin(t) * r, y, Math.cos(t) * r); uv.push(i / N * 2, v); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const p = j * (N + 1) + i, q = p + N + 1; index.push(p, p + 1, q, q, p + 1, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g;
}
const mound = () => { const p: [number, number][] = []; for (let i = 0; i <= 8; i++) { const q = 1 - i / 8; p.push([q * .208, .384 + (1 - q) * .13 - (1 - q) ** 3 * .03]); } return lathe(p, 24); };
function heap(r: number, h: number) {
  const N = 26, M = 8, pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const t = i / N * Math.PI * 2, q = j / M, k = .75 + noise(Math.cos(t) * 1.7 + 3, Math.sin(t) * 1.7 + 3) * .5; pos.push(Math.cos(t) * q * r * k, h * (1 - q) ** 1.35 * (.85 + fbm(Math.cos(t) * q * 5 + 5, Math.sin(t) * q * 5 + 5) * .3) + .002, Math.sin(t) * q * r * k); uv.push(Math.cos(t) * q, Math.sin(t) * q); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const p = j * (N + 1) + i, q = p + N + 1; index.push(p, p + 1, q, q, p + 1, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g;
}
/** What is left of a cylinder: split down one side, its lips blown outward. */
function tornShell() {
  const r = GAS.radius, H = .43, N = 40, M = 12, pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const u = i / N, v = j / M, edge = (Math.abs(u - .5) * 2) ** 9 * (Math.max(0, v - .12) / .88) ** .8, R = r * (v < .16 ? Math.sin(v / .16 * Math.PI / 2) : 1) * (1 + edge * 1.05 + (noise(u * 7, v * 5) - .5) * .16 * v), a = u * Math.PI * 2 + (u - .5) * -.75 * (Math.abs(u - .5) * 2) ** 6 * v; pos.push(Math.sin(a) * R, .03 + v * H * .86 + (noise(u * 26, 3) - .5) * .13 * v ** 3, Math.cos(a) * R); uv.push(u, v); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g;
}
const GRAIN: Partial<Record<LivePropKind, readonly [string, string]>> = { turmeric: ['#e2a21a', '#c17d0a'], chilli: ['#a32a14', '#6d190b'], flour: ['#f6f1e4', '#ddd5c2'], cement: ['#b1ada3', '#8f8b82'], rice: ['#f2ecd9', '#d3c8a6'] };

/** One set of shapes and materials for a scene. */
export function createLivePropModels() {
  const made = new Map<string, unknown>();
  const once = <T,>(key: string, make: () => T): T => { if (!made.has(key)) made.set(key, make()); return made.get(key) as T; };
  const plain = () => once('plain', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .15 }));
  const cloth = (kind: 'rice' | 'flour' | 'cement' | 'gunny') => once(`cloth-${kind}`, () => {
    const [base, dark] = ({ rice: ['#cda765', '#93703c'], flour: ['#eee8da', '#cfc7b4'], cement: ['#b4b0a6', '#8f8c84'], gunny: ['#c2995a', '#84622f'] } as const)[kind].map(hex);
    const draw: Draw | undefined = kind === 'rice' ? (g, w, h) => { g.fillStyle = 'rgba(35,51,44,.8)'; for (const [u, k] of [[.44, .006], [.47, .009], [.5, .006], [.53, .009], [.56, .006]]) g.fillRect((u - k) * w, 0, k * 2 * w, h); letters([['白米', .22, .45, h * .17, '#1f4030'], ['50 KG', .22, .66, h * .12, '#a92d20'], ['白米', .78, .45, h * .17, '#1f4030'], ['50 KG', .78, .66, h * .12, '#a92d20']], .85)(g, w, h); }
      : kind === 'flour' ? letters([['FLOUR', .5, .42, h_(.17), '#2b4f8a'], ['面粉', .5, .62, h_(.16), '#a92d20'], ['25 KG', .5, .78, h_(.09), '#2b4f8a']], .85)
      : kind === 'cement' ? (g, w, h) => { g.fillStyle = 'rgba(33,96,64,.88)'; g.fillRect(0, h * .27, w, h * .13); g.fillRect(0, h * .77, w, h * .05); letters([['CEMENT', .5, .61, h * .19, '#2c3a33'], ['50 KG', .5, .72, h * .08, '#2c3a33']], .85)(g, w, h); } : undefined;
    return material({ roughness: 1, side: THREE.DoubleSide }, painted(512, 384, (u, v) => { const x = u * 128, y = v * 96; return mix(base, dark, Math.min(1, (x + y) % 2 * .22 + hash(Math.floor(x), Math.floor(y)) * .3 + (fbm(u * 12, v * 9) - .35) * .5)); }, draw), `#${new THREE.Color(base[0] / 255, base[1] / 255, base[2] / 255).getHexString()}`);
  });
  const h_ = (share: number) => 384 * share;
  const paint = (kind: 'gas' | 'drum' | 'extinguisher' | 'soot') => once(`paint-${kind}`, () => {
    if (kind === 'gas') { const base = hex('#2f8f93'), dark = hex('#236c6f'), chip = hex('#6b4a37'); return material({ roughness: .48, metalness: .15 }, painted(1024, 512, (u, v) => fbm(u * 146, v * 73, 3) > .76 - Math.max(0, .14 - v) * 1.1 ? chip : mix(base, dark, Math.max(0, fbm(u * 14, v * 7) - .35) * 1.1), letters([.25, .75].flatMap(x => [['LPG', x, .51, 104, '#e9f1ee'], ['12.7 kg', x, .78, 46, '#e9f1ee']] as [string, number, number, number, string][]))), '#2f8f93'); }
    if (kind === 'drum') return material({ roughness: .42 }, painted(512, 512, (u, v) => { const n = fbm(u * 8, v * 8); let c = mix([24, 88, 190], [17, 66, 152], n); if (fbm(u * 170, v * 6, 3) > .74) c = mix(c, [120, 160, 215], .3); return mix(c, [120, 108, 88], Math.max(0, .16 - v) * 2.4 * n * 1.6); }), '#1853ab');
    if (kind === 'soot') return material({ roughness: .72, metalness: .3, side: THREE.DoubleSide }, painted(256, 128, (u, v) => mix([36, 118, 121], [26, 23, 22], Math.min(1, Math.max(0, (v - .12) * 1.5 + (fbm(u * 7, v * 3.4) - .45) * 2.2)))), '#2a2826');
    return material({ roughness: .28, metalness: .1 }, painted(512, 256, () => hex('#c0211b'), (g, w, h) => { g.fillStyle = '#f3f1ea'; g.fillRect(w * .13, h * .23, w * .24, h * .53); g.fillStyle = '#c0211b'; g.fillRect(w * .13, h * .23, w * .24, h * .1); letters([['ABC POWDER', .25, .305, 17, '#ffffff'], ['4 kg', .25, .43, 20, '#222222']])(g, w, h); g.fillStyle = '#444'; for (let i = 0; i < 6; i++) g.fillRect(w * .155, h * (.49 + i * .037), w * (.19 - i % 3 * .03), 2); }), '#c0211b');
  });
  const grain = (kind: LivePropKind) => once(`grain-${kind}`, () => { const [a, b] = (GRAIN[kind] ?? GRAIN.flour!).map(hex); return material({ roughness: 1 }, painted(128, 128, (u, v) => mix(a, b, noise(u * 90, v * 90) * .7 + fbm(u * 5, v * 5) * .4), undefined, 1), (GRAIN[kind] ?? GRAIN.flour!)[0]); });
  const shape = (key: string, make: () => THREE.BufferGeometry) => once(`shape-${key}`, make);
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
  const group = (...parts: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...parts); return g; };
  const stacks = { rice: [[1, 1, 1, 1], .78, .5, .17], flour: [[1, 1], .66, .44, .17], cement: [[2, 2, 2], .7, .46, .14] } as const;
  const sign = () => once('sign', () => material({ roughness: .5 }, painted(256, 350, () => hex('#b8231c'), (g, w, h) => { g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16); g.fillRect(100, 85, 55, 115); g.beginPath(); g.arc(127, 86, 27, Math.PI, 0); g.fill(); g.fillRect(118, 39, 19, 25); g.fillRect(118, 39, 55, 8); g.lineWidth = 8; g.beginPath(); g.moveTo(118, 50); g.quadraticCurveTo(70, 55, 75, 135); g.stroke(); letters([['FIRE', .5, .7, 25, '#fff'], ['EXTINGUISHER', .5, .78, 25, '#fff'], ['灭火器', .5, .862, 20, '#fff'], ['PEMADAM API', .5, .934, 20, '#fff']])(g, w, h); }), '#b8231c'));
  return {
    /** The prop as it stands, its feet at the origin. An extinguisher hangs with its back to -z, its sign above it apart. */
    whole(kind: LivePropKind, variant = 0): THREE.Group {
      if (kind === 'gas') return group(mesh(shape('gas', gasBody), paint('gas')), mesh(shape(variant % 3 === 0 ? 'gas-hose' : 'gas-cap', () => gasFittings(variant % 3 === 0)), plain()));
      if (kind === 'drum') return variant % 2 ? group(mesh(shape('drum', drumBody), paint('drum'))) : group(mesh(shape('drum', drumBody), paint('drum')), mesh(shape('lid', drumLid), plain()));
      if (kind === 'extinguisher') return group(mesh(shape('ext', extinguisherBody), paint('extinguisher')), mesh(shape('ext-fittings', extinguisherFittings), plain()));
      if (kind === 'turmeric' || kind === 'chilli') return group(mesh(shape('sack', openSack), cloth('gunny')), mesh(shape('mound', mound), grain(kind)));
      const [rows, w, d, h] = stacks[kind]; return group(mesh(shape(`stack-${kind}`, () => stack(rows, w, d, h)), cloth(kind)));
    },
    sign: () => mesh(shape('sign', () => new THREE.BoxGeometry(.2, .273, .006)), sign()),
    /** What is left once it is spent, lying where it was. The drum is only its empty self, on end; the visuals lay it down. */
    spent(kind: LivePropKind): THREE.Group {
      if (kind === 'gas') { const shell = mesh(shape('torn', tornShell), paint('soot')); shell.rotation.set(0, .5, 1.28); shell.position.y = .15; const ring = mesh(shape('ring', () => part(new THREE.TorusGeometry(GAS.radius * .74, .0115, 6, 24, 4.7), '#2a5f60')), plain()); ring.rotation.set(Math.PI / 2 - .1, 0, .6); ring.position.set(.5, .03, .28); return group(shell, ring); }
      if (kind === 'drum') return this.whole('drum', 1);
      if (kind === 'extinguisher') return this.whole('extinguisher');
      const pile = mesh(shape('heap', () => heap(.36, .15)), grain(kind));
      if (kind === 'turmeric' || kind === 'chilli') { const slack = mesh(shape('slack', () => bag(.56, .5, .15, 4, .75)), cloth('gunny')); slack.position.set(.4, 0, -.15); slack.rotation.y = .5; return group(pile, slack); }
      const [rows, w, d, h] = stacks[kind]; pile.position.set(0, 0, d * (kind === 'cement' ? 1 : .5) + .16); return group(mesh(shape(`burst-${kind}`, () => stack(rows, w, d, h, .25)), cloth(kind)), pile);
    },
    dispose() { for (const m of made.values()) { if (m instanceof THREE.MeshStandardMaterial) m.map?.dispose(); (m as { dispose(): void }).dispose(); } made.clear(); },
  };
}
export type LivePropModels = ReturnType<typeof createLivePropModels>;
/** The colour of what flies out. */
export const DUST: Partial<Record<LivePropKind, readonly [light: string, dark: string]>> = { extinguisher: ['#ffffff', '#cfd2d0'], flour: ['#fffaf0', '#cfc6b2'], cement: ['#c4c0b6', '#85817a'], turmeric: ['#ffc533', '#a8690c'], chilli: ['#cf4526', '#6d190b'], rice: ['#f2ecd9', '#c9bd99'] };
