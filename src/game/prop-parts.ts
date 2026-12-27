/** Small pieces the street's props are modelled from: worn paint, lettering, turned shapes, and parts merged into one mesh. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const hash = (x: number, y: number) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
export const noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
export const fbm = (x: number, y: number, octaves = 4) => { let a = .5, t = 0; for (let i = 0; i < octaves; i++) { t += a * noise(x, y); x = x * 2.03 + 11; y = y * 2.03 + 7; a *= .5; } return t; };
export type Rgb = readonly [number, number, number];
export const hex = (h: string): Rgb => { const c = parseInt(h.slice(1), 16); return [c >> 16, c >> 8 & 255, c & 255]; };
export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
/** A painted picture: worn colour worked out small, then lettering drawn over it at full size. Plain colour where there is no canvas (tests, the simulation thread). */
export function painted(w: number, h: number, pixel: (u: number, v: number) => Rgb, draw?: Draw, detail = 4): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const small = document.createElement('canvas'), big = document.createElement('canvas'); small.width = w / detail; small.height = h / detail; big.width = w; big.height = h;
  const s = small.getContext('2d'), g = big.getContext('2d'); if (!s || !g) return null;
  const d = s.createImageData(small.width, small.height);
  for (let y = 0; y < small.height; y++) for (let x = 0; x < small.width; x++) d.data.set([...pixel((x + .5) / small.width, 1 - (y + .5) / small.height), 255], (y * small.width + x) * 4);
  s.putImageData(d, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, w, h); draw?.(g, w, h);
  const t = new THREE.CanvasTexture(big); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
export const letters = (list: [text: string, x: number, y: number, size: number, colour: string][], alpha = 1): Draw => (g, w, h) => { g.save(); g.globalAlpha = alpha; g.textAlign = 'center'; for (const [t, x, y, size, colour] of list) { g.fillStyle = colour; g.font = `bold ${size}px "PingFang SC","Microsoft YaHei",Arial`; g.fillText(t, x * w, y * h); } g.restore(); };
export const material = (o: THREE.MeshStandardMaterialParameters, map: THREE.Texture | null = null, fallback = '#888888') => new THREE.MeshStandardMaterial({ ...o, ...(map ? { map } : { color: fallback }) });

export type Profile = readonly (readonly [number, number])[];
export function lathe(profile: Profile, segments = 28) {
  const g = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(p[0], p[1])), segments), y = g.attributes.position, uv = g.attributes.uv, ys = profile.map(p => p[1]), low = Math.min(...ys), high = Math.max(...ys);
  for (let i = 0; i < y.count; i++) uv.setY(i, (y.getY(i) - low) / (high - low || 1)); return g;
}
/** A plain part in one colour, ready to be merged with others that share the vertex-coloured material. */
export function part(g: THREE.BufferGeometry, colour: string, place?: (m: THREE.Object3D) => void) {
  if (place) { const o = new THREE.Object3D(); place(o); o.updateMatrix(); g.applyMatrix4(o.matrix); }
  const c = new THREE.Color(colour), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
export function join(parts: THREE.BufferGeometry[]) { const plain = parts.map(p => p.index ? p.toNonIndexed() : p), g = mergeGeometries(plain)!; new Set([...parts, ...plain]).forEach(p => p.dispose()); return g; }
export const pipe = (points: readonly [number, number, number][], radius: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 14, radius, 6);
