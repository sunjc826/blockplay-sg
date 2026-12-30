import * as THREE from 'three';
import { DECAL_KINDS, type DecalKind } from './fps-surfaces';

const smooth = (lo: number, hi: number, value: number) => {
  const t = Math.max(0, Math.min(1, (value - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
};
/** A recessed bowl with an uneven chipped lip, in tangent-space coordinates. */
export function craterHeight(x: number, y: number) {
  const angle = Math.atan2(y, x);
  const edge = .65 + .045 * Math.sin(angle * 5) + .025 * Math.cos(angle * 11);
  const r = Math.hypot(x, y) / edge;
  const cavity = -.22 * (1 - smooth(.12, .95, r));
  const rim = .055 * Math.exp(-Math.pow((r - 1) / .12, 2));
  return cavity + rim;
}
type Rgba = readonly [number, number, number, number];
/**
 * One decal, in tangent-space coordinates on [-1, 1]². `height` drives the
 * normal map by finite differences; `paint` returns sRGB colour and alpha in
 * [0, 1]. Every painter must reach zero alpha and zero height before the tile
 * edge, so neighbouring atlas tiles never bleed into each other.
 */
interface DecalPainter { height(u: number, v: number): number; paint(u: number, v: number, h: number): Rgba; cavity?(h: number): number }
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

/** Raw concrete: a deep hole in a ring of paler broken cement, with the stones in the mix showing. */
const CRATER: DecalPainter = {
  height: craterHeight,
  paint(u, v) {
    const r = Math.hypot(u, v), edge = r / ragged(u, v, .72, .16, 17), p = pieces(u * 5.5 + 2, v * 5.5), hole = 1 - smooth(.16, .48, r * (1 + .3 * grit(u, v, 8)));
    const stone = p.id > .66 ? smooth(.1, .24, p.seam) * .16 : 0, broken = .56 + p.id * .13 + stone + grit(u, v, 32) * .14 - (p.seam < .07 ? .1 : 0);
    const shade = mix(broken - .16 * smooth(.86, 1, edge), .1, hole);
    return [shade, shade * .985, shade * .95, 1 - smooth(.94, 1.06, edge)];
  },
};
/** Torn timber: a hole stretched along the grain, ringed by pale raised fibres. */
const SPLINTER: DecalPainter = {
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
/** Struck steel: a small dark hole in a dimple, ringed by paint scraped to bare metal. */
const DENT: DecalPainter = {
  height(u, v) {
    const r = Math.hypot(u, v);
    return -.2 * (1 - smooth(.06, .3, r)) - .06 * (1 - smooth(.2, .75, r)) + .04 * Math.exp(-Math.pow((r - .36) / .06, 2));
  },
  paint(u, v) {
    const r = Math.hypot(u, v), angle = Math.atan2(v, u);
    const scratch = .5 + .5 * Math.sin(angle * 41 + noise(u * 6, v * 6) * 4);
    const bare = (1 - smooth(.45, .62, r)) * smooth(.22, .3, r);
    const shade = mix(mix(.4, .82 + scratch * .1, bare), .04, 1 - smooth(.18, .28, r));
    const outline = r * (1 + .05 * Math.sin(angle * 6));
    return [shade, shade * 1.01, shade * 1.03, (1 - smooth(.6, .82, outline)) * mix(.45, 1, Math.max(bare, 1 - smooth(.2, .3, r)))];
  },
};
const CRACK_SPOKES = [0, .62, 1.31, 1.83, 2.54, 3.12, 3.71, 4.38, 4.97, 5.61].map((angle, i) => ({ angle, length: .62 + hash(i, 3) * .3 }));
/** Struck glass: a crushed pit, radial cracks and two broken rings of conchoidal fracture. */
const CRACK: DecalPainter = {
  height(u, v) { return -.1 * (1 - smooth(.04, .12, Math.hypot(u, v))); },
  paint(u, v) {
    const r = Math.hypot(u, v), angle = Math.atan2(v, u);
    let line = 0;
    for (const spoke of CRACK_SPOKES) {
      // Distance from this pixel to the spoke's ray, with a slight wander.
      const a = spoke.angle + Math.sin(r * 9 + spoke.angle * 3) * .014;
      const along = u * Math.cos(a) + v * Math.sin(a), across = -u * Math.sin(a) + v * Math.cos(a);
      if (along > 0 && along < spoke.length) line = Math.max(line, Math.exp(-across * across / .00035) * (1 - along / spoke.length * .5));
    }
    for (const [ring, width] of [[.3, .0003], [.56, .00025]] as const) {
      const broken = noise(angle * 3 + ring * 10, ring * 7) > .45 ? 1 : 0;
      line = Math.max(line, Math.exp(-Math.pow(r - ring - noise(angle * 5, ring) * .03, 2) / width) * broken * .8);
    }
    const crushed = 1 - smooth(.06, .2, r), frost = (1 - smooth(.12, .36, r)) * .6;
    const alpha = Math.max(line, crushed, frost) * (1 - smooth(.88, .98, r));
    const shade = mix(.94, .7, crushed * .6);
    return [shade, shade * 1.02, shade * 1.04, alpha];
  },
  cavity: () => 0,
};
/** Struck earth: a shallow dark scoop with a ragged edge. */
const SOIL: DecalPainter = {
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
const BLOOD: DecalPainter = {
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
/** A line from the middle outwards that wanders: how much of it covers this point. */
const rays = (u: number, v: number, angles: readonly number[], from: number, reach: (i: number) => number, width: number) => {
  const r = Math.hypot(u, v); let line = 0;
  angles.forEach((angle, i) => {
    const a = angle + Math.sin(r * 11 + i * 2.3) * .07, along = u * Math.cos(a) + v * Math.sin(a), across = -u * Math.sin(a) + v * Math.cos(a), end = reach(i);
    if (along > from && along < end) line = Math.max(line, Math.exp(-across * across / (width * width)) * (1 - smooth(end * .5, end, along)));
  });
  return line;
};
const grit = (u: number, v: number, n = 30) => noise(u * n, v * n) - .5;

const FLAKE_CRACKS = [.4, 1.7, 2.9, 4.1, 5.5];
const flakeEdge = (u: number, v: number) => { const p = pieces(u * 5 + 3, v * 5 + 8); return Math.hypot(mix(u, (p.x - 3) / 5, .55), mix(v, (p.y - 8) / 5, .55)) / ragged(u, v, .62, .22, 4); };
/** Painted render: a crisp many-sided flake off the coat, the pale undercoat bare inside it, and a small deep hole. */
const FLAKE: DecalPainter = {
  height(u, v) {
    const edge = flakeEdge(u, v), r = Math.hypot(u, v);
    return -.05 * (1 - smooth(.94, 1.03, edge)) - .2 * (1 - smooth(.06, .26, r)) + .012 * grit(u, v, 14) * (1 - smooth(.8, 1, edge));
  },
  paint(u, v) {
    const edge = flakeEdge(u, v), r = Math.hypot(u, v), hole = 1 - smooth(.13, .24, r * (1 + .3 * grit(u, v, 9)));
    const coat = .79 + grit(u, v, 26) * .12 - .1 * noise(u * 5 + 9, v * 5), lip = Math.exp(-Math.pow((edge - .98) / .045, 2)) * (v > -.1 ? .3 : .12);
    const shade = mix(coat - lip, .2, hole), crack = rays(u, v, FLAKE_CRACKS, .4, i => .72 + hash(i, 5) * .22, .011) * smooth(1, 1.05, edge);
    const inside = 1 - smooth(1, 1.05, edge);
    return inside > crack ? [shade, shade * .975, shade * .92, inside] : [.3, .28, .26, crack * .75];
  },
};
/** Fired clay: a blunt crumbled bite with a dusty skirt. Greys only: it takes the clay's own colour. */
const CRUMBLE: DecalPainter = {
  height(u, v) {
    const r = Math.hypot(u, v) / ragged(u, v, .6, .3, 9), p = pieces(u * 4.5, v * 4.5);
    return (-.2 + .09 * p.id) * (1 - smooth(.55, 1, r)) + .025 * Math.exp(-Math.pow((r - 1.05) / .09, 2));
  },
  paint(u, v) {
    const r = Math.hypot(u, v) / ragged(u, v, .6, .3, 9), p = pieces(u * 4.5, v * 4.5), hole = 1 - smooth(.12, .5, r);
    const face = .74 + p.id * .26 + grit(u, v) * .14 - (p.seam < .1 ? .22 : 0), shade = mix(face, .26, hole);
    const skirt = (1 - smooth(1, 1.5, r)) * (.35 + .4 * noise(u * 9, v * 9)), bite = 1 - smooth(.95, 1.05, r);
    return bite > .5 ? [shade, shade * .94, shade * .9, bite] : [1, .93, .86, Math.max(bite, skirt * .6) * (1 - smooth(.85, .96, Math.hypot(u, v)))];
  },
};
const SHATTER_RAYS = [.2, .95, 1.6, 2.4, 3.05, 3.9, 4.6, 5.5];
const slivers = (u: number, v: number) => pieces(u * 3.4 + 2, v * 3.4 + 5), lost = (p: ReturnType<typeof pieces>) => Math.hypot((p.x - 2) / 3.4, (p.y - 5) / 3.4) < .27 + p.id * .24;
/** Glazed tile: whole slivers of the face gone to the biscuit body under it, sharp black cracks between those left. */
const SHATTER: DecalPainter = {
  height(u, v) { return (lost(slivers(u, v)) ? -.08 : 0) - .16 * (1 - smooth(.04, .2, Math.hypot(u, v))); },
  paint(u, v) {
    const p = slivers(u, v), r = Math.hypot(u, v), gone = lost(p), hole = 1 - smooth(.09, .17, r);
    const reach = 1 - smooth(.62, .86, r), seam = (1 - smooth(.02, .06, p.seam)) * reach, ray = rays(u, v, SHATTER_RAYS, .15, i => .62 + hash(i, 11) * .32, .012), crack = Math.max(seam, ray);
    if (gone) { const body = mix(.78 + grit(u, v, 22) * .1 + p.id * .08, .2, Math.max(hole, crack * .55)); return [body, body * .92, body * .78, 1]; }
    return [.13, .13, .14, crack * .9];
  },
};
const SPALL_RAYS = [.5, 1.35, 2.2, 3.3, 4.2, 5.2, 5.9];
const spallEdge = (u: number, v: number) => { const angle = Math.atan2(v, u), p = pieces(u * 4 + 1, v * 4 + 6); return Math.hypot(u, v) / (ragged(u, v, .46, .2, 2) * (1 + .3 * Math.pow(Math.abs(Math.sin(angle * 2.5 + .6)), 5))) + (p.id - .5) * .16; };
/** Hard stone: no hole to speak of, only a shallow star of clean facets round a white bruise. */
const SPALL: DecalPainter = {
  height(u, v) { const e = spallEdge(u, v), p = pieces(u * 4 + 1, v * 4 + 6); return (-.11 + .06 * p.id) * (1 - smooth(.85, 1.02, e)) - .06 * (1 - smooth(.03, .16, Math.hypot(u, v))); },
  paint(u, v) {
    const e = spallEdge(u, v), p = pieces(u * 4 + 1, v * 4 + 6), r = Math.hypot(u, v), bruise = 1 - smooth(.08, .34, r), pit = 1 - smooth(.07, .17, r);
    const shade = mix(mix(.66 + p.id * .2 + grit(u, v, 34) * .16 - (p.seam < .08 ? .12 : 0), .98, bruise * .7), .24, pit);
    const inside = 1 - smooth(.97, 1.05, e), powder = (1 - smooth(.35, .92, r)) * (.3 + .5 * noise(u * 8 + 3, v * 8)) * .55, scratch = rays(u, v, SPALL_RAYS, .3, i => .6 + hash(i, 21) * .3, .02) * .5;
    return inside > .5 ? [shade, shade * .99, shade * .965, inside] : [.96, .95, .92, Math.max(inside, powder, scratch) * (1 - smooth(.86, .96, r))];
  },
};
/** Tarmac: the binder scooped out black, with the pale stones in it laid bare, and crumbs left lying round it. */
const GRAVEL: DecalPainter = {
  height(u, v) {
    const r = Math.hypot(u, v) / ragged(u, v, .62, .34, 6), p = pieces(u * 7.5, v * 7.5), stone = smooth(.05, .4, p.seam);
    return -.17 * (1 - smooth(.35, 1, r)) + .07 * stone * (p.id > .4 ? 1 : .2) * (1 - smooth(.8, 1, r));
  },
  paint(u, v) {
    const r = Math.hypot(u, v) / ragged(u, v, .62, .34, 6), p = pieces(u * 7.5, v * 7.5), stone = p.id > .4 ? smooth(.12, .26, p.seam) : 0, deep = 1 - smooth(.08, .42, r);
    const shade = mix(mix(.12 + grit(u, v) * .06, .42 + p.id * .3, stone), .06, deep), inside = 1 - smooth(.93, 1.05, r);
    const crumb = p.id > .72 ? smooth(.2, .3, p.seam) * (1 - smooth(1.15, 1.5, r)) : 0, worn = (1 - smooth(1, 1.4, r)) * .3;
    return inside > .4 ? [shade, shade * .98, shade * .95, inside] : [.13, .13, .13, Math.max(inside, crumb * .9, worn) * (1 - smooth(.86, .96, Math.hypot(u, v)))];
  },
};
const chipEdge = (u: number, v: number) => { const p = pieces(u * 6 + 4, v * 6 + 2); return Math.hypot(mix(u, (p.x - 4) / 6, .6), mix(v, (p.y - 2) / 6, .6)) / ragged(u, v, .6, .26, 13); };
/** Painted steel: a clean punched hole with a bright torn lip, bare metal round it, and a rim of red primer where the coat let go. */
const CHIPPED: DecalPainter = {
  height(u, v) { const r = Math.hypot(u, v); return -.24 * (1 - smooth(.12, .22, r)) + .09 * Math.exp(-Math.pow((r - .27) / .05, 2)) - .05 * (1 - smooth(.25, .6, r)) - .02 * (1 - smooth(.96, 1.02, chipEdge(u, v))); },
  paint(u, v) {
    const r = Math.hypot(u, v), angle = Math.atan2(v, u), edge = chipEdge(u, v), hole = 1 - smooth(.17, .21, r * (1 + .1 * Math.sin(angle * 5)));
    const lip = Math.exp(-Math.pow((r - .26) / .045, 2)), brushed = .56 + .12 * Math.sin(angle * 37 + noise(u * 6, v * 6) * 5) * (1 - smooth(.3, .6, r));
    const primer = smooth(.76, .82, edge + grit(u, v, 12) * .16), steel = brushed + lip * .34;
    const inside = 1 - smooth(.99, 1.04, edge);
    return [mix(mix(steel, .4, primer), .03, hole), mix(mix(steel * 1.01, .17, primer), .03, hole), mix(mix(steel * 1.03, .12, primer), .035, hole), inside];
  },
};
/** A living trunk: a tall gouge through dark bark to the wet yellow wood, its edge torn along the grain. */
const GOUGE: DecalPainter = {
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
const DIVOT: DecalPainter = {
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
const DIMPLE: DecalPainter = {
  height(u, v) { const r = Math.hypot(u, v); return -.2 * (1 - smooth(0, .46, r)) + .09 * Math.exp(-Math.pow((r - .52) / .1, 2)); },
  paint(u, v) {
    const r = Math.hypot(u, v), angle = Math.atan2(v, u), thrown = noise(Math.cos(angle) * 6 + 3, Math.sin(angle) * 6 + 3);
    const shade = mix(.97, .58, 1 - smooth(.05, .44, r)) + grit(u, v, 36) * .08, reach = .62 + thrown * .32;
    return [shade, shade * .98, shade * .95, (1 - smooth(reach * .72, reach, r)) * .92];
  },
};
const PAINTERS: Record<DecalKind, DecalPainter> = {
  crater: CRATER, splinter: SPLINTER, dent: DENT, crack: CRACK, soil: SOIL, blood: BLOOD, flake: FLAKE, crumble: CRUMBLE, shatter: SHATTER,
  spall: SPALL, gravel: GRAVEL, chipped: CHIPPED, gouge: GOUGE, divot: DIVOT, dimple: DIMPLE,
};

function paintTile(colour: Uint8Array, normal: Uint8Array, stride: number, x0: number, y0: number, size: number, painter: DecalPainter) {
  const step = 2 / size, byte = (value: number) => Math.round(Math.max(0, Math.min(1, value)) * 255);
  // Each height once, with a rim of one more all round: the slope at a pixel is between its neighbours'.
  const wide = size + 2, heights = new Float32Array(wide * wide);
  for (let y = 0; y < wide; y++) for (let x = 0; x < wide; x++) heights[y * wide + x] = painter.height((x - .5) * step - 1, (y - .5) * step - 1);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + .5) * step - 1, v = (y + .5) * step - 1, n = (y + 1) * wide + x + 1;
    const h = heights[n], i = ((y0 + y) * stride + x0 + x) * 4;
    const dx = (heights[n + 1] - heights[n - 1]) / (2 * step), dy = (heights[n + wide] - heights[n - wide]) / (2 * step);
    const length = Math.hypot(dx, dy, 1);
    normal[i] = Math.round((-.5 * dx / length + .5) * 255);
    normal[i + 1] = Math.round((-.5 * dy / length + .5) * 255);
    normal[i + 2] = Math.round((.5 / length + .5) * 255);
    // Cavity mask gives the deeper variants stronger local occlusion too.
    normal[i + 3] = byte(painter.cavity ? painter.cavity(h) : Math.max(0, -h / .22));
    const [r, g, b, a] = painter.paint(u, v, h);
    // Belt and braces: nothing reaches the tile border, whatever the painter does.
    const border = 1 - smooth(.9, .99, Math.max(Math.abs(u), Math.abs(v)));
    colour[i] = byte(r); colour[i + 1] = byte(g); colour[i + 2] = byte(b); colour[i + 3] = byte(a * border);
  }
}
function decalTextures(colour: Uint8Array, normal: Uint8Array, size: number) {
  const texture = (bytes: Uint8Array, colourSpace: THREE.ColorSpace) => {
    const map = new THREE.DataTexture(bytes, size, size, THREE.RGBAFormat);
    map.colorSpace = colourSpace;
    map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = true; map.needsUpdate = true;
    return map;
  };
  return { map: texture(colour, THREE.SRGBColorSpace), normalMap: texture(normal, THREE.NoColorSpace) };
}
/** Procedural paired maps: colour is sRGB; the normal and cavity mask are linear data. */
export function createBulletHoleTextures(size = 128) {
  const colour = new Uint8Array(size * size * 4), normal = new Uint8Array(colour.length);
  paintTile(colour, normal, size, 0, 0, size, CRATER);
  return decalTextures(colour, normal, size);
}
/** Square tiles per side of the decal atlas; square, so the normal map's slopes stay isotropic. */
export const DECAL_ATLAS_COLUMNS = 4;
export const decalTile = (kind: DecalKind) => Math.max(0, DECAL_KINDS.indexOf(kind));
/** The marks as painted, by tile size: the same every time, and a visible pause to paint again. Only read once made. */
const painted = new Map<number, { colour: Uint8Array<ArrayBuffer>; normal: Uint8Array<ArrayBuffer> }>();
/** Every mark in one pair of maps, in `DECAL_KINDS` order, left to right then down. */
export function createDecalAtlas(tile = 128) {
  const size = tile * DECAL_ATLAS_COLUMNS, known = painted.get(tile);
  if (known) return { ...decalTextures(known.colour, known.normal, size), columns: DECAL_ATLAS_COLUMNS };
  const colour = new Uint8Array(size * size * 4), normal = new Uint8Array(colour.length);
  painted.set(tile, { colour, normal });
  for (let i = 0; i < normal.length; i += 4) { normal[i] = normal[i + 1] = 128; normal[i + 2] = 255; }
  DECAL_KINDS.forEach((kind, i) => paintTile(colour, normal, size, (i % DECAL_ATLAS_COLUMNS) * tile, Math.floor(i / DECAL_ATLAS_COLUMNS) * tile, tile, PAINTERS[kind]));
  return { ...decalTextures(colour, normal, size), columns: DECAL_ATLAS_COLUMNS };
}

/** The pool can fade each decal/puff without changing the opacity of its neighbours. */
export function withInstanceOpacity<T extends THREE.Material>(material: T): T {
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float effectOpacity; varying float vEffectOpacity;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEffectOpacity = effectOpacity;');
    shader.fragmentShader = 'varying float vEffectOpacity;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vEffectOpacity;');
  };
  material.customProgramCacheKey = () => 'impact-opacity-v1';
  return material;
}

/**
 * `columns` > 1 reads `textures` as a square atlas and picks each instance's
 * tile from its `decalTile` attribute (see `createDecalAtlas`).
 */
export function createBulletHoleMaterial(textures: ReturnType<typeof createBulletHoleTextures>, columns = 1) {
  const material = withInstanceOpacity(new THREE.MeshStandardMaterial({
    map: textures.map, normalMap: textures.normalMap, color: '#ffffff', roughness: .95, metalness: 0,
    transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  const opacityPatch = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    opacityPatch.call(material, shader, renderer);
    shader.vertexShader = 'attribute float impactDepth; varying float vImpactDepth;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvImpactDepth = impactDepth;');
    if (columns > 1) {
      shader.vertexShader = 'attribute float decalTile;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        vec2 decalCell = vec2(mod(decalTile, ${columns.toFixed(1)}), floor(decalTile / ${columns.toFixed(1)} + .001));
        vMapUv = (vMapUv + decalCell) / ${columns.toFixed(1)};
        vNormalMapUv = (vNormalMapUv + decalCell) / ${columns.toFixed(1)};`);
    }
    shader.fragmentShader = 'varying float vImpactDepth;\n' + shader.fragmentShader;
    // Stock lighting, tangent basis and shadows, with per-instance normal strength.
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>',
      THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * vImpactDepth;'));
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float cavity = texture2D(normalMap, vNormalMapUv).a;
      diffuseColor.rgb *= mix(1.0, 1.0 / (1.0 + vImpactDepth * .55), cavity);`);
  };
  material.customProgramCacheKey = () => `impact-crater-v2-${columns}`;
  return material;
}
