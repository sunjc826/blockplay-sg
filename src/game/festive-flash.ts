import type { FlareShape } from './fps-effect-styles';

/**
 * The picture a Christmas skin's muzzle flash makes, as raw bytes: like the rest of the effects it needs no DOM.
 * Coordinates run -1..1 with y up. Each shape says what colour a point is and how solid, from distances to a few lines.
 */
type Paint = readonly [r: number, g: number, b: number, a: number];
const clamp = (x: number) => Math.max(0, Math.min(1, x));
/** 1 inside, 0 outside, with an edge `soft` wide. */
const inside = (distance: number, soft = .025) => clamp(.5 - distance / soft);
const segment = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => {
  const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return Math.hypot(x - ax - dx * t, y - ay - dy * t);
};
const mix = (a: readonly number[], b: readonly number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const over = (rgb: readonly number[], a: number): Paint => [rgb[0], rgb[1], rgb[2], clamp(a)];
const WHITE = [255, 255, 255], ICE = [150, 214, 255], RED = [226, 28, 44], GOLD = [255, 190, 60], PALE = [255, 240, 190];

const SHAPES: Record<FlareShape, (x: number, y: number) => Paint> = {
  snowflake(x, y) {
    // Fold the six arms onto one lying along +x.
    const r = Math.hypot(x, y), step = Math.PI / 3, turn = Math.atan2(y, x), a = turn - Math.round(turn / step) * step, u = Math.cos(a) * r, v = Math.abs(Math.sin(a) * r);
    const d = Math.min(segment(u, v, 0, 0, .88, 0), segment(u, v, .34, 0, .5, .19), segment(u, v, .58, 0, .74, .19));
    const line = inside(d - .038), halo = Math.exp(-d * d * 160) * .55 * clamp((1 - r) * 6);
    return over(mix(ICE, WHITE, line), Math.max(line, halo));
  },
  peppermint(x, y) {
    const r = Math.hypot(x, y), swirl = Math.sin(Math.atan2(y, x) * 6 + r * 4.2), red = clamp(.5 + swirl * 7);
    const rim = inside(Math.abs(r - .8) - .035);
    return over(mix(mix(WHITE, RED, red), WHITE, rim), inside(r - .84));
  },
  bow(x, y) {
    const u = Math.abs(x);
    // A loop is a teardrop leaning up from the knot; a tail falls away below with a notched end.
    const lx = u * .94 + (y - .08) * .34, ly = -u * .34 + (y - .08) * .94, along = clamp(lx / .88), half = .36 * Math.sqrt(along) * Math.sqrt(1 - along) * 1.5;
    const loop = lx > 0 && lx < .88 ? Math.abs(ly) - half : 1, hole = Math.hypot((lx - .5) / 1.9, ly) - .07;
    const tx = u - .1 - (-y) * .42, tail = y < 0 ? Math.max(Math.abs(tx) - .1 - .05 * -y, -y - .82 + .14 * (1 - Math.min(1, Math.abs(tx) / .13))) : 1;
    const knot = Math.hypot(x / 1.05, (y - .02)) - .15, body = Math.max(inside(loop), inside(tail), inside(knot));
    const shade = Math.max(inside(hole, .05) * (1 - inside(knot)), inside(Math.abs(knot) - .012) * .8);
    return over(mix(mix(GOLD, PALE, clamp(.35 + y * .8)), [176, 92, 12], shade * .85), body);
  },
  coin(x, y) {
    const r = Math.hypot(x, y), hole = Math.max(Math.abs(x), Math.abs(y)) - .2, body = Math.min(inside(r - .84), 1 - inside(hole)), rim = Math.max(inside(Math.abs(r - .72) - .035), inside(Math.abs(hole - .05) - .03));
    return over(mix(mix(GOLD, PALE, clamp(.45 + (x + y) * .5)), [168, 96, 10], rim * .8), body);
  },
  orange(x, y) {
    // A slice: ten segments in a pale pith, inside the peel.
    const r = Math.hypot(x, y), step = Math.PI / 5, turn = Math.atan2(y, x), a = turn - Math.round(turn / step) * step, seam = Math.abs(Math.abs(a) - step / 2) * r, flesh = Math.min(inside(r - .68), inside(.09 - r), clamp((seam - .025) * 40));
    return over(mix(mix([255, 122, 12], [255, 226, 170], inside(r - .76)), [255, 160 - r * 40, 34], flesh), inside(r - .86));
  },
  tart(x, y) {
    // A round of pastry with a crimped edge, jam in the middle and a cross of pastry on it.
    const r = Math.hypot(x, y), edge = .8 + .05 * Math.cos(Math.atan2(y, x) * 14), jam = inside(r - .52), cross = Math.max(inside(Math.abs(x + y) - .13), inside(Math.abs(x - y) - .13)) * jam;
    const pastry = mix([222, 160, 74], [255, 220, 142], clamp(.5 + y * .6)); return over(mix(mix(pastry, [214, 112, 14], jam), [255, 212, 128], cross), inside(r - edge));
  },
  paper(x, y) {
    // A torn scrap of red wrapper, paler on its torn side.
    const edge = Math.max(Math.abs(x) - .56 - .09 * Math.sin(y * 9), Math.abs(y) - .74 - .1 * Math.sin(x * 11 + 1)); return over(mix(RED, [255, 176, 150], clamp((x + .16 * Math.sin(y * 7) - .28) * 5)), inside(edge));
  },
  star(x, y) {
    // A tall four-pointed star, a small one turned between its points, and a ring of bulbs.
    const point = (u: number, v: number, long: number) => Math.pow(Math.abs(u), .5) + Math.pow(Math.abs(v), .5) - Math.sqrt(long);
    const big = inside(point(x, y, .96), .1), c = Math.SQRT1_2, small = inside(point((x + y) * c, (x - y) * c, .5), .1), r = Math.hypot(x, y);
    const step = Math.PI / 6, turn = Math.atan2(y, x) - step / 2, a = turn - Math.round(turn / step) * step, bulb = Math.hypot(Math.cos(a) * r - .66, Math.sin(a) * r);
    const lit = inside(bulb - .045), halo = Math.max(Math.exp(-bulb * bulb * 130) * .6, Math.exp(-r * r * 9) * .6);
    return over(mix(GOLD, [255, 252, 238], Math.max(big, small * .7, lit * .7)), Math.max(big, small, lit, halo * clamp((1 - r) * 6)));
  },
};
export function flashPixels(shape: FlareShape, size = 128) {
  const data = new Uint8Array(size * size * 4), at = SHAPES[shape];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [r, g, b, a] = at((x + .5) / size * 2 - 1, (y + .5) / size * 2 - 1), i = (y * size + x) * 4;
    data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = a * 255;
  }
  return data;
}
