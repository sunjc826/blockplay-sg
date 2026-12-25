import * as THREE from 'three';

/**
 * Printed patterns for weapon skins and vehicle wraps, where a palette alone gives digital camouflage. Each is one square
 * that repeats without a seam. They are looks only: nothing here, or in the items that use them, touches a stat.
 */
export type FestivePattern = 'knit' | 'candy' | 'wrap' | 'lights' | 'sleigh';
/** Metres one repeat covers on a weapon, and the finish it has. A vehicle's repeat is `VEHICLE_PATTERN_SCALE` times as large. */
export const FESTIVE_PATTERNS: Readonly<Record<FestivePattern, { tile: number; roughness: number; metalness: number }>> = {
  knit: { tile: .13, roughness: .96, metalness: 0 }, candy: { tile: .09, roughness: .3, metalness: 0 }, wrap: { tile: .16, roughness: .34, metalness: .1 },
  lights: { tile: .15, roughness: .55, metalness: .1 }, sleigh: { tile: .16, roughness: .4, metalness: .15 },
};
export const VEHICLE_PATTERN_SCALE = 9;
const SIZE = 512;

// One stitch a letter: `.` the ground, then the palette's other colours. Trees, a zigzag, snowflakes and a row of dots.
const CHART = [
  '................', '1.1.1.1.1.1.1.1.', '................', '.......2........', '......222......1', '.....22222....1.', '......222....1.1', '....2222222...1.',
  '.....22222.....1', '...222222222....', '.......1........', '.......1........', '................', '3333333333333333', '1.3.1.3.1.3.1.3.', '3333333333333333',
  '................', '...1...1...1....', '....1..1..1.....', '..1..1.1.1..1...', '...1..111..1....', '.1111111111111..', '...1..111..1....', '..1..1.1.1..1...',
  '....1..1..1.....', '...1...1...1....', '................', '1...1...1...1...', '.1.1.1.1.1.1.1.1', '..1...1...1...1.', '................', '2.2.2.2.2.2.2.2.',
];
type Draw = (ctx: CanvasRenderingContext2D, colors: readonly string[], rng: () => number) => void;
/** Runs a drawing at every wrapped place it could show, so what leaves one edge comes in at the other. */
const wrapped = (ctx: CanvasRenderingContext2D, x: number, y: number, draw: () => void) => {
  for (const dx of [-SIZE, 0, SIZE]) for (const dy of [-SIZE, 0, SIZE]) { ctx.save(); ctx.translate(x + dx, y + dy); draw(); ctx.restore(); }
};
function star(ctx: CanvasRenderingContext2D, points: number, outer: number, inner: number) {
  ctx.beginPath(); for (let i = 0; i < points * 2; i++) { const a = i * Math.PI / points, r = i % 2 ? inner : outer; ctx.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } ctx.closePath(); ctx.fill();
}
function flake(ctx: CanvasRenderingContext2D, r: number, width: number) {
  ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a); ctx.moveTo(0, 0); ctx.lineTo(c * r, s * r);
    for (const t of [-.6, .6]) { ctx.moveTo(c * r * .58, s * r * .58); ctx.lineTo(c * r * .58 + Math.cos(a + t) * r * .34, s * r * .58 + Math.sin(a + t) * r * .34); }
  }
  ctx.stroke();
}
const PATTERNS: Record<FestivePattern, Draw> = {
  knit(ctx, colors) {
    const cell = SIZE / 32;
    ctx.fillStyle = '#4a1016'; ctx.fillRect(0, 0, SIZE, SIZE);
    for (let row = 0; row < 32; row++) for (let col = 0; col < 32; col++) {
      const mark = CHART[row][col % 16]; ctx.fillStyle = colors[mark === '.' ? 0 : Number(mark)];
      // A stitch is a V: two leaning loops of yarn.
      for (const side of [-1, 1]) { ctx.save(); ctx.translate((col + .5) * cell + side * cell * .24, (row + .5) * cell); ctx.rotate(side * -.42); ctx.beginPath(); ctx.ellipse(0, 0, cell * .235, cell * .56, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    }
  },
  candy(ctx, colors) {
    ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, SIZE, SIZE);
    // Forty-five degrees and a whole number of stripes to the square, so they meet at its edges.
    const stripe = (from: number, width: number, color: string) => { ctx.fillStyle = color; for (let k = -2; k <= 2; k++) { const x = (from + k) * SIZE; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + width * SIZE, 0); ctx.lineTo(x + width * SIZE + SIZE, SIZE); ctx.lineTo(x + SIZE, SIZE); ctx.closePath(); ctx.fill(); } };
    stripe(0, .42, colors[1]); stripe(.54, .07, colors[1]); stripe(.68, .07, colors[2]); stripe(.82, .07, colors[1]);
  },
  wrap(ctx, colors) {
    ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = colors[1];
    for (const [x, y, r] of [[70, 70, 26], [250, 150, 20], [90, 300, 20], [240, 390, 26], [150, 200, 9], [30, 190, 9], [180, 40, 9], [150, 440, 9], [290, 270, 9], [40, 420, 9]] as const) wrapped(ctx, x, y, () => star(ctx, 5, r, r * .42));
    ctx.fillStyle = colors[2];
    for (const [x, y] of [[165, 110], [170, 320], [60, 480]] as const) wrapped(ctx, x, y, () => { for (const [w, top] of [[13, -30], [19, -18], [25, -4]]) { ctx.beginPath(); ctx.moveTo(0, top); ctx.lineTo(w, top + 22); ctx.lineTo(-w, top + 22); ctx.fill(); } ctx.fillRect(-4, 18, 8, 9); });
    // The ribbon goes round the parcel once a repeat.
    ctx.fillStyle = colors[1]; ctx.fillRect(338, 0, 108, SIZE); ctx.fillStyle = colors[2]; ctx.fillRect(348, 0, 88, SIZE); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fillRect(366, 0, 16, SIZE); ctx.fillRect(404, 0, 8, SIZE);
  },
  lights(ctx, colors, rng) {
    ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < 90; i++) { ctx.fillStyle = `rgba(190,205,255,${.1 + rng() * .25})`; ctx.fillRect(rng() * SIZE, rng() * SIZE, 2, 2); }
    const glow = (x: number, y: number, r: number, color: string) => wrapped(ctx, x, y, () => { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 3.4); g.addColorStop(0, color); g.addColorStop(.3, color + '66'); g.addColorStop(1, color + '00'); ctx.fillStyle = g; ctx.fillRect(-r * 4, -r * 4, r * 8, r * 8); ctx.fillStyle = colors[2]; ctx.beginPath(); ctx.arc(0, 0, r * .62, 0, Math.PI * 2); ctx.fill(); });
    for (const [base, sag, count, from] of [[70, 58, 13, 0], [240, 46, 11, 256], [400, 62, 13, 120]] as const) {
      const at = (t: number) => [from + t * SIZE, base + sag * 4 * t * (1 - t)] as const;
      ctx.strokeStyle = '#6d5a34'; ctx.lineWidth = 3; for (const shift of [-SIZE, 0]) { ctx.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = at(i / 40); ctx.lineTo(x + shift, y); } ctx.stroke(); }
      for (let i = 0; i < count; i++) { const [x, y] = at((i + .5) / count); glow(x, y + 7, 6, colors[1]); }
    }
    for (const [x, y, r] of [[256, 40, 40], [20, 190, 32], [380, 330, 44], [150, 350, 24], [450, 110, 22]] as const) { glow(x, y, r * .3, colors[1]); ctx.fillStyle = colors[2]; wrapped(ctx, x, y, () => star(ctx, 4, r, r * .2)); }
  },
  sleigh(ctx, colors, rng) {
    ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.strokeStyle = colors[1]; for (const [x, y, r] of [[90, 90, 52], [330, 60, 34], [230, 220, 44], [440, 210, 52], [70, 300, 36]] as const) wrapped(ctx, x, y, () => flake(ctx, r, r * .13));
    ctx.fillStyle = colors[1]; for (let i = 0; i < 34; i++) { const x = rng() * SIZE, y = rng() * 370, r = 2 + rng() * 4; wrapped(ctx, x, y, () => { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); }); }
    ctx.fillStyle = colors[2]; ctx.fillRect(0, 404, SIZE, 14); ctx.fillRect(0, 482, SIZE, 14);
    ctx.fillStyle = colors[3]; ctx.fillRect(0, 418, SIZE, 64); ctx.fillStyle = colors[2]; for (let i = 0; i < 8; i++) { ctx.save(); ctx.translate(32 + i * 64, 450); star(ctx, 4, 22, 7); ctx.restore(); }
  },
};
export function festiveTexture(pattern: FestivePattern, colors: readonly string[]) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = SIZE;
  let seed = 1225; PATTERNS[pattern](canvas.getContext('2d')!, colors, () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = 4;
  return texture;
}

/**
 * A copy of a part with the pattern laid on it at its true size, from whichever side each face is turned to. The models'
 * own mapping stretches one square over every face, which digital camouflage gets away with and stripes do not.
 */
export function printedGeometry(geometry: THREE.BufferGeometry, toModel: THREE.Matrix4, tile: number) {
  const out = geometry.index ? geometry.toNonIndexed() : geometry.clone(), at = out.getAttribute('position'), uv = new Float32Array(at.count * 2);
  const p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], u = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i + 2 < at.count; i += 3) {
    p.forEach((q, k) => q.fromBufferAttribute(at, i + k).applyMatrix4(toModel)); u.subVectors(p[1], p[0]).cross(v.subVectors(p[2], p[0]));
    const x = Math.abs(u.x), y = Math.abs(u.y), z = Math.abs(u.z);
    p.forEach((q, k) => { const [a, b] = x >= y && x >= z ? [q.z, q.y] : y >= z ? [q.z, q.x] : [q.x, q.y]; uv[(i + k) * 2] = a / tile; uv[(i + k) * 2 + 1] = b / tile; });
  }
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return out;
}
