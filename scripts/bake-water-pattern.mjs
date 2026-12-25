// Traces the light that small waves throw on a bed into src/game/water-pattern.bin (read by src/game/bed-light.ts): 32 pictures
// that loop in time and tile in space. Run it again only to change the waves: node scripts/bake-water-pattern.mjs
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const SIZE = 256, FRAMES = 32, TILE = 4.2, DEPTH = 1.1, RAYS = 6, STEP = 3, TAU = Math.PI * 2, N = SIZE, M = SIZE - 1;
let seed = 7; const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
// Whole numbers of waves across the tile and through the loop, so that it repeats in both.
const waves = Array.from({ length: 26 }, () => {
  const length = 2 + random() * 7, angle = random() * TAU, i = Math.round(Math.cos(angle) * length), j = Math.round(Math.sin(angle) * length), k = Math.hypot(i, j) || 1;
  return { i, j, k, turns: (random() < .5 ? -1 : 1) * Math.max(1, Math.round(Math.sqrt(k) * .9)), slope: .1 * (1 - .06 * k), phase: random() * TAU };
}).filter(w => w.i || w.j);
const sx = new Float32Array(N * N), sz = new Float32Array(N * N), light = new Float32Array(N * N), pattern = new Uint8Array(N * N * FRAMES);
const at = (a, x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  return (1 - v) * ((1 - u) * a[(j & M) * N + (i & M)] + u * a[(j & M) * N + (i + 1 & M)]) + v * ((1 - u) * a[(j + 1 & M) * N + (i & M)] + u * a[(j + 1 & M) * N + (i + 1 & M)]);
};
const bend = DEPTH * .25 / TILE * N; // Water turns a ray by about a quarter of the surface's slope.
for (let f = 0; f < FRAMES; f++) {
  sx.fill(0); sz.fill(0); light.fill(0);
  for (const w of waves) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = w.slope * Math.cos(TAU * ((w.i * x + w.j * y) / N + w.turns * f / FRAMES) + w.phase); sx[y * N + x] += c * w.i / w.k; sz[y * N + x] += c * w.j / w.k;
  }
  for (let y = 0; y < N * RAYS; y++) for (let x = 0; x < N * RAYS; x++) {
    const px = x / RAYS, py = y / RAYS, qx = px - at(sx, px, py) * bend, qy = py - at(sz, px, py) * bend, i = Math.floor(qx), j = Math.floor(qy), u = qx - i, v = qy - j;
    light[(j & M) * N + (i & M)] += (1 - u) * (1 - v); light[(j & M) * N + (i + 1 & M)] += u * (1 - v);
    light[(j + 1 & M) * N + (i & M)] += (1 - u) * v; light[(j + 1 & M) * N + (i + 1 & M)] += u * v;
  }
  // 51 is the light with no waves; 255 is five times it, which only the very middle of a line passes.
  for (let i = 0; i < N * N; i++) pattern[f * N * N + i] = Math.min(255, Math.round(light[i] / (RAYS * RAYS) * 51 / STEP) * STEP);
}
// Each texel as its difference from what its neighbours to the left and above suggest: small numbers, which pack well.
const packed = new Uint8Array(pattern.length);
for (let i = 0; i < packed.length; i++) {
  const x = i % N, y = i % (N * N) >= N, left = x ? pattern[i - 1] : 0, up = y ? pattern[i - N] : 0, both = x && y ? pattern[i - N - 1] : 0;
  packed[i] = (pattern[i] - left - up + both) / STEP;
}
const file = gzipSync(packed, { level: 9 });
writeFileSync(new URL('../src/game/water-pattern.bin', import.meta.url), file);
console.log(`${(file.length / 1024).toFixed(0)} KB, mean ${(pattern.reduce((sum, v) => sum + v, 0) / pattern.length).toFixed(2)}`);
