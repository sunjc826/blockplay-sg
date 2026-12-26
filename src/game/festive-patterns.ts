import * as THREE from 'three';

/**
 * Printed patterns for weapon skins and vehicle wraps, where a palette alone gives digital camouflage. Each is one square
 * that repeats without a seam. They are looks only: nothing here, or in the items that use them, touches a stat.
 */
export type FestivePattern = 'knit' | 'candy' | 'wrap' | 'lights' | 'sleigh' | 'packet' | 'mandarin' | 'tart' | 'cracker' | 'ketupat' | 'songket' | 'lapis' | 'pelita';
/** Metres one repeat covers on a weapon, and the finish it has. A vehicle's repeat is `VEHICLE_PATTERN_SCALE` times as large. */
export const FESTIVE_PATTERNS: Readonly<Record<FestivePattern, { tile: number; roughness: number; metalness: number }>> = {
  knit: { tile: .13, roughness: .96, metalness: 0 }, candy: { tile: .09, roughness: .3, metalness: 0 }, wrap: { tile: .16, roughness: .34, metalness: .1 },
  lights: { tile: .15, roughness: .55, metalness: .1 }, sleigh: { tile: .16, roughness: .4, metalness: .15 },
  packet: { tile: .15, roughness: .42, metalness: .18 }, mandarin: { tile: .13, roughness: .5, metalness: 0 }, tart: { tile: .12, roughness: .7, metalness: 0 }, cracker: { tile: .11, roughness: .6, metalness: .05 },
  ketupat: { tile: .1, roughness: .62, metalness: 0 }, songket: { tile: .15, roughness: .46, metalness: .22 }, lapis: { tile: .1, roughness: .3, metalness: 0 }, pelita: { tile: .16, roughness: .55, metalness: .08 },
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
  packet(ctx, colors) {
    ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, SIZE, SIZE);
    // A window lattice, faint, then coins and plum blossom printed in gold: nothing that reads backwards on the gun's other side.
    ctx.strokeStyle = colors[2]; ctx.lineWidth = 3; const cell = SIZE / 8;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { ctx.strokeRect(x * cell, y * cell, cell, cell); if ((x + y) % 2) ctx.strokeRect((x + .28) * cell, (y + .28) * cell, cell * .44, cell * .44); }
    const coin = (x: number, y: number, r: number) => wrapped(ctx, x, y, () => {
      ctx.fillStyle = colors[0]; ctx.beginPath(); ctx.arc(0, 0, r * 1.14, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = colors[1]; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = colors[0]; ctx.lineWidth = r * .07; ctx.beginPath(); ctx.arc(0, 0, r * .84, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = colors[0]; ctx.fillRect(-r * .25, -r * .25, r * .5, r * .5);
      for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * Math.PI / 2); ctx.fillRect(-r * .05, -r * .7, r * .1, r * .28); ctx.fillRect(-r * .17, -r * .6, r * .34, r * .07); ctx.restore(); }
    });
    const plum = (x: number, y: number, r: number) => wrapped(ctx, x, y, () => { ctx.fillStyle = colors[0]; ctx.beginPath(); ctx.arc(0, 0, r * 1.12, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = colors[1]; for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4; ctx.beginPath(); ctx.arc(Math.sin(a) * r * .56, -Math.cos(a) * r * .56, r * .37, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = colors[0]; ctx.beginPath(); ctx.arc(0, 0, r * .17, 0, Math.PI * 2); ctx.fill(); });
    coin(128, 128, 92); coin(384, 384, 92); plum(384, 120, 70); plum(128, 392, 70); plum(256, 256, 36); plum(0, 0, 36); plum(256, 0, 26); plum(0, 256, 26);
  },
  mandarin(ctx, colors) {
    ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, SIZE, SIZE);
    const leaf = (x: number, y: number, turn: number, long: number, color: string) => wrapped(ctx, x, y, () => { ctx.rotate(turn); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-long, 0); ctx.quadraticCurveTo(0, -long * .62, long, 0); ctx.quadraticCurveTo(0, long * .62, -long, 0); ctx.fill(); ctx.strokeStyle = colors[0]; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-long * .9, 0); ctx.lineTo(long * .8, 0); ctx.stroke(); });
    for (const [x, y, a, l, k] of [[250, 60, .5, 62, 1], [20, 230, -.8, 66, 0], [270, 262, 1.2, 60, 1], [480, 270, .2, 64, 0], [250, 470, -.4, 66, 0], [30, 480, .9, 58, 1], [385, 20, -.9, 50, 1], [130, 262, -.2, 52, 0], [500, 90, 1.4, 54, 1]] as const) leaf(x, y, a, l, k ? colors[2] : colors[3]);
    for (const [x, y, r] of [[118, 120, 88], [380, 146, 82], [150, 382, 80], [398, 396, 90]] as const) wrapped(ctx, x, y, () => {
      const g = ctx.createRadialGradient(-r * .3, -r * .35, r * .08, 0, 0, r); g.addColorStop(0, '#ffc766'); g.addColorStop(.35, colors[1]); g.addColorStop(1, '#c9560a'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(160,66,4,.35)'; for (let i = 0; i < 46; i++) { const q = r * .9 * Math.sqrt((i + .5) / 46), a = i * 2.399963; ctx.beginPath(); ctx.arc(Math.cos(a) * q, Math.sin(a) * q, 2.2, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = colors[3]; star(ctx, 5, r * .17, r * .07);
    });
  },
  tart(ctx, colors, rng) {
    // Jam in the gaps, and strips of pastry woven over it on the slant.
    ctx.fillStyle = colors[1]; ctx.fillRect(0, 0, SIZE, SIZE); for (let i = 0; i < 160; i++) { ctx.fillStyle = i % 2 ? 'rgba(255,190,70,.3)' : 'rgba(110,44,4,.25)'; const x = rng() * SIZE, y = rng() * SIZE, r = 4 + rng() * 9; wrapped(ctx, x, y, () => { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); }); }
    // On a grid turned forty-five degrees whose step is a whole share of the square, so that it meets at the edges.
    const step = SIZE / 2, unit = step * Math.SQRT1_2, wide = unit * .46;
    const strip = (u: number, v: number, way: number) => { const x = (u - v) * step / 2, y = (u + v) * step / 2; wrapped(ctx, x, y, () => {
      ctx.rotate(Math.PI / 4 + way * Math.PI / 2); const long = unit * 1.02; ctx.fillStyle = 'rgba(96,42,6,.45)'; ctx.fillRect(-long, -wide / 2 + 9, long * 2, wide); const g = ctx.createLinearGradient(0, -wide / 2, 0, wide / 2); g.addColorStop(0, '#b9782c'); g.addColorStop(.22, colors[0]); g.addColorStop(.5, colors[2]); g.addColorStop(.8, colors[0]); g.addColorStop(1, '#a9661f'); ctx.fillStyle = g; ctx.fillRect(-long, -wide / 2, long * 2, wide); }); };
    // Each strip passes over one and under the next: all the unders are laid first.
    for (const over of [0, 1]) for (let u = 0; u < 4; u++) for (let v = 0; v < 4; v++) { const way = (u + v) % 2; if (over) strip(u, v, way); else strip(u, v, 1 - way); }
    ctx.fillStyle = 'rgba(120,64,16,.4)'; for (let i = 0; i < 260; i++) ctx.fillRect(rng() * SIZE, rng() * SIZE, 2, 2);
  },
  cracker(ctx, colors) {
    ctx.fillStyle = colors[3]; ctx.fillRect(0, 0, SIZE, SIZE);
    const wide = SIZE / 8, tall = SIZE / 2;
    for (let row = 0; row < 2; row++) for (let col = 0; col < 8; col++) wrapped(ctx, (col + .5 + row * .5) * wide, (row + .5) * tall, () => {
      const w = wide * .9, h = tall * .8, g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0); g.addColorStop(0, '#6d090d'); g.addColorStop(.3, colors[0]); g.addColorStop(.42, '#ff5648'); g.addColorStop(.6, colors[0]); g.addColorStop(1, '#6d090d'); ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
      const gold = ctx.createLinearGradient(-w / 2, 0, w / 2, 0); gold.addColorStop(0, '#7a4d0c'); gold.addColorStop(.35, colors[2]); gold.addColorStop(.5, colors[1]); gold.addColorStop(1, '#7a4d0c'); ctx.fillStyle = gold; for (const y of [-h / 2, h / 2 - h * .14]) ctx.fillRect(-w / 2, y, w, h * .14); ctx.fillRect(-w / 2, -h * .045, w, h * .09);
    });
    // The cord they are plaited on.
    for (let row = 0; row < 2; row++) { const y = row * tall; ctx.lineWidth = 9; for (const [phase, color] of [[0, colors[2]], [Math.PI, colors[1]]] as const) for (const at of [y, y + SIZE]) { ctx.strokeStyle = color; ctx.beginPath(); for (let x = 0; x <= SIZE; x += 8) { const v = at + Math.sin(x / SIZE * Math.PI * 16 + phase) * 9; if (x) ctx.lineTo(x, v); else ctx.moveTo(x, v); } ctx.stroke(); } }
  },
  ketupat(ctx, colors) {
    // Young palm leaf plaited on the slant, each strip over one and under the next, ribbed along its length.
    ctx.fillStyle = colors[3]; ctx.fillRect(0, 0, SIZE, SIZE); const step = SIZE / 3, unit = step * Math.SQRT1_2, wide = unit * .96;
    const strip = (u: number, v: number, way: number) => wrapped(ctx, (u - v) * step / 2, (u + v) * step / 2, () => {
      ctx.rotate(Math.PI / 4 + way * Math.PI / 2); const long = unit * .5, g = ctx.createLinearGradient(-long, 0, long, 0), tone = way ? colors[0] : colors[1];
      ctx.fillStyle = tone; ctx.fillRect(-long, -wide / 2, long * 2, wide); ctx.fillStyle = colors[2]; ctx.globalAlpha = .5; ctx.fillRect(-long, -wide * .06, long * 2, wide * .12); ctx.globalAlpha = .22; for (const y of [-.36, -.24, .2, .32]) ctx.fillRect(-long, wide * y, long * 2, 3); ctx.globalAlpha = 1;
      g.addColorStop(0, 'rgba(20,46,8,.5)'); g.addColorStop(.2, 'rgba(20,46,8,0)'); g.addColorStop(.8, 'rgba(20,46,8,0)'); g.addColorStop(1, 'rgba(20,46,8,.5)'); ctx.fillStyle = g; ctx.fillRect(-long, -wide / 2, long * 2, wide);
      ctx.fillStyle = colors[3]; ctx.fillRect(-long, -wide / 2, long * 2, 3); ctx.fillRect(-long, wide / 2 - 3, long * 2, 3);
    });
    for (let u = 0; u < 6; u++) for (let v = 0; v < 6; v++) strip(u, v, (u + v) % 2);
  },
  songket(ctx, colors) {
    // Gold thread woven into silk: everything is built of small stitches, so the edges step as the cloth's do.
    ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, SIZE, SIZE); const n = 64, cell = SIZE / n;
    const gold = (x: number, y: number, tone: number) => { ctx.fillStyle = tone ? colors[1] : colors[2]; ctx.fillRect(((x % n + n) % n) * cell + .8, ((y % n + n) % n) * cell + 1.6, cell - 1.6, cell - 3.2); };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (y >= 50) { // The border: two gold lines, and a row of pointed shoots between them.
        const v = y - 50, u = Math.abs(x % 8 - 3.5); if (v === 0 || v === 1 || v === 12 || v === 13) gold(x, y, 1); else if (v > 2 && v < 11 && u < (v - 2) * .5 && !(u < 1 && v > 7)) gold(x, y, v % 2); continue;
      }
      // The field: a lattice of diamonds with an eight-petalled flower in each.
      const px = x % 16 - 7.5, py = (y + 7) % 25 - 12, a = Math.abs(px), b = Math.abs(py), edge = a / 8 + b / 12.5, r = Math.hypot(px, py), t = Math.atan2(py, px);
      if (Math.abs(edge - .97) < .06) gold(x, y, 0); else if (r < 1.2) gold(x, y, 0); else if (r > 1.6 && r < 3.4 + 1.9 * Math.cos(t * 4) && edge < .85) gold(x, y, 1);
    }
    ctx.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < SIZE; y += 4) ctx.fillRect(0, y, SIZE, 1);
  },
  lapis(ctx, colors, rng) {
    // Steamed layer cake: soft bands of colour with a wet shine at each join.
    const count = 8, tall = SIZE / count; for (let i = 0; i < count; i++) {
      const g = ctx.createLinearGradient(0, i * tall, 0, (i + 1) * tall); g.addColorStop(0, '#ffffff'); g.addColorStop(.1, colors[i % colors.length]); g.addColorStop(.86, colors[i % colors.length]); g.addColorStop(1, 'rgba(70,20,40,1)'); ctx.fillStyle = colors[i % colors.length]; ctx.fillRect(0, i * tall, SIZE, tall); ctx.globalAlpha = .2; ctx.fillStyle = g; ctx.fillRect(0, i * tall, SIZE, tall); ctx.globalAlpha = 1;
    }
    for (let i = 0; i < 120; i++) { ctx.fillStyle = `rgba(255,255,255,${.05 + rng() * .12})`; const x = rng() * SIZE, y = rng() * SIZE, r = 1 + rng() * 3.5; wrapped(ctx, x, y, () => { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); }); }
  },
  pelita(ctx, colors, rng) {
    ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, SIZE, SIZE); for (let i = 0; i < 70; i++) { ctx.fillStyle = `rgba(190,220,255,${.12 + rng() * .3})`; ctx.fillRect(rng() * SIZE, rng() * SIZE, 2, 2); }
    // Rows of oil lamps on bamboo, and crescents of light between.
    for (const [row, y] of [[0, 190], [1, 446]] as const) {
      ctx.fillStyle = colors[3]; ctx.fillRect(0, y + 22, SIZE, 9); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(0, y + 28, SIZE, 3); for (let k = 0; k < 4; k++) { ctx.fillStyle = 'rgba(50,30,8,.7)'; ctx.fillRect(k * 128 + row * 64 + 60, y + 22, 3, 9); }
      for (let k = 0; k < 4; k++) wrapped(ctx, k * 128 + 32 + row * 64, y, () => {
        const g = ctx.createRadialGradient(0, -44, 2, 0, -40, 96); g.addColorStop(0, 'rgba(255,190,90,.85)'); g.addColorStop(.35, 'rgba(255,140,40,.3)'); g.addColorStop(1, 'rgba(255,120,30,0)'); ctx.fillStyle = g; ctx.fillRect(-100, -140, 200, 200);
        ctx.fillStyle = colors[2]; ctx.beginPath(); ctx.moveTo(-17, 22); ctx.lineTo(-20, -4); ctx.quadraticCurveTo(0, -16, 20, -4); ctx.lineTo(17, 22); ctx.fill(); ctx.fillStyle = 'rgba(255,240,190,.4)'; ctx.fillRect(-12, -2, 5, 22); ctx.fillStyle = '#4a3218'; ctx.fillRect(-4, -20, 8, 12);
        for (const [w, h, c] of [[13, 50, '#ff8a24'], [9, 38, colors[1]], [5, 22, '#fff6d8']] as const) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, -20); ctx.bezierCurveTo(-w * 1.5, -20 - h * .3, -w * .4, -20 - h * .62, 0, -20 - h); ctx.bezierCurveTo(w * .4, -20 - h * .62, w * 1.5, -20 - h * .3, 0, -20); ctx.fill(); }
      });
    }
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
