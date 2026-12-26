import * as THREE from 'three';

/**
 * Printed patterns for weapon skins and vehicle wraps, where a palette alone gives digital camouflage. Each is one square
 * that repeats without a seam. They are looks only: nothing here, or in the items that use them, touches a stat.
 */
export type FestivePattern = 'knit' | 'candy' | 'wrap' | 'lights' | 'sleigh' | 'packet' | 'mandarin' | 'tart' | 'cracker' | 'ketupat' | 'songket' | 'lapis' | 'pelita' | 'fireworks' | 'playground' | 'vanda' | 'flats' | 'murukku' | 'marigold' | 'saree' | 'peacock' | 'lantern' | 'bones' | 'widow' | 'pontianak';
/** Metres one repeat covers on a weapon, and the finish it has. A vehicle's repeat is `VEHICLE_PATTERN_SCALE` times as large. */
export const FESTIVE_PATTERNS: Readonly<Record<FestivePattern, { tile: number; roughness: number; metalness: number }>> = {
  knit: { tile: .13, roughness: .96, metalness: 0 }, candy: { tile: .09, roughness: .3, metalness: 0 }, wrap: { tile: .16, roughness: .34, metalness: .1 },
  lights: { tile: .15, roughness: .55, metalness: .1 }, sleigh: { tile: .16, roughness: .4, metalness: .15 },
  packet: { tile: .15, roughness: .42, metalness: .18 }, mandarin: { tile: .13, roughness: .5, metalness: 0 }, tart: { tile: .12, roughness: .7, metalness: 0 }, cracker: { tile: .11, roughness: .6, metalness: .05 },
  ketupat: { tile: .1, roughness: .62, metalness: 0 }, songket: { tile: .15, roughness: .46, metalness: .22 }, lapis: { tile: .1, roughness: .3, metalness: 0 }, pelita: { tile: .16, roughness: .55, metalness: .08 },
  fireworks: { tile: .17, roughness: .42, metalness: .12 }, playground: { tile: .16, roughness: .34, metalness: 0 }, vanda: { tile: .13, roughness: .5, metalness: 0 }, flats: { tile: .15, roughness: .7, metalness: 0 },
  lantern: { tile: .16, roughness: .5, metalness: 0 }, bones: { tile: .16, roughness: .62, metalness: 0 }, widow: { tile: .17, roughness: .34, metalness: .14 }, pontianak: { tile: .18, roughness: .7, metalness: 0 },
  murukku: { tile: .13, roughness: .66, metalness: 0 }, marigold: { tile: .15, roughness: .8, metalness: 0 }, saree: { tile: .15, roughness: .4, metalness: .2 }, peacock: { tile: .15, roughness: .36, metalness: .16 },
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
  fireworks(ctx, colors, rng) {
    // Shells opening over the bay: streaks from a bright heart, each ending in a spark.
    const g = ctx.createLinearGradient(0, 0, 0, SIZE); g.addColorStop(0, colors[0]); g.addColorStop(.5, '#16224a'); g.addColorStop(1, colors[0]); ctx.fillStyle = g; ctx.fillRect(0, 0, SIZE, SIZE);
    for (let i = 0; i < 90; i++) { ctx.fillStyle = `rgba(210,225,255,${.15 + rng() * .4})`; ctx.fillRect(rng() * SIZE, rng() * SIZE, 2, 2); }
    for (const [x, y, r, c] of [[130, 140, 128, 1], [392, 104, 96, 2], [330, 356, 138, 3], [80, 402, 92, 2], [486, 268, 60, 1], [216, 268, 54, 3]] as const) wrapped(ctx, x, y, () => {
      const h = ctx.createRadialGradient(0, 0, 0, 0, 0, r); h.addColorStop(0, 'rgba(255,240,210,.55)'); h.addColorStop(.3, 'rgba(255,120,80,.16)'); h.addColorStop(1, 'rgba(255,80,60,0)'); ctx.fillStyle = h; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.lineCap = 'round';
      for (const [ring, n] of [[1, 30], [.62, 20], [.32, 12]] as const) for (let k = 0; k < n; k++) { const a = (k + ring) / n * Math.PI * 2, q = r * ring * (.88 + .12 * Math.sin(k * 5.3)), cx = Math.cos(a), cy = Math.sin(a); ctx.strokeStyle = colors[c]; ctx.globalAlpha = .75; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(cx * q * .5, cy * q * .5); ctx.quadraticCurveTo(cx * q * .8, cy * q * .8, cx * q, cy * q + r * .05); ctx.stroke(); ctx.globalAlpha = 1; ctx.fillStyle = '#fff6e2'; ctx.beginPath(); ctx.arc(cx * q, cy * q + r * .05, 3.4, 0, Math.PI * 2); ctx.fill(); }
    });
  },
  playground(ctx, colors, rng) {
    // The broken tiles of an old playground: small glazed squares set by hand, laid in overlapping scales.
    const n = 32, cell = SIZE / n; ctx.fillStyle = '#5b4638'; ctx.fillRect(0, 0, SIZE, SIZE);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      // A scale hangs over the row below it, so the first round to cover a tile has it.
      let tone = 0; for (let row = -2; row < 10; row++) { const d = Math.hypot(((x + .5 + (row & 1) * 4) % 8 + 8) % 8 - 4, y + .5 - row * 4); if (d < 5.3) { tone = d > 4.2 ? 1 : d > 2.9 ? 0 : d > 1.7 ? 2 : 3; break; } }
      const c = new THREE.Color(colors[tone]), light = .72 + rng() * .3; c.multiplyScalar(light); ctx.fillStyle = `#${c.getHexString()}`; ctx.save(); ctx.translate((x + .5) * cell, (y + .5) * cell); ctx.rotate((rng() - .5) * .14); const w = cell * .86; ctx.fillRect(-w / 2, -w / 2, w, w); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(-w / 2, -w / 2, w, w * .2); ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(-w / 2, w * .32, w, w * .18); ctx.restore();
    }
  },
  vanda(ctx, colors) {
    ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, SIZE, SIZE);
    const petal = (a: number, long: number, wide: number, fill: string, edge: string) => { ctx.save(); ctx.rotate(a); const g = ctx.createLinearGradient(0, 0, 0, -long); g.addColorStop(0, edge); g.addColorStop(.45, fill); g.addColorStop(1, '#f3cdee'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(-wide * 1.3, -long * .35, -wide, -long * .95, 0, -long); ctx.bezierCurveTo(wide, -long * .95, wide * 1.3, -long * .35, 0, 0); ctx.fill(); ctx.strokeStyle = 'rgba(150,40,140,.35)'; ctx.lineWidth = 1.6; ctx.stroke(); for (const k of [-.4, 0, .4]) { ctx.beginPath(); ctx.moveTo(0, -long * .15); ctx.quadraticCurveTo(k * wide, -long * .5, k * wide * .7, -long * .85); ctx.stroke(); } ctx.restore(); };
    const stem = (x: number, y: number, a: number, l: number) => wrapped(ctx, x, y, () => { ctx.rotate(a); ctx.fillStyle = colors[3]; ctx.beginPath(); ctx.ellipse(0, 0, 9, l, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(-2, -l * .8, 3, l * 1.6); });
    for (const [x, y, a, l] of [[256, 120, .6, 74], [30, 256, -.5, 80], [270, 380, -.8, 70], [440, 262, .9, 72], [150, 250, 1.3, 62], [500, 480, .3, 66]] as const) stem(x, y, a, l);
    for (const [x, y, r, t] of [[118, 112, 104, .15], [384, 150, 92, -.4], [246, 330, 100, .5], [474, 398, 88, -.1], [44, 398, 84, -.6]] as const) wrapped(ctx, x, y, () => {
      ctx.rotate(t); for (const a of [0, 2.2, -2.2]) petal(a, r, r * .3, '#d78fd2', colors[1]); for (const a of [1.05, -1.05]) petal(a, r * .98, r * .5, '#c76ac4', colors[1]);
      petal(Math.PI, r * .8, r * .5, colors[2], '#6d1468'); ctx.fillStyle = '#ffa52e'; ctx.beginPath(); ctx.ellipse(0, r * .2, r * .12, r * .2, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#8d1b2a'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc((i - 2) * r * .045, r * (.12 + i % 2 * .12), r * .018, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#fff6fb'; ctx.beginPath(); ctx.arc(0, 0, r * .085, 0, Math.PI * 2); ctx.fill();
    });
  },
  flats(ctx, colors, rng) {
    // A block at dusk: corridors one over another, doors and louvred windows, some lit, and washing out on its poles.
    const floors = 4, tall = SIZE / floors, bays = 4, wide = SIZE / bays; for (let f = 0; f < floors; f++) {
      const y = f * tall; ctx.fillStyle = '#2b323b'; ctx.fillRect(0, y, SIZE, tall); ctx.fillStyle = colors[f % 2 ? 1 : 0]; ctx.fillRect(0, y + tall * .62, SIZE, tall * .38); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(0, y + tall * .62, SIZE, 4); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(0, y, SIZE, 9); ctx.fillRect(0, y + tall - 4, SIZE, 4);
      for (let b = 0; b < bays; b++) {
        const x = b * wide, on = rng() < .6; ctx.fillStyle = '#8f8878'; ctx.fillRect(x, y + 9, 8, tall * .62 - 9); ctx.fillStyle = b % 2 ? '#7b4a2e' : '#3d5a58'; ctx.fillRect(x + 18, y + 16, 26, tall * .62 - 16); ctx.fillStyle = on ? '#e8a23c' : '#141c26'; ctx.fillRect(x + 56, y + 18, 58, 42); ctx.fillStyle = 'rgba(30,30,40,.5)'; for (let k = 1; k < 5; k++) ctx.fillRect(x + 56, y + 18 + k * 8.4, 58, 2); ctx.fillRect(x + 84, y + 18, 3, 42);
        if ((b + f) % 2) { ctx.fillStyle = '#d9c9a0'; ctx.fillRect(x + 10, y + tall * .66, 108, 4); for (let k = 0; k < 4; k++) { ctx.fillStyle = [colors[2], '#ffffff', colors[3], '#f3c13a'][(k + b + f) % 4]; const w = 17 + rng() * 5, h = 22 + rng() * 14; ctx.fillRect(x + 15 + k * 26, y + tall * .66 + 3, w, h); ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(x + 15 + k * 26 + w * .7, y + tall * .66 + 3, w * .3, h); } }
      }
    }
  },
  lantern(ctx, colors, rng) {
    // Carved pumpkins crowded together in the dark, every one lit and every face its own.
    ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, SIZE, SIZE);
    const spots = [[92, 96, 88, 0], [286, 78, 76, 1], [436, 170, 84, 2], [180, 268, 84, 3], [340, 318, 80, 0], [70, 408, 80, 1], [232, 452, 74, 2], [452, 428, 82, 3]] as const;
    for (const [x, y, r, kind] of spots) { const tip = (rng() - .5) * .5; wrapped(ctx, x, y, () => {
      ctx.rotate(tip); ctx.fillStyle = colors[3]; ctx.beginPath(); ctx.moveTo(-r * .1, -r * .7); ctx.quadraticCurveTo(-r * .02, -r, r * .16, -r * 1.08); ctx.lineTo(r * .28, -r); ctx.quadraticCurveTo(r * .12, -r * .9, r * .12, -r * .7); ctx.fill();
      for (const [dx, w, tone] of [[-.62, .42, .55], [.62, .42, .55], [-.34, .46, .8], [.34, .46, .8], [0, .42, 1]] as const) { ctx.fillStyle = colors[1]; ctx.beginPath(); ctx.ellipse(dx * r, 0, w * r, r * (.7 + tone * .1), 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = `rgba(20,4,0,${(1 - tone) * .55})`; ctx.fill(); ctx.strokeStyle = 'rgba(60,14,0,.55)'; ctx.lineWidth = r * .035; ctx.stroke(); }
      const halo = ctx.createRadialGradient(0, r * .1, 0, 0, r * .1, r * .85); halo.addColorStop(0, 'rgba(255,190,60,.5)'); halo.addColorStop(1, 'rgba(255,120,20,0)'); ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, r * .85, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = colors[2]; ctx.shadowColor = '#ff9a1e'; ctx.shadowBlur = r * .12;
      for (const s of [-1, 1]) { ctx.beginPath(); if (kind === 0) { ctx.moveTo(s * r * .12, -r * .06); ctx.lineTo(s * r * .56, -r * .06); ctx.lineTo(s * r * .42, -r * .44); } else if (kind === 1) { ctx.moveTo(s * r * .1, -r * .14); ctx.lineTo(s * r * .58, -r * .42); ctx.quadraticCurveTo(s * r * .5, r * .04, s * r * .1, -r * .14); } else if (kind === 2) ctx.ellipse(s * r * .34, -r * .22, r * .17, r * .2, 0, 0, Math.PI * 2); else { ctx.moveTo(s * r * .14, -r * .32); ctx.lineTo(s * r * .56, -r * .2); ctx.lineTo(s * r * .3, -r * .02); } ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(-r * .66, r * .14); for (let i = 1; i <= 8; i++) { const u = -.66 + i * .165, v = .14 + .22 * (1 - (u / .66) ** 2); ctx.lineTo(u * r, (v + (i % 2 ? .09 : 0) * (i < 8 ? 1 : 0)) * r); } for (let i = 7; i >= 0; i--) { const u = -.66 + i * .165, v = .14 + .5 * (1 - (u / .66) ** 2); ctx.lineTo(u * r, (v - (i % 2 ? 0 : .1) * (i ? 1 : 0)) * r); } ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, -r * .1); ctx.lineTo(r * .08, r * .06); ctx.lineTo(-r * .08, r * .06); ctx.fill(); ctx.shadowBlur = 0;
      if (kind === 2) { ctx.fillStyle = colors[0]; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * r * .34 + r * .04, -r * .18, r * .07, 0, Math.PI * 2); ctx.fill(); } } }); }
  },
  bones(ctx, colors, rng) {
    // An old burial, seen from above: skulls and long bones lying every way in black earth.
    ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, SIZE, SIZE); for (let i = 0; i < 260; i++) { ctx.fillStyle = `rgba(120,140,120,${.05 + rng() * .1})`; ctx.fillRect(rng() * SIZE, rng() * SIZE, 2 + rng() * 5, 2 + rng() * 3); }
    const long = (x: number, y: number, l: number, turn: number, tone: string) => wrapped(ctx, x, y, () => { ctx.rotate(turn); for (const [c, o] of [[colors[3], 5], [tone, 0]] as const) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-l, -9 - o); ctx.quadraticCurveTo(0, -5 - o, l, -9 - o); ctx.lineTo(l, 9 + o); ctx.quadraticCurveTo(0, 5 + o, -l, 9 + o); ctx.fill(); for (const s of [-1, 1]) for (const k of [-1, 1]) { ctx.beginPath(); ctx.arc(s * (l + 3), k * 10, 13 + o, 0, Math.PI * 2); ctx.fill(); } } ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(-l * .8, -5, l * 1.6, 3); });
    for (const [x, y, l, t] of [[40, 200, 62, .5], [250, 40, 58, -1.1], [470, 60, 60, .9], [210, 250, 64, -.35], [400, 250, 60, 1.35], [60, 470, 58, -.7], [280, 460, 62, .25], [470, 420, 60, -1.2], [150, 360, 52, 1.2], [330, 130, 46, .4]] as const) long(x, y, l, t, rng() > .5 ? colors[1] : colors[2]);
    for (const [x, y, r, t] of [[120, 90, 62, -.25], [390, 160, 58, .35], [300, 350, 66, -.1], [90, 330, 50, .5], [480, 330, 46, -.5], [190, 480, 48, .2]] as const) wrapped(ctx, x, y, () => { ctx.rotate(t);
      const head = (o: number) => { ctx.beginPath(); ctx.ellipse(0, -r * .12, r * .78 + o, r * .74 + o, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.roundRect(-r * .44 - o, r * .3 - o, r * .88 + o * 2, r * .52 + o * 2, r * .14); ctx.fill(); };
      ctx.fillStyle = colors[3]; head(6); ctx.fillStyle = colors[1]; head(0); ctx.fillStyle = 'rgba(70,64,40,.25)'; ctx.beginPath(); ctx.ellipse(r * .3, -r * .1, r * .46, r * .6, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = colors[0]; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * r * .32, 0, r * .22, r * .25, s * .3, 0, Math.PI * 2); ctx.fill(); } ctx.beginPath(); ctx.moveTo(0, r * .16); ctx.lineTo(r * .1, r * .36); ctx.lineTo(-r * .1, r * .36); ctx.fill();
      ctx.fillRect(-r * .4, r * .56, r * .8, r * .035); for (let i = -3; i <= 3; i++) ctx.fillRect(i * r * .12 - 1.5, r * .44, 3, r * .3); ctx.strokeStyle = 'rgba(50,46,30,.7)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-r * .1, -r * .84); ctx.lineTo(r * .02, -r * .62); ctx.lineTo(-r * .1, -r * .5); ctx.lineTo(0, -r * .34); ctx.stroke();
      ctx.fillStyle = '#7dffa0'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * r * .32, r * .02, r * .07, 0, Math.PI * 2); ctx.fill(); } });
  },
  widow(ctx, colors) {
    // Black lacquer hung with webs, their threads crossing into the next, and a widow on each.
    ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, SIZE, SIZE); const web = (x: number, y: number, r: number, turn: number) => wrapped(ctx, x, y, () => { const n = 12; ctx.strokeStyle = colors[1]; ctx.lineCap = 'round'; for (let i = 0; i < n; i++) { const a = turn + i / n * Math.PI * 2; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke(); for (let k = 1; k <= 5; k++) { const q = r * (k / 5.5) ** .9, b = a + Math.PI * 2 / n, m = (a + b) / 2; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * q, Math.sin(a) * q); ctx.quadraticCurveTo(Math.cos(m) * q * .84, Math.sin(m) * q * .84, Math.cos(b) * q, Math.sin(b) * q); ctx.stroke(); } } });
    web(128, 140, 176, .1); web(384, 396, 176, .35); web(400, 110, 110, .2); web(120, 392, 110, 0);
    for (const [x, y, r, t] of [[140, 136, 56, .4], [378, 380, 60, -.7], [404, 112, 34, 2.4], [116, 398, 34, 1.3]] as const) wrapped(ctx, x, y, () => { ctx.rotate(t); ctx.lineJoin = 'round';
      for (const [c, w] of [[colors[1], r * .24], [colors[2], r * .15]] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; for (const s of [-1, 1]) for (const [ax, ay, bx, by] of [[1.1, -1.3, .9, -2.3], [1.6, -.7, 2.1, -1.3], [1.6, .1, 2.2, .8], [1.1, .7, 1.3, 2.1]]) { ctx.beginPath(); ctx.moveTo(s * r * .3, -r * .2); ctx.lineTo(s * r * ax, r * ay); ctx.lineTo(s * r * bx, r * by); ctx.stroke(); } }
      ctx.fillStyle = colors[2]; ctx.strokeStyle = colors[1]; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(0, r * .62, r * .72, r * .86, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -r * .38, r * .42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = colors[3]; ctx.beginPath(); ctx.moveTo(-r * .32, r * .16); ctx.lineTo(r * .32, r * .16); ctx.lineTo(r * .07, r * .62); ctx.lineTo(r * .32, r * 1.1); ctx.lineTo(-r * .32, r * 1.1); ctx.lineTo(-r * .07, r * .62); ctx.fill(); for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * r * .15, -r * .55, r * .07, 0, Math.PI * 2); ctx.fill(); } });
  },
  pontianak(ctx, colors, rng) {
    // Banana leaves at night, frangipani fallen on them, and a white face behind long hair looking out between.
    ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, SIZE, SIZE);
    for (const [x, y, l, t] of [[60, 60, 230, .5], [300, 20, 220, 2.4], [470, 250, 230, 1.2], [180, 300, 240, -.5], [380, 440, 230, .15], [30, 420, 220, -1.2]] as const) wrapped(ctx, x, y, () => { ctx.rotate(t); ctx.fillStyle = colors[1]; ctx.beginPath(); ctx.moveTo(-l / 2, 0); ctx.quadraticCurveTo(0, -78, l / 2, 0); ctx.quadraticCurveTo(0, 78, -l / 2, 0); ctx.fill(); ctx.strokeStyle = 'rgba(4,16,12,.75)'; ctx.lineWidth = 3; for (let i = -8; i <= 8; i++) for (const s of [-1, 1]) { const u = i / 9 * l / 2, w = 36 * (1 - (i / 9) ** 2); ctx.beginPath(); ctx.moveTo(u, 0); ctx.lineTo(u + 10, s * w); ctx.stroke(); } ctx.strokeStyle = 'rgba(150,200,140,.6)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-l / 2, 0); ctx.lineTo(l / 2, 0); ctx.stroke(); });
    for (const [x, y, r, t] of [[118, 118, 84, .12], [376, 330, 90, -.16]] as const) { const locks = Array.from({ length: 26 }, () => rng()); wrapped(ctx, x, y, () => { ctx.rotate(t);
      ctx.fillStyle = '#07090c'; ctx.beginPath(); ctx.ellipse(0, -r * .12, r * .98, r * 1.12, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(-r * .97, 0); ctx.lineTo(-r * 1.12, r * 2.1); ctx.lineTo(r * 1.12, r * 2.1); ctx.lineTo(r * .97, 0); ctx.fill();
      ctx.fillStyle = colors[2]; ctx.beginPath(); ctx.ellipse(0, r * .06, r * .6, r * .86, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(70,90,96,.4)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * r * .27, r * .02, r * .24, r * .22, 0, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = '#050506'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * r * .27, r * .02, r * .17, r * .13, s * .12, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = colors[3]; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * r * .27, r * .03, r * .065, 0, Math.PI * 2); ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(-r * .3, r * .5); ctx.quadraticCurveTo(0, r * .74, r * .3, r * .5); ctx.quadraticCurveTo(0, r * .6, -r * .3, r * .5); ctx.fill();
      ctx.strokeStyle = '#07090c'; ctx.lineCap = 'round'; locks.forEach((v, i) => { const u = -1 + i / 12.5; if (Math.abs(u) < .42) return; ctx.lineWidth = r * (.03 + v * .05); ctx.beginPath(); ctx.moveTo(u * r * .3, -r * .95); ctx.bezierCurveTo(u * r * .8, -r * .3, u * r * (.66 + v * .2), r * .6, u * r * (.8 + v * .25), r * (1.4 + v * .7)); ctx.stroke(); }); }); }
    for (const [x, y, r] of [[286, 90, 36], [70, 420, 32], [226, 330, 28], [440, 70, 32]] as const) wrapped(ctx, x, y, () => { ctx.rotate(x); for (let i = 0; i < 5; i++) { ctx.save(); ctx.rotate(i / 5 * Math.PI * 2); const g = ctx.createLinearGradient(0, 0, 0, -r); g.addColorStop(0, '#f2b42e'); g.addColorStop(.45, '#fbf3e0'); g.addColorStop(1, '#ffffff'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(r * .12, -r * .56, r * .3, r * .54, .3, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(80,70,60,.35)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore(); } });
  },
  murukku(ctx, colors, rng) {
    // Coils of fried dough, ridged as they leave the press, on banana leaf.
    ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, SIZE, SIZE); ctx.lineWidth = 3; for (let i = 0; i < 32; i++) { ctx.strokeStyle = i % 4 ? 'rgba(170,215,110,.16)' : 'rgba(10,35,10,.4)'; ctx.beginPath(); ctx.moveTo(0, i * 16); ctx.lineTo(SIZE, i * 16); ctx.stroke(); }
    const coil = (x: number, y: number, r: number, start: number) => wrapped(ctx, x, y, () => {
      const turns = 3.15, n = 150, at = (i: number): [number, number, number] => { const t = i / n, a = start + t * turns * Math.PI * 2, k = r * (.1 + .8 * t); return [Math.cos(a) * k, Math.sin(a) * k, a]; }, band = r * .235;
      const run = (width: number, color: string, dy = 0) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); for (let i = 0; i <= n; i++) { const [a, b] = at(i); ctx.lineTo(a, b + dy); } ctx.stroke(); };
      run(band * 1.25, 'rgba(8,20,6,.55)', 5); run(band * 1.08, colors[3]); run(band * .84, colors[1]); run(band * .34, colors[2]);
      // The ridges run along the dough and are nicked all the way round.
      ctx.strokeStyle = colors[3]; ctx.lineWidth = 2.4; for (let i = 3; i < n; i += 2) { const [a, b, t] = at(i), c = Math.cos(t), d = Math.sin(t); ctx.beginPath(); ctx.moveTo(a - c * band * .44, b - d * band * .44); ctx.lineTo(a - c * band * .16 - d * 3, b - d * band * .16 + c * 3); ctx.moveTo(a + c * band * .44, b + d * band * .44); ctx.lineTo(a + c * band * .16 - d * 3, b + d * band * .16 + c * 3); ctx.stroke(); }
      for (let i = 0; i < 16; i++) { const [a, b] = at(Math.floor(rng() * n)); ctx.fillStyle = i % 3 ? '#4a2a0c' : '#fff0c4'; ctx.beginPath(); ctx.ellipse(a + (rng() - .5) * band * .5, b + (rng() - .5) * band * .5, 3.4, 1.9, rng() * 3, 0, Math.PI * 2); ctx.fill(); }
    });
    coil(128, 130, 122, 0); coil(384, 128, 116, 2.1); coil(256, 352, 124, 4); coil(0, 368, 118, 1.2);
  },
  marigold(ctx, colors, rng) {
    // Two garlands of marigold heads threaded side by side on dark leaves, with a string of jasmine between.
    ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, SIZE, SIZE);
    const head = (x: number, y: number, r: number, tones: readonly string[]) => wrapped(ctx, x, y, () => {
      ctx.fillStyle = 'rgba(6,16,4,.6)'; ctx.beginPath(); ctx.arc(0, 5, r * 1.03, 0, Math.PI * 2); ctx.fill(); ctx.rotate(rng() * 6);
      // Ruffled petals in rings, each ring lighter than the shade it throws on the one outside it.
      for (let ring = 0; ring < 4; ring++) { const k = r * (.8 - ring * .23), n = 13 - ring * 3, w = r * (.25 - ring * .02); ctx.fillStyle = tones[0]; ctx.beginPath(); ctx.arc(0, 0, k + w * .5, 0, Math.PI * 2); ctx.fill(); for (let i = 0; i < n; i++) { const a = (i + ring * .5) / n * Math.PI * 2, px = Math.cos(a) * k, py = Math.sin(a) * k; ctx.fillStyle = tones[0]; ctx.beginPath(); ctx.arc(px, py, w, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = tones[1]; ctx.beginPath(); ctx.arc(px * 1.03, py * 1.03, w * .74, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = tones[2]; ctx.beginPath(); ctx.arc(px * 1.12, py * 1.12, w * .34, 0, Math.PI * 2); ctx.fill(); } }
    });
    for (let i = 0; i < 18; i++) wrapped(ctx, (i * 151) % SIZE, [18, 150, 274, 406][i % 4], () => { ctx.rotate(rng() * 6); ctx.fillStyle = i % 2 ? '#3f7a26' : '#2a5a1c'; ctx.beginPath(); ctx.ellipse(0, 0, 34, 11, 0, 0, Math.PI * 2); ctx.fill(); });
    for (let i = 0; i < 4; i++) { head(i * 128 + 64, 84, 66, ['#8a2402', '#d84a04', colors[1]]); head(i * 128, 340, 66, ['#9a4c02', '#dc8204', colors[2]]); }
    for (const y of [212, 468]) for (let i = 0; i < 8; i++) wrapped(ctx, i * 64 + 32, y, () => { ctx.rotate(i % 2 ? .4 : -.3); for (let p = 0; p < 5; p++) { ctx.save(); ctx.rotate(p * Math.PI * .4); ctx.fillStyle = '#a9ad84'; ctx.beginPath(); ctx.ellipse(0, -17, 11, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = colors[3]; ctx.beginPath(); ctx.ellipse(-1, -18, 8.5, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } ctx.fillStyle = '#a8b04a'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill(); });
  },
  saree(ctx, colors) {
    // Silk shot with a darker thread, gold paisleys scattered over it, and one broad border with a row of points each side.
    ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, SIZE, SIZE); for (let i = 0; i < SIZE; i += 4) { ctx.fillStyle = i % 8 ? 'rgba(255,170,215,.1)' : 'rgba(40,0,30,.18)'; ctx.fillRect(0, i, SIZE, 2); }
    const gold = (x: number, y: number, r: number, flip: number) => wrapped(ctx, x, y, () => {
      ctx.scale(flip, 1); const drop = (k: number) => { ctx.beginPath(); ctx.moveTo(r * .5 * k, -r * .98 * k); ctx.bezierCurveTo(-r * .2 * k, -r * 1.02 * k, -r * .84 * k, -r * .3 * k, -r * .6 * k, r * .36 * k); ctx.bezierCurveTo(-r * .4 * k, r * .9 * k, r * .5 * k, r * .84 * k, r * .62 * k, r * .24 * k); ctx.bezierCurveTo(r * .72 * k, -r * .3 * k, r * .02 * k, -r * .42 * k, r * .5 * k, -r * .98 * k); };
      ctx.fillStyle = colors[2]; drop(1); ctx.fill(); ctx.fillStyle = colors[1]; drop(.74); ctx.fill(); ctx.fillStyle = colors[2]; ctx.beginPath(); ctx.arc(0, r * .2, r * .24, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = colors[0]; ctx.beginPath(); ctx.arc(0, r * .2, r * .1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = colors[2]; for (let i = 0; i < 9; i++) { const a = .5 + i * .42; ctx.beginPath(); ctx.arc(Math.cos(a) * r * .86, Math.sin(a) * r * .8 + r * .16, r * .07, 0, Math.PI * 2); ctx.fill(); }
    });
    for (const [x, y, f] of [[64, 62, 1], [320, 62, 1], [192, 176, -1], [448, 176, -1], [64, 290, 1], [320, 290, 1]] as const) gold(x, y, 50, f); ctx.fillStyle = colors[2]; for (const [x, y] of [[192, 62], [448, 62], [64, 176], [320, 176], [192, 290], [448, 290]] as const) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 11, y + Math.sin(a) * 11, 9, 5, a, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = colors[1]; ctx.fillRect(0, 366, SIZE, 146); ctx.fillStyle = colors[2]; for (const y of [366, 380, 494, 506]) ctx.fillRect(0, y, SIZE, 6);
    for (let i = 0; i < 16; i++) { const x = i * 32; ctx.beginPath(); ctx.moveTo(x, 366); ctx.lineTo(x + 16, 338); ctx.lineTo(x + 32, 366); ctx.fill(); } for (let i = 0; i < 8; i++) { const x = i * 64 + 32; ctx.fillStyle = colors[2]; ctx.beginPath(); ctx.moveTo(x, 396); ctx.lineTo(x + 27, 440); ctx.lineTo(x, 484); ctx.lineTo(x - 27, 440); ctx.fill(); ctx.fillStyle = colors[0]; ctx.beginPath(); ctx.moveTo(x, 412); ctx.lineTo(x + 17, 440); ctx.lineTo(x, 468); ctx.lineTo(x - 17, 440); ctx.fill(); ctx.fillStyle = colors[3]; ctx.beginPath(); ctx.arc(x, 440, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = colors[2]; ctx.beginPath(); ctx.arc(x + 32, 440, 5, 0, Math.PI * 2); ctx.fill(); }
  },
  peacock(ctx, colors) {
    // Feathers laid in rows like tiles, each with its eye. Drawn from the bottom up, so no row covers the eyes of the one below.
    ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, SIZE, SIZE); const wide = SIZE / 3, tall = SIZE / 4;
    const feather = (x: number, y: number) => {
      const r = wide * .62; ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.moveTo(0, -r * 1.5); ctx.bezierCurveTo(r * 1.1, -r * 1.1, r * 1.02, r * .1, 0, r * .62); ctx.bezierCurveTo(-r * 1.02, r * .1, -r * 1.1, -r * 1.1, 0, -r * 1.5);
      const g = ctx.createLinearGradient(0, -r, 0, r * .62); g.addColorStop(0, colors[0]); g.addColorStop(.6, colors[1]); g.addColorStop(1, '#3f8a2c'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(4,20,34,.75)'; ctx.lineWidth = 3; ctx.stroke(); ctx.clip();
      ctx.lineWidth = 2; for (let i = -11; i <= 11; i++) { ctx.strokeStyle = i % 2 ? 'rgba(170,240,150,.34)' : 'rgba(2,24,34,.45)'; ctx.beginPath(); ctx.moveTo(0, -r * 1.2); ctx.quadraticCurveTo(i * r * .1, -r * .3, i * r * .1, r * .8); ctx.stroke(); }
      for (const [k, c] of [[.5, '#7a4a12'], [.43, colors[2]], [.32, '#19b8c8'], [.22, '#1a2f9e']] as const) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, r * .02, r * k * .84, r * k, 0, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = '#19b8c8'; ctx.beginPath(); ctx.moveTo(-r * .07, -r * .26); ctx.lineTo(r * .07, -r * .26); ctx.lineTo(0, -r * .04); ctx.fill(); ctx.restore();
    };
    for (let row = 5; row >= -1; row--) for (let i = -1; i <= 3; i++) feather((i + (row & 1 ? .5 : 0)) * wide, (row + .3) * tall);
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
