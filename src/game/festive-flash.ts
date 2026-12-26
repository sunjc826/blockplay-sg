import type { FlareShape } from './fps-effect-styles';

/**
 * The picture a festive skin's muzzle flash makes, as raw bytes: like the rest of the effects it needs no DOM.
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

/** The paisley's middle line, and how thick it is at each point. */
const COMMA = [[-.1, -.32, .52], [-.24, .06, .4], [-.26, .36, .29], [-.14, .6, .2], [.06, .74, .13], [.27, .74, .085], [.42, .62, .05], [.45, .48, .02]] as const;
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
  ketupat(x, y) {
    // A plaited case on its corner, with its two loose ends.
    const u = x + y - .16, v = x - y + .16, box = Math.max(Math.abs(u), Math.abs(v)) - .72, step = .36, i = Math.floor(u / step), j = Math.floor(v / step), fu = u / step - i - .5, fv = v / step - j - .5, seam = inside(.42 - Math.max(Math.abs(fu), Math.abs(fv)), .1);
    const ends = Math.min(segment(Math.abs(x), y, .02, -.5, .24, -.9) - .055, 1), body = inside(box), tone = (i + j) % 2 ? [120, 176, 44] : [236, 226, 120];
    return over(mix(mix(tone, [44, 84, 20], seam * .7), [206, 214, 96], 1 - body), Math.max(body, inside(ends)));
  },
  lapis(x, y) {
    // A slice of layer cake.
    const layers = [[226, 48, 110], [250, 240, 226], [52, 160, 86], [250, 184, 52]], at = (y + .66) / 1.32 * 6, n = Math.max(0, Math.min(5, Math.floor(at))), f = at - n;
    return over(mix(layers[n % 4], WHITE, clamp(.3 - Math.abs(f - .8) * 1.6)), inside(Math.max(Math.abs(x + y * .12) - .74, Math.abs(y) - .66)));
  },
  songket(x, y) {
    // The eight-petalled flower of the cloth, in gold thread.
    const r = Math.hypot(x, y), turn = Math.atan2(y, x), petal = .5 + .34 * Math.cos(turn * 8), body = inside(Math.max(r - petal, .2 - r), .05), eye = inside(r - .13), rib = Math.abs(Math.sin((x + y) * 26));
    return over(mix(GOLD, PALE, Math.max(eye, .25 + rib * .5)), Math.max(body, eye, Math.exp(-r * r * 7) * .45 * clamp((1 - r) * 6)));
  },
  flame(x, y) {
    // An oil lamp's flame, white at the wick.
    const v = (y + .8) / 1.62, half = v > 0 && v < 1 ? .4 * Math.sqrt(v) * (1 - v) * 2.1 : 0, edge = half ? Math.abs(x + .06 * Math.sin(y * 4)) - half : Math.hypot(x, y + (v < .5 ? .8 : -.82)), body = inside(edge, .07), heart = inside(Math.hypot(x / .55, (y + .36) / 1.3) - .3, .3);
    return over(mix(mix([255, 112, 22], [255, 196, 70], clamp(-edge * 7)), [255, 250, 226], heart), Math.max(body, Math.exp(-(Math.max(0, edge) ** 2) * 70) * .4 * clamp((1 - Math.hypot(x, y)) * 5)));
  },
  shell(x, y) {
    // A shell just opened: streaks from a white heart, each with a spark at its end.
    const r = Math.hypot(x, y), step = Math.PI / 6, turn = Math.atan2(y, x), n = Math.round(turn / step), a = turn - n * step, reach = n % 2 ? .62 : .84, across = Math.abs(Math.sin(a)) * r, along = Math.cos(a) * r;
    const streak = inside(Math.max(across - .012 - .03 * along, along - reach, .16 - along), .05), spark = inside(Math.hypot(along - reach, across) - .085, .05), heart = Math.exp(-r * r * 18);
    return over(mix(mix([255, 70, 58], GOLD, n % 2 ? .9 : clamp(r * 1.1 - .2)), [255, 252, 240], Math.max(spark, heart)), Math.max(streak * .95, spark, heart, Math.exp(-r * r * 7) * .4 * clamp((1 - r) * 6)));
  },
  mosaic(x, y) {
    // One scale of the dragon: small square tiles in rings, set by hand.
    const cell = .23, i = Math.round(x / cell), j = Math.round(y / cell), far = Math.hypot(i, j), grout = inside(Math.max(Math.abs(x - i * cell), Math.abs(y - j * cell)) - .098, .03), tone = far < .8 ? [246, 236, 212] : far < 1.8 ? [38, 122, 130] : far < 2.9 ? [226, 88, 30] : [246, 190, 66];
    return over(mix([92, 70, 56], tone, grout), far < 3.7 ? inside(Math.max(Math.abs(x - i * cell), Math.abs(y - j * cell)) - .13, .03) : 0);
  },
  vanda(x, y) {
    // Miss Joaquim: three narrow petals behind, two broad ones, and the lip.
    const petal = (angle: number, long: number, wide: number) => { const u = x * Math.cos(angle) - y * Math.sin(angle), v = x * Math.sin(angle) + y * Math.cos(angle); return Math.hypot(u / wide, (v - long / 2) / (long / 2)) - 1; };
    const back = Math.min(petal(0, .88, .21), petal(2.2, .86, .21), petal(-2.2, .86, .21)), front = Math.min(petal(1.05, .9, .32), petal(-1.05, .9, .32)), lip = petal(Math.PI, .62, .24), eye = Math.hypot(x, y + .12) - .1;
    return over(mix(mix(mix([242, 200, 238], [222, 140, 216], inside(front, .12)), [160, 34, 142], inside(lip, .12)), [255, 172, 52], inside(eye, .05)), Math.max(inside(back, .12), inside(front, .12), inside(lip, .12)));
  },
  washing(x, y) {
    // A shirt off the bamboo pole, red with a white band.
    const u = Math.abs(x), body = Math.max(u - .42, Math.abs(y + .1) - .68), sleeve = Math.max(Math.abs((u - .58) * .8 + (y - .36) * .6) - .24, Math.abs((u - .58) * -.6 + (y - .36) * .8) - .2), neck = .2 - Math.hypot(x, y - .62), shape = Math.max(Math.min(body, sleeve), neck);
    return over(mix(mix([214, 44, 52], WHITE, inside(Math.abs(y + .12) - .12)), [120, 16, 28], clamp(1 + shape * 14) * .6), inside(shape));
  },
  coil(x, y) {
    // A murukku: one ridged string of dough wound round itself.
    const r = Math.hypot(x, y), a = Math.atan2(y, x) / (Math.PI * 2), gap = .235, turn = r / gap - a, off = (turn - Math.round(turn)) * gap, wound = a + Math.round(turn), body = Math.max(Math.abs(off) - .098, r - .86, wound > 3.3 ? 1 : -1), ridge = Math.abs(Math.sin(wound * 58 / Math.max(.5, wound)));
    return over(mix(mix([170, 84, 20], [246, 178, 84], clamp(1.15 - Math.abs(off) * 11)), [255, 226, 160], ridge * .45 * inside(Math.abs(off) - .05)), Math.max(inside(body, .04), inside(r - .12)));
  },
  marigold(x, y) {
    // A flower head: rings of ruffled petals, each paler at its tip.
    const r = Math.hypot(x, y), turn = Math.atan2(y, x), edge = .78 + .06 * Math.cos(turn * 13), ring = Math.floor(r / .2), f = r / .2 - ring, ruffle = .5 + .5 * Math.cos(turn * (13 - ring) + ring * 1.7);
    return over(mix(mix([196, 62, 4], [255, 142, 20], clamp(f * 1.3 * (.5 + ruffle * .6))), [255, 214, 84], clamp((f - .6) * 2.4) * ruffle), inside(r - edge));
  },
  paisley(x, y) {
    // A gold paisley with a pink heart: a round foot, narrowing to a tip that curls right over.
    let edge = 1; for (let i = 1; i < COMMA.length; i++) { const [ax, ay, ar] = COMMA[i - 1], [bx, by, br] = COMMA[i], dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); edge = Math.min(edge, Math.hypot(x - ax - dx * t, y - ay - dy * t) - ar - (br - ar) * t); }
    const seed = Math.hypot(x + .1, y + .32), line = Math.abs(edge + .13) - .026;
    return over(mix(mix(mix(mix(GOLD, PALE, clamp(.3 + y * .5)), [170, 88, 10], inside(line) * .75), [232, 34, 126], inside(seed - .2)), PALE, inside(seed - .08)), inside(edge));
  },
  feather(x, y) {
    // A peacock's feather, eye up.
    const v = (y + .92) / 1.84, half = v > 0 && v < 1 ? .46 * Math.sqrt(Math.sin(Math.PI * v ** 1.5)) : 0, barb = .05 * Math.abs(Math.sin((y - Math.abs(x) * .8) * 17)), edge = half ? Math.abs(x) - half + barb : 1, e = Math.hypot(x / .9, y - .3);
    let c = mix([20, 120, 84], [120, 200, 80], clamp(.5 + .5 * Math.sin((y - Math.abs(x) * .8) * 34))); c = mix(c, [240, 178, 50], inside(e - .33)); c = mix(c, [40, 208, 216], inside(e - .24)); c = mix(c, [36, 52, 190], inside(Math.hypot(x, y - .27) - .14));
    return over(mix(c, [226, 240, 190], inside(Math.abs(x) - .02) * (y < -.05 ? 1 : 0)), Math.max(inside(edge), inside(Math.max(Math.abs(x) - .03, Math.abs(y + .4) - .5))));
  },
  grin(x, y) {
    // A carved pumpkin, lit from inside.
    const r = Math.hypot(x / 1.08, (y + .08) / .86) - .84, tri = (u: number, v: number) => Math.max(Math.abs(u) * .87 + v * .5, -v), eyes = tri(Math.abs(x) - .34, y - .12) - .13, bow = y + .3 - x * x * .5, tooth = .24 - .13 * (((x * 3.1 + 10.25) % 1) > .5 ? 1 : 0), mouth = Math.max(bow - .02, -bow - tooth, Math.abs(x) - .62), stem = Math.max(Math.abs(x - .06 - (y - .8) * .3) - .1, .66 - y, y - .95);
    const skin = mix([188, 70, 6], [255, 140, 26], clamp(.35 + .65 * Math.abs(Math.sin(Math.atan2(x, 1.1 - y * .2) * 6)))); return over(mix(r < .02 ? mix(skin, [255, 236, 130], inside(Math.min(eyes, mouth))) : [92, 132, 40], [255, 236, 130], inside(Math.min(eyes, mouth))), Math.max(inside(r), inside(stem)));
  },
  skull(x, y) {
    const head = Math.hypot(x / .74, (y - .16) / .68) - 1, jaw = Math.max(Math.abs(x) - .42, y + .1, -.82 - y), eye = Math.hypot((Math.abs(x) - .3) / .2, (y - .08) / .22) - 1, nose = Math.max(Math.abs(x) * 1.7 + y + .2 - .12, -.36 - y), teeth = y < -.48 && y > -.78 && Math.abs(((x * 6) % 1 + 1) % 1 - .5) > .4 ? 1 : 0;
    return over(mix(mix(mix([206, 198, 160], [255, 252, 232], clamp(.6 + y * .5 - x * .3)), [20, 34, 24], Math.max(inside(eye * .2), inside(nose), teeth * .8)), [130, 255, 160], inside(Math.hypot(Math.abs(x) - .3, y - .06) - .07)), Math.max(inside(head * .7), inside(jaw)));
  },
  bat(x, y) {
    const a = Math.abs(x), top = a < .1 ? .3 : a < .2 ? .3 + (.2 - a) * 1.6 : .12 + .3 * Math.sin(Math.min(1, (a - .2) / .7) * Math.PI * .72), low = -.36 + .5 * a - .13 * Math.abs(Math.sin(a * 9.4)), edge = Math.max(y - top, low - y, a - .9), eye = Math.hypot(a - .07, y - .14) - .035;
    return over(mix(mix([92, 40, 190], [176, 120, 255], inside(-edge - .07, .05) < .5 ? 1 : 0), [255, 196, 60], inside(eye)), inside(edge));
  },
  petal(x, y) {
    // One petal of frangipani: white, with yellow running up from its foot.
    const v = (y + .84) / 1.68, half = v > 0 && v < 1 ? .5 * Math.sin(Math.PI * v ** 1.35) ** .7 : 0, edge = half ? Math.abs(x - .12 * Math.sin(v * 3)) - half : 1; return over(mix(mix(WHITE, [255, 196, 46], clamp(1.15 - v * 2)), [214, 206, 190], clamp((edge + .16) * 3) * .5), inside(edge));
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
