import type { DecalKind } from './fps-surfaces';

/**
 * Every mark a round leaves, painted by arithmetic: no three.js here, so a worker can do it (`decal-atlas.worker.ts`)
 * and a map does not wait for it. The hard surfaces have six shapes each. Three are for pistol and rifle rounds. Three
 * are for 7.62 mm and up, which break the face away further: one uneven patch round one hole, with cracks and nicks
 * that nobody would take for more holes. The hole is a different shape in each too. Soft ground, timber and blood have one.
 */
type Rgba = readonly [number, number, number, number];
/**
 * One decal, in tangent-space coordinates on [-1, 1]². `height` drives the normal map by finite differences; `paint`
 * returns sRGB colour and alpha in [0, 1]. Every painter must reach zero alpha and zero height before the tile edge, so
 * neighbouring atlas tiles never bleed into each other. `mark` does both at once, for the shapes that share their sums.
 */
interface SoftPainter { height(u: number, v: number): number; paint(u: number, v: number, h: number): Rgba; cavity?(h: number): number }
const smooth = (lo: number, hi: number, value: number) => {
  const t = Math.max(0, Math.min(1, (value - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
};
const fract = (x: number) => x - Math.floor(x);
/** Cheap deterministic value noise; the atlas is the same on every load. */
const hash = (x: number, y: number) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
const noise = (x: number, y: number) => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const top = hash(ix, iy) + (hash(ix + 1, iy) - hash(ix, iy)) * sx;
  const bottom = hash(ix, iy + 1) + (hash(ix + 1, iy + 1) - hash(ix, iy + 1)) * sx;
  return top + (bottom - top) * sy;
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Torn timber: a hole stretched along the grain, ringed by pale raised fibres. */
const SPLINTER: SoftPainter = {
  height(u, v) {
    const angle = Math.atan2(v, u), edge = 1 + .09 * Math.sin(angle * 7) + .05 * Math.cos(angle * 13);
    const hole = Math.hypot(u / .4, v / .24) / edge, torn = Math.hypot(u / .86, v / .44);
    const fibre = Math.pow(.5 + .5 * Math.sin(v * 70 + Math.sin(u * 6) * 1.4), 4);
    return -.24 * (1 - smooth(.1, 1, hole)) + .05 * fibre * smooth(.85, 1.1, hole) * (1 - smooth(.55, 1, torn));
  },
  paint(u, v) {
    const angle = Math.atan2(v, u), edge = 1 + .09 * Math.sin(angle * 7) + .05 * Math.cos(angle * 13);
    const hole = Math.hypot(u / .4, v / .24) / edge, torn = Math.hypot(u / .86, v / .44);
    const fibre = .5 + .5 * Math.sin(v * 70 + Math.sin(u * 6) * 1.4), raw = smooth(1.05, .7, torn) * (.75 + .25 * fibre);
    const depth = 1 - smooth(.6, 1.05, hole);
    const r = mix(mix(.62, .9, raw), .14, depth), g = mix(mix(.46, .74, raw), .09, depth), b = mix(mix(.3, .52, raw), .05, depth);
    const outline = Math.hypot(u / .92, v / .5) * (1 + .07 * Math.sin(angle * 9) + .05 * noise(u * 9, v * 9));
    return [r, g, b, (1 - smooth(.78, 1, outline)) * mix(.55, 1, Math.max(raw, depth))];
  },
};
/** Struck earth: a shallow dark scoop with a ragged edge. */
const SOIL: SoftPainter = {
  height(u, v) {
    const r = Math.hypot(u, v) * (1 + .18 * (noise(u * 4 + 5, v * 4) - .5));
    return -.12 * (1 - smooth(.05, .7, r));
  },
  paint(u, v, h) {
    const r = Math.hypot(u, v) * (1 + .3 * (noise(u * 4 + 5, v * 4) - .5)), grain = noise(u * 22, v * 22);
    const shade = .2 + h * .6 + grain * .06;
    return [shade * 1.12, shade * .86, shade * .62, (1 - smooth(.62, .95, r)) * .92];
  },
};
const DROPS = [[.58, .14, .07], [.7, -.22, .05], [.5, .42, .045], [.78, .05, .04], [-.42, .5, .05], [-.55, -.38, .06], [.12, -.66, .045], [.83, .34, .03]];
/** A spray of blood: a lobed splat, a run of satellite drops and streaks thrown along +u. */
const BLOOD: SoftPainter = {
  height: () => 0,
  paint(u, v) {
    const angle = Math.atan2(v, u);
    const lobes = .4 + .08 * Math.sin(angle * 5 + 1) + .05 * Math.sin(angle * 11) + .06 * (noise(Math.cos(angle) * 3 + 2, Math.sin(angle) * 3) - .5);
    let cover = 1 - smooth(lobes - .03, lobes + .015, Math.hypot(u * .92, v));
    for (const [x, y, size] of DROPS) {
      // Each drop trails a short tail back towards the splat it left.
      const dx = u - x, dy = v - y, tail = Math.hypot(dx * Math.abs(x) / Math.hypot(x, y) * .5 + dx * .5, dy);
      cover = Math.max(cover, 1 - smooth(size * .8, size, Math.min(Math.hypot(dx, dy), tail * 1.6)));
    }
    const wet = noise(u * 7, v * 7);
    const dark = 1 - smooth(0, .35, Math.hypot(u, v));
    return [mix(.36, .22, dark) + wet * .05, .015 + wet * .01, .015, cover * .94 * (1 - smooth(.9, .97, Math.hypot(u, v)))];
  },
  cavity: () => 0,
};
/** Broken pieces: the nearest of a jittered grid of points, how far the next is (0 on the crack between two), and which piece it is. */
const cells = new Map<number, readonly [number, number, number]>();
const cellAt = (gx: number, gy: number) => {
  const key = (gx + 512) * 1024 + gy + 512; let cell = cells.get(key);
  if (!cell) cells.set(key, cell = [gx + .15 + .7 * hash(gx, gy), gy + .15 + .7 * hash(gx + 31, gy + 17), hash(gx + 7, gy + 3)]);
  return cell;
};
function pieces(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y); let near = 9, next = 9, id = 0, cx = 0, cy = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cell = cellAt(ix + i, iy + j), ex = cell[0] - x, ey = cell[1] - y, d = Math.sqrt(ex * ex + ey * ey);
    if (d < near) { next = near; near = d; id = cell[2]; cx = cell[0]; cy = cell[1]; } else if (d < next) next = d;
  }
  return { seam: next - near, id, x: cx, y: cy };
}
/** Radius of a broken outline: `rough` of slow wander, a third as much of quick. */
const ragged = (u: number, v: number, radius: number, rough: number, seed: number) => {
  const angle = Math.atan2(v, u), cx = Math.cos(angle), cy = Math.sin(angle);
  return radius * (1 + rough * 2 * (noise(cx * 2.2 + seed, cy * 2.2 + seed) - .5) + rough * .7 * (noise(cx * 8 + seed, cy * 8) - .5));
};
const grit = (u: number, v: number, n = 30) => noise(u * n, v * n) - .5;
/** A living trunk: a tall gouge through dark bark to the wet yellow wood, its edge torn along the grain. */
const GOUGE: SoftPainter = {
  height(u, v) {
    const e = gougeEdge(u, v), hole = Math.hypot(u / .17, v / .24);
    return -.1 * (1 - smooth(.8, 1.02, e)) - .15 * (1 - smooth(.4, 1, hole)) + .05 * Math.exp(-Math.pow((e - 1.06) / .07, 2)) + .02 * Math.sin(u * 60 + noise(u * 4, v * 3) * 5) * (1 - smooth(.8, 1, e));
  },
  paint(u, v) {
    const e = gougeEdge(u, v), hole = 1 - smooth(.6, 1.05, Math.hypot(u / .17, v / .24) * (1 + .25 * grit(u, v, 9))), string = .5 + .5 * Math.sin(u * 60 + noise(u * 4, v * 3) * 5);
    const fresh = 1 - smooth(.62, .9, e + grit(u, v, 10) * .15), under = [mix(.42, .86, fresh), mix(.27, .7, fresh), mix(.16, .44, fresh)] as const, shade = .82 + .18 * string;
    return [mix(under[0] * shade, .12, hole), mix(under[1] * shade, .075, hole), mix(under[2] * shade, .04, hole), 1 - smooth(.97, 1.06, e)];
  },
};
/** How far out of the gouge a point is: tall and narrow, with long teeth top and bottom where the grain tore. */
function gougeEdge(u: number, v: number) { const teeth = noise(u * 13 + 4, v > 0 ? 1.5 : 7.5), end = .5 + .38 * teeth; return Math.hypot(u / (.34 + .1 * (noise(v * 5 + 2, u > 0 ? 3 : 9) - .5)), v / end); }
/** A lawn: a dark scrape of earth, with bent and torn blades standing in over its edge. */
const DIVOT: SoftPainter = {
  height(u, v) { const r = Math.hypot(u, v) / ragged(u, v, .5, .34, 21); return -.15 * (1 - smooth(.2, 1, r)) + .04 * grit(u, v, 12) * (1 - smooth(.8, 1.1, r)); },
  paint(u, v) {
    const r = Math.hypot(u, v), edge = r / ragged(u, v, .5, .34, 21), angle = Math.atan2(v, u) + r * .5;
    const lane = angle * 14, id = hash(Math.floor(lane), 41), side = Math.abs(fract(lane) - .5) * 2, start = .3 + id * .2, end = .55 + hash(Math.floor(lane), 43) * .36;
    const blade = r > start && r < end && side < .8 * (1 - (r - start) / (end - start)) + .12 ? 1 : 0;
    if (blade) { const lit = .62 + id * .5 - side * .18; return [.38 * lit, .5 * lit, .2 * lit, 1 - smooth(end * .92, end, r) * .5]; }
    const shade = .2 + grit(u, v, 20) * .1 - .07 * (1 - smooth(0, .5, edge));
    return [shade * 1.12, shade * .84, shade * .58, (1 - smooth(.85, 1.2, edge)) * .95];
  },
};
/** Sand: a soft cone with a pushed-up rim and rays thrown out of it. Greys only: it takes the beach's own colour. */
const DIMPLE: SoftPainter = {
  height(u, v) { const r = Math.hypot(u, v); return -.2 * (1 - smooth(0, .46, r)) + .09 * Math.exp(-Math.pow((r - .52) / .1, 2)); },
  paint(u, v) {
    const r = Math.hypot(u, v), angle = Math.atan2(v, u), thrown = noise(Math.cos(angle) * 6 + 3, Math.sin(angle) * 6 + 3);
    const shade = mix(.97, .58, 1 - smooth(.05, .44, r)) + grit(u, v, 36) * .08, reach = .62 + thrown * .32;
    return [shade, shade * .98, shade * .95, (1 - smooth(reach * .72, reach, r)) * .92];
  },
};

/** The outline of the hole itself. A round that comes in askew leaves a groove; two bites can run together. */
type HoleShape = 'round' | 'oval' | 'keyhole' | 'double' | 'torn';
interface Shape {
  seed: number;
  /** Radius of the broken patch, how much longer than wide it is, and which way it leans. */
  size: number; long: number; lean: number;
  hole: HoleShape; bore: number; turn: number; off: readonly [number, number];
  cracks: number; nicks: number;
  /** How deep the face has come away around the hole. */
  ledge: number;
}
const SMALL: readonly Shape[] = [
  { seed: 2, size: .56, long: 1.08, lean: .4, hole: 'torn', bore: .17, turn: .5, off: [.04, -.03], cracks: 0, nicks: 5, ledge: .05 },
  { seed: 5, size: .53, long: 1.24, lean: 1.9, hole: 'oval', bore: .16, turn: 2.2, off: [-.09, .04], cracks: 1, nicks: 3, ledge: .06 },
  { seed: 9, size: .55, long: 1.14, lean: 2.7, hole: 'keyhole', bore: .145, turn: 3.6, off: [.06, .07], cracks: 2, nicks: 7, ledge: .05 },
];
const BROKEN: readonly Shape[] = [
  { seed: 31, size: .56, long: 1.16, lean: .7, hole: 'double', bore: .135, turn: 2.5, off: [.12, -.07], cracks: 6, nicks: 15, ledge: .09 },
  { seed: 37, size: .52, long: 1.36, lean: 2.1, hole: 'keyhole', bore: .125, turn: .3, off: [-.15, .04], cracks: 5, nicks: 19, ledge: .11 },
  { seed: 44, size: .58, long: 1.06, lean: 1.2, hole: 'torn', bore: .17, turn: 1.1, off: [.05, .12], cracks: 7, nicks: 12, ledge: .08 },
];
export const DECAL_SHAPES = SMALL.length;

/** What every hard mark is made from, at one point: how far out of the patch and out of the hole it is (1 at the rim of each), and the nearest crack and nick. */
interface Broken { shape: Shape; heavy: boolean; edge: number; hole: number; r: number; crack(width?: number): number; nick(): number }
function broken(shape: Shape, heavy: boolean) {
  const { seed, size, long, bore, off } = shape, h = (n: number) => hash(seed * 3.7 + n, seed * 1.3 + n * .77);
  const cos = Math.cos(shape.lean), sin = Math.sin(shape.lean), hc = Math.cos(shape.turn), hs = Math.sin(shape.turn);
  const cracks = Array.from({ length: shape.cracks }, (_, i) => ({ angle: (i + h(i + 20) * .9) / shape.cracks * Math.PI * 2, end: Math.min(.93, size * (1.25 + h(i + 100) * .5)), kink: h(i + 120) }));
  const nicks = Array.from({ length: shape.nicks }, (_, i) => {
    const a = h(i + 40) * Math.PI * 2, out = Math.min(.88, size * long * 1.08 + Math.pow(h(i + 60), 1.5) * .3), turn = h(i + 90) * 9;
    return { x: Math.cos(a) * out, y: Math.sin(a) * out, r: .012 + Math.pow(h(i + 80), 3) * .045, c: Math.cos(turn), s: Math.sin(turn) };
  });
  const at: Broken = {
    shape, heavy, edge: 0, hole: 0, r: 0,
    crack(width = .009) {
      let line = 0;
      for (const { angle, end, kink } of cracks) {
        // It runs straight and turns at corners, as a crack in anything brittle does.
        const a = angle + (Math.abs(fract(px.r * 3.6 + kink) - .5) - .25) * .24, along = px.u * Math.cos(a) + px.v * Math.sin(a);
        if (along < size * .5 || along > end) continue;
        const across = -px.u * Math.sin(a) + px.v * Math.cos(a), taper = 1 - smooth(end * .45, end, along);
        line = Math.max(line, (1 - smooth(width * (.4 + taper), width * (1.2 + taper), Math.abs(across))) * (.4 + .6 * taper));
      }
      return line;
    },
    nick() {
      let best = 9;
      for (const n of nicks) {
        const dx = px.u - n.x, dy = px.v - n.y; if (Math.abs(dx) > .09 || Math.abs(dy) > .09) continue;
        const a = dx * n.c + dy * n.s, b = -dx * n.s + dy * n.c; best = Math.min(best, Math.max(Math.abs(a) * .7, Math.abs(b) * 1.2, Math.abs(a * .6 + b)) / n.r);
      }
      return 1 - smooth(.7, 1.05, best);
    },
  };
  const px = { u: 0, v: 0, r: 0 };
  return (u: number, v: number) => {
    px.u = u; px.v = v; px.r = at.r = Math.hypot(u, v);
    // Straight runs between corners, not a wobbling circle: a point is pulled to the piece it belongs to.
    const p = pieces(u * 6 + seed, v * 6 + seed * 2), x = mix(u, (p.x - seed) / 6, .36), y = mix(v, (p.y - seed * 2) / 6, .36), a = (x * cos + y * sin) / long, b = (-x * sin + y * cos) * long;
    at.edge = Math.hypot(a, b) / ragged(a, b, size, .28, seed);
    const hx = ((u - off[0]) * hc + (v - off[1]) * hs) / bore, hy = (-(u - off[0]) * hs + (v - off[1]) * hc) / bore;
    let d = Math.hypot(hx, hy);
    if (shape.hole === 'oval') d = Math.hypot(hx / 1.45, hy / .78);
    else if (shape.hole === 'double') d = Math.min(d, Math.hypot(hx - 1.15, hy - .45) / .68);
    else if (shape.hole === 'keyhole' && hx > 0) d = Math.min(d, Math.max(Math.abs(hy) / Math.max(.05, .78 - hx * .27), hx / 2.7));
    else if (shape.hole === 'torn') { const a = Math.atan2(hy, hx); d /= .84 + .2 * Math.abs(Math.cos(a * 1.5 + seed)) + .26 * Math.pow(Math.abs(Math.cos(a * 2.5 + seed * 2)), 3); }
    at.hole = d / (1 + .5 * (noise(hx * 1.7 + seed, hy * 1.7) - .5) + .24 * (noise(hx * 5, hy * 5 + seed) - .5));
    return at;
  };
}
/** Writes one point of a mark: height, red, green, blue and alpha. Alpha is faded at the tile's border for it. */
type Mark = (u: number, v: number, at: Broken, out: Float32Array) => void;
const put = (out: Float32Array, h: number, r: number, g: number, b: number, a: number) => { out[0] = h; out[1] = r; out[2] = g; out[3] = b; out[4] = a; };
const warm = (out: Float32Array, h: number, shade: number, g: number, b: number, a: number) => put(out, h, shade, shade * g, shade * b, a);
/** The shadow under the upper lip of a patch, and a little of it all round. */
const lip = (edge: number, v: number) => Math.exp(-Math.pow((edge - .97) / .045, 2)) * (.25 + .75 * smooth(-.3, .3, v));
const rough = (u: number, v: number) => grit(u, v, 7) * .5 + grit(u, v, 15) * .3 + grit(u, v, 33) * .2;

const HARD: Partial<Record<DecalKind, Mark>> = {
  /** Raw concrete: a patch of paler, rough new cement with the odd stone in it, powder about it and a deep hole. */
  crater(u, v, at, out) {
    const { edge, hole, shape } = at, inside = 1 - smooth(.95, 1.04, edge), near = 1 - smooth(1, 2.9, hole), deep = 1 - smooth(.5, 1.15, hole);
    if (inside > .02) {
      const s = pieces(u * 11 + 3, v * 11), stone = s.id > .74 ? smooth(.1, .4, s.seam) : 0, step = noise(u * 4.5 + shape.seed, v * 4.5) > .52 ? 1 : 0, r = rough(u, v);
      const h = -(shape.ledge * (1 - smooth(.86, 1.02, edge)) + .025 * step * (1 - smooth(.7, .95, edge))) - .1 * near - .16 * deep + .07 * r + .014 * stone;
      const shade = mix(.84 + r * .34 - .05 * step + stone * (s.id - .9) * .9 - .24 * near, .07, deep) - .24 * lip(edge, v);
      return warm(out, h, shade, .985, .945, inside);
    }
    const nick = at.nick(); if (nick > .3) return warm(out, -.02 * nick, .8 + grit(u, v) * .16, .985, .95, nick * .9);
    const crack = at.crack(); if (crack > .25) return warm(out, 0, .2, .98, .93, crack * .85);
    return warm(out, 0, .88, .985, .94, (1 - smooth(1, 1.6, edge)) * (.12 + .5 * noise(u * 7 + shape.seed, v * 7)) * .5);
  },
  /** Painted render: the coat comes off in a crisp flake, and inside it the wall under the coat has come away as well. */
  flake(u, v, at, out) {
    const { edge, hole, heavy, shape } = at, inside = 1 - smooth(.97, 1.03, edge), deep = 1 - smooth(.55, 1.12, hole);
    if (inside > .02) {
      const core = 1 - smooth(heavy ? .62 : .46, heavy ? .7 : .55, edge + grit(u, v, 5) * .3), r = rough(u, v);
      const h = -.045 * (1 - smooth(.92, 1.02, edge)) - shape.ledge * core + (.01 + .05 * core) * r - .18 * deep;
      const shade = mix(mix(.85 + r * .12, .6 + r * .4, core) - .14 * (1 - smooth(1, 2.2, hole)), .08, deep) - .24 * lip(edge, v) - .16 * core * lip((edge + grit(u, v, 5) * .3) / (heavy ? .68 : .53), v);
      return warm(out, h, shade, .975, .92, inside);
    }
    const nick = at.nick(); if (nick > .3) return warm(out, -.012 * nick, .85, .975, .92, nick);
    return warm(out, 0, .28, .93, .87, at.crack(.008) * .8);
  },
  /** Fired clay: a blunt crumbled bite in lumps, under a skirt of its own dust. Greys only: it takes the clay's colour. */
  crumble(u, v, at, out) {
    const { edge, hole, shape } = at, inside = 1 - smooth(.93, 1.05, edge), deep = 1 - smooth(.45, 1.3, hole);
    if (inside > .02) {
      const p = pieces(u * 5 + shape.seed, v * 5), r = rough(u, v), gap = 1 - smooth(0, .12, p.seam);
      return warm(out, (-shape.ledge * 1.3 + .06 * p.id) * inside + .06 * r - .16 * deep, mix(.78 + p.id * .2 + r * .3 - gap * .16 - .2 * (1 - smooth(1, 2.6, hole)), .2, deep) - .2 * lip(edge, v), .94, .9, inside);
    }
    const nick = at.nick(); if (nick > .3) return warm(out, -.02 * nick, .92, .94, .9, nick);
    const crack = at.crack(); if (crack > .3) return warm(out, 0, .3, .9, .85, crack * .7);
    return warm(out, 0, 1, .93, .86, (1 - smooth(1, 1.55, edge)) * (.2 + .5 * noise(u * 9, v * 9)) * .6);
  },
  /** Glazed tile: whole slivers of the face gone to the biscuit under it, and black cracks between the ones that stayed. */
  shatter(u, v, at, out) {
    const { edge, hole, heavy, shape, r } = at, grid = heavy ? 4 : 3.2, p = pieces(u * grid + shape.seed, v * grid + shape.seed * 2), cx = (p.x - shape.seed) / grid, cy = (p.y - shape.seed * 2) / grid;
    const gone = Math.hypot(cx - shape.off[0] * .6, cy - shape.off[1] * .6) < (heavy ? .4 : .27) + (p.id - .4) * .28, deep = 1 - smooth(.6, 1.08, hole);
    const crack = Math.max((1 - smooth(.01, .085, p.seam)) * (1 - smooth(.5, .84, r + (p.id - .5) * .5)), at.crack(.008));
    if (gone || deep > .5) { const b = mix(.8 + grit(u, v, 22) * .12 + p.id * .08 - crack * .25, .12, deep); return warm(out, -.07 - .15 * deep + .02 * grit(u, v, 16), b, .92, .78, 1); }
    return warm(out, -.004 * crack, .13, 1, 1.05, Math.max(crack * .9, (1 - smooth(.9, 1.1, edge)) * .08));
  },
  /** Hard stone: a shallow star of clean facets round a white bruise. Only a heavy round makes a real hole in it. */
  spall(u, v, at, out) {
    const { edge, hole, heavy, shape, r } = at, inside = 1 - smooth(.95, 1.03, edge), pit = (1 - smooth(.5, 1.1, hole * (heavy ? 1 : 1.45))), bruise = 1 - smooth(.9, 2.7, hole);
    if (inside > .02) {
      const p = pieces(u * 3.6 + shape.seed, v * 3.6), tilt = ((u * 3.6 + shape.seed - p.x) * (p.id - .5) + (v * 3.6 - p.y) * (fract(p.id * 7) - .5)) * .16;
      return warm(out, -shape.ledge * (1 - smooth(.8, 1.02, edge)) + tilt * inside - .12 * pit, mix(mix(.7 + p.id * .16 + grit(u, v, 34) * .12, .98, bruise * .75), .18, pit) - .16 * lip(edge, v), .99, .965, inside);
    }
    const nick = at.nick(); if (nick > .3) return warm(out, -.015 * nick, .9, .99, .965, nick);
    const crack = at.crack(.007); if (crack > .3) return warm(out, 0, .3, .98, .95, crack * .7);
    return warm(out, 0, .96, .99, .96, (1 - smooth(.4, .9, r)) * (.2 + .5 * noise(u * 8 + 3, v * 8)) * .45);
  },
  /** Tarmac: the binder scooped out black with the pale stones in it laid bare, and crumbs left lying round it. */
  gravel(u, v, at, out) {
    const { edge, hole, shape, r } = at, grid = at.heavy ? 12 : 8, p = pieces(u * grid + shape.seed, v * grid), stone = p.id > .5 ? smooth(.12, .3, p.seam) : 0, deep = 1 - smooth(.5, 1.5, hole), inside = 1 - smooth(.92, 1.05, edge);
    if (inside > .02) {
      const shade = mix(mix(.12 + grit(u, v) * .06, .26 + p.id * .3, stone), .05, deep);
      return warm(out, (-shape.ledge * 1.4 + .06 * stone) * inside - .12 * deep, shade, .98, .95, inside);
    }
    const crumb = p.id > .76 ? smooth(.24, .34, p.seam) * (1 - smooth(1.2, 1.6, edge)) : 0;
    return warm(out, crumb * .03, crumb > .4 && p.id > .88 ? .5 : .13, .98, .96, Math.max(crumb * .9, at.crack() * .8, (1 - smooth(1, 1.4, edge)) * .3) * (1 - smooth(.86, .96, r)));
  },
  /** Bare steel: a punched hole with a bright turned lip in a dimple. A heavy round tears it and leaves petals. */
  dent(u, v, at, out) { steel(u, v, at, out, false); },
  /** Painted steel: the same, with bare metal and a rim of red primer where the coat let go. */
  chipped(u, v, at, out) { steel(u, v, at, out, true); },
  /** Glass: cracks out of a crushed pit, tied by broken rings. A heavy round knocks a jagged piece right out. */
  crack(u, v, at, out) {
    const { shape, heavy, hole, r } = at, angle = Math.atan2(v - shape.off[1] * .5, u - shape.off[0] * .5), spokes = heavy ? 17 : 10 + shape.seed % 4, fine = heavy ? .8 : 1, d = Math.hypot(u - shape.off[0] * .5, v - shape.off[1] * .5);
    const turn = (angle / (Math.PI * 2) + 1) * spokes + (Math.abs(fract(d * 2.2 + shape.seed * .3) - .5) - .25) * .16, cell = Math.floor(turn), id = (cell + spokes) % spokes;
    let line = 0;
    for (const i of [0, 1]) { // the spoke on either side of this point
      const k = (id + i) % spokes, lean = (hash(k, shape.seed) - .5) * .75, long = .34 + Math.pow(hash(k, shape.seed + 9), .8) * .58, across = Math.abs(turn - cell - i - lean) * d * Math.PI * 2 / spokes;
      if (d < long) line = Math.max(line, (1 - smooth(.003 * fine, .018 * fine, across)) * (1 - d / long * .6));
    }
    // Rings run straight from one spoke to the next, and not between every two.
    for (let i = 0; i < (heavy ? 3 : 2); i++) {
      const from = (heavy ? .3 : .22) + i * .16 + (hash(id, shape.seed + i * 5) - .5) * .13, chord = from + (fract(turn) - .5) * (hash(id, shape.seed + i * 7) - .5) * .16;
      if (hash(id + 40, shape.seed + i * 3) > .55 + i * .12) line = Math.max(line, (1 - smooth(.002 * fine, .017 * fine, Math.abs(d - chord))) * .65);
    }
    const gap = 1 - smooth(.85, 1, hole * (heavy ? .95 : 1.6)), crushed = (1 - smooth(.9, heavy ? 2.3 : 2.2, hole)) * (.6 + .8 * noise(u * 14, v * 14)), shade = mix(.95, .8, crushed * .5), edge = 1 - smooth(.88, .98, r);
    if (gap > .5) return put(out, -.16, .05, .065, .075, gap * .95);
    put(out, 0, shade, shade * 1.02, shade * 1.04, Math.max(line, crushed * .7) * edge);
  },
};
function steel(u: number, v: number, at: Broken, out: Float32Array, painted: boolean) {
  const { edge, hole, heavy, shape, r } = at, angle = Math.atan2(v - shape.off[1], u - shape.off[0]), petals = heavy ? .5 + .5 * Math.cos(angle * (4 + shape.seed % 3) + shape.seed) : 1;
  const gone = 1 - smooth(.86, 1.02, hole), rim = Math.exp(-Math.pow((hole - 1.24 - .3 * (heavy ? petals : 0)) / (heavy ? .22 : .2), 2)) * (.45 + .55 * petals), dish = 1 - smooth(1, heavy ? 3.6 : 3, hole);
  const brushed = .56 + .12 * Math.sin(angle * 37 + noise(u * 6, v * 6) * 5) * dish, metal = brushed + rim * .38 - (heavy ? (1 - petals) * dish * .16 : 0), h = -.2 * gone + .1 * rim - .06 * dish;
  if (!painted) {
    const scuff = (1 - smooth(1.5, 2.9, hole)), a = Math.max(gone, scuff * .95, (1 - smooth(.5, 1, edge)) * .35, at.nick() * .6), shade = mix(metal + .16 * scuff, .03, gone);
    return put(out, h, shade, shade * 1.01, shade * 1.03, a * (1 - smooth(.85, .95, r)));
  }
  const primer = smooth(.76, .83, edge + grit(u, v, 12) * .16), inside = 1 - smooth(.98, 1.03, edge), nick = inside > .5 ? 0 : at.nick();
  put(out, h - .02 * inside, mix(mix(metal, .4, primer), .03, gone), mix(mix(metal * 1.01, .17, primer), .03, gone), mix(mix(metal * 1.03, .12, primer), .035, gone), Math.max(inside, nick));
}

const SOFT: Partial<Record<DecalKind, SoftPainter>> = { splinter: SPLINTER, soil: SOIL, blood: BLOOD, gouge: GOUGE, divot: DIVOT, dimple: DIMPLE };

/** One tile of the atlas. Sizes are in units of a small tile; `heavy` ones are half as big again to a side, for a mark three times as wide. */
export interface DecalTile { kind: DecalKind; heavy: boolean; shape: number; x: number; y: number; size: number }
const COLUMNS = 12, HEAVY = 1.5;
function layOut() {
  const tiles: DecalTile[] = []; let n = 0, y = 0;
  const row = (heavy: boolean, all: [DecalKind, number][]) => {
    const size = heavy ? HEAVY : 1, across = COLUMNS / size; n = 0;
    for (const [kind, shape] of all) { tiles.push({ kind, heavy, shape, x: n % across * size, y: y + Math.floor(n / across) * size, size }); n++; }
    y += Math.ceil(n / across) * size;
  };
  const hard = (Object.keys(HARD) as DecalKind[]).flatMap(kind => SMALL.map((_, i): [DecalKind, number] => [kind, i]));
  row(true, hard); row(false, [...hard, ...(Object.keys(SOFT) as DecalKind[]).map((kind): [DecalKind, number] => [kind, 0])]);
  return { tiles, rows: y };
}
const LAYOUT = layOut();
export const DECAL_TILES: readonly DecalTile[] = LAYOUT.tiles;
export const DECAL_ATLAS = { columns: COLUMNS, rows: LAYOUT.rows } as const;
const found = new Map(DECAL_TILES.map(tile => [`${tile.kind}:${tile.heavy}:${tile.shape}`, tile]));
/** The tile for a mark. A surface with one shape has it for every round. */
export const decalTile = (kind: DecalKind, heavy = false, shape = 0): DecalTile => found.get(`${kind}:${heavy}:${shape % DECAL_SHAPES}`) ?? found.get(`${kind}:false:0`)!;

function paintTile(colour: Uint8Array, normal: Uint8Array, stride: number, tile: DecalTile, unit: number) {
  const size = tile.size * unit, x0 = tile.x * unit, y0 = tile.y * unit, step = 2 / size, wide = size + 2, byte = (value: number) => Math.round(Math.max(0, Math.min(1, value)) * 255);
  // Each point once, with a rim of one more all round: the slope at a pixel is between its neighbours'.
  const heights = new Float32Array(wide * wide), out = new Float32Array(5), soft = SOFT[tile.kind], mark = HARD[tile.kind], at = mark && broken((tile.heavy ? BROKEN : SMALL)[tile.shape], tile.heavy);
  for (let y = 0; y < wide; y++) for (let x = 0; x < wide; x++) {
    const u = (x - .5) * step - 1, v = (y - .5) * step - 1, n = y * wide + x;
    // Belt and braces: nothing reaches the tile border, whatever the painter does.
    const border = 1 - smooth(.88, .98, Math.max(Math.abs(u), Math.abs(v)));
    if (soft) { const h = soft.height(u, v), c = soft.paint(u, v, h); put(out, h, c[0], c[1], c[2], c[3]); } else mark!(u, v, at!(u, v), out);
    heights[n] = out[0] * border;
    if (x < 1 || y < 1 || x > size || y > size) continue;
    const i = ((y0 + y - 1) * stride + x0 + x - 1) * 4;
    colour[i] = byte(out[1]); colour[i + 1] = byte(out[2]); colour[i + 2] = byte(out[3]); colour[i + 3] = byte(out[4] * border);
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const n = (y + 1) * wide + x + 1, h = heights[n], i = ((y0 + y) * stride + x0 + x) * 4;
    const dx = (heights[n + 1] - heights[n - 1]) / (2 * step), dy = (heights[n + wide] - heights[n - wide]) / (2 * step), length = Math.hypot(dx, dy, 1);
    normal[i] = Math.round((-.5 * dx / length + .5) * 255);
    normal[i + 1] = Math.round((-.5 * dy / length + .5) * 255);
    normal[i + 2] = Math.round((.5 / length + .5) * 255);
    // Cavity mask gives the deeper variants stronger local occlusion too.
    normal[i + 3] = byte(soft?.cavity ? soft.cavity(h) : Math.max(0, -h / .3));
  }
}
export interface PaintedDecals { colour: Uint8Array<ArrayBuffer>; normal: Uint8Array<ArrayBuffer>; width: number; height: number }
/** Pixels to a side of a small tile. */
export const DECAL_UNIT = 128;
export function blankDecals(unit = DECAL_UNIT): PaintedDecals {
  const width = COLUMNS * unit, height = LAYOUT.rows * unit, colour = new Uint8Array(width * height * 4), normal = new Uint8Array(colour.length);
  for (let i = 0; i < normal.length; i += 4) { normal[i] = normal[i + 1] = 128; normal[i + 2] = 255; }
  return { colour, normal, width, height };
}
/** Every mark in one pair of maps. About a second's work at full size, so the game has a worker do it. */
export function paintDecals(unit = DECAL_UNIT): PaintedDecals {
  const made = blankDecals(unit);
  for (const tile of DECAL_TILES) paintTile(made.colour, made.normal, made.width, tile, unit);
  return made;
}
