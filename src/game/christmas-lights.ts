import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LIGHT_BLENDING } from './light-blending';
import type { KerbedStreets } from './kerbed-streets';
import type { StreetLamp } from './world-night-lights';
import { insideFootprint, type Obstacle } from './region-collision';
import { planPath, type PlanPoint } from './level-plan';
import { ORCHARD_BOULEVARD } from './orchard-layout';
import { letteringTexture } from './scene-kit';

/**
 * Each district's own Christmas (docs/WORLD-EVENTS.md). Orchard Road's follows photographs of its 2026 light-up: vines
 * and four-pointed stars strung across the road, a tree of light on each post, fairy lights round the rain trees, and
 * a gold arch at the ION end. The others are smaller and are not copies of anything: a big tree of light on open ground,
 * garlands of bulbs over a street or two, and in the estates what residents put up themselves at the foot of a block.
 * Nothing here has a collider, so whatever stands within reach of a player is open wire and light that can be seen
 * through, or too low to crouch behind, and nobody takes it for somewhere to hide.
 */
export interface ChristmasStreet {
  /** The street: its line, or its name among the district's kerbed streets. */
  street: readonly PlanPoint[] | string;
  /** Orchard's vines, or a plain garland of bulbs with stars hung from it, post to post. */
  hang?: 'vines' | 'garland';
  /** How far apart, how far each post stands from the middle (a garland's: just behind the kerb), how high the strings hang, and how tall the posts under them are. */
  every: number; half?: number; height: number; post?: number;
  /** Metres along the street where the strings start and stop. */
  from: number; to: number;
  colors?: Palette;
  /** Trees this near the street wear fairy lights up to this height. */
  trees?: { within: number; height: number };
  arch?: { at: number; half: number; height: number; words: string };
}
export interface ChristmasLayout {
  streets?: readonly ChristmasStreet[];
  /** Big trees of light on open ground. */
  bigTrees?: readonly { x: number; z: number; height: number; colors?: Palette }[];
  /** Residents' own decorations under a block: the middle, which way they run, how long, and how high they are tied. */
  decks?: readonly { x: number; z: number; along: number; length: number; ceiling: number }[];
}
type Palette = readonly string[];
const GOLDEN: Palette = ['#ffc457', '#fff4dc'], FROST: Palette = ['#8fc8ff', '#eef8ff'], FESTIVE: Palette = ['#ff5647', '#ffc457', '#4fd67c'], CANDY: Palette = ['#ff5647', '#fff4dc'], LAGOON: Palette = ['#4fe0c8', '#fff4dc', '#ffb347'];
const X = 0, Z = Math.PI / 2;
export const CHRISTMAS_LAYOUTS: Readonly<Record<string, ChristmasLayout>> = {
  orchard: { streets: [{ street: planPath({ path: ORCHARD_BOULEVARD }), hang: 'vines', every: 14, half: 9.1, height: 7.4, post: 3.3, from: 60, to: 540, trees: { within: 16, height: 5.2 },
    arch: { at: 116, half: 10.6, height: 8.4, words: 'ORCHARD ROAD' } }], bigTrees: [{ x: 64, z: 27, height: 12 }] },
  // The city: a big tree at the landmark, and a street of garlands.
  'marina-bay': { streets: [{ street: 'bayfront-avenue', every: 20, height: 6.6, from: 14, to: 214, colors: FROST }], bigTrees: [{ x: 17.5, z: 44.5, height: 13, colors: FROST }, { x: 46.7, z: 139.3, height: 8, colors: FROST }] },
  'raffles-place': { streets: [{ street: 'telok-ayer', every: 18, height: 6.4, from: 20, to: 270, colors: GOLDEN }], bigTrees: [{ x: 5, z: -20, height: 10 }] },
  harbourfront: { streets: [{ street: 'harbourfront-avenue', every: 18, height: 6.4, from: 12, to: 175, colors: LAGOON }], bigTrees: [{ x: 91, z: 121, height: 12, colors: LAGOON }] },
  changi: { streets: [{ street: 'changi-village-road', every: 11, height: 6.2, from: 10, to: 120, colors: FESTIVE }], bigTrees: [{ x: -72.5, z: 13.7, height: 9, colors: FROST }] },
  sentosa: { streets: [{ street: 'siloso-beach-walk', every: 20, height: 6, from: 14, to: 260, colors: LAGOON }], bigTrees: [{ x: 24, z: -164, height: 12, colors: CANDY }] },
  // The old town: garlands along the shops.
  chinatown: { streets: [{ street: 'club-st', every: 15, height: 6, from: 10, to: 144, colors: GOLDEN }], bigTrees: [{ x: 225, z: -40, height: 6 }] },
  'kampong-glam': { streets: [{ street: 'victoria', every: 20, height: 6.4, from: 300, to: 505, colors: GOLDEN }], bigTrees: [{ x: 223, z: -44, height: 9 }] },
  'little-india': { streets: [{ street: 'jalan-besar', every: 20, height: 6.4, from: 120, to: 350, colors: FESTIVE }], bigTrees: [{ x: 155, z: 112, height: 7, colors: FESTIVE }] },
  geylang: { streets: [{ street: 'paya-lebar', every: 20, height: 6.4, from: 20, to: 200, colors: GOLDEN }], bigTrees: [{ x: 178.5, z: -145.7, height: 7 }] },
  'katong-joo-chiat': { streets: [{ street: 'east-coast', every: 20, height: 6.4, from: 170, to: 440, colors: FESTIVE }], bigTrees: [{ x: 68, z: 160, height: 6, colors: FESTIVE }, { x: 126, z: 177, height: 5 }] },
  'upper-thomson': { streets: [{ street: 'upper-thomson-road', every: 20, height: 6.4, from: 150, to: 330, colors: CANDY }], bigTrees: [{ x: 50, z: -46.9, height: 8, colors: CANDY }] },
  'botanic-gardens': { bigTrees: [{ x: 34.3, z: 243.5, height: 8 }, { x: 6, z: 103, height: 6 }] },
  // The estates: a tree at the town centre, and what residents put up under their blocks.
  queenstown: { bigTrees: [{ x: 4.3, z: 43.5, height: 6, colors: FESTIVE }], decks: [{ x: -69, z: -42, along: Z, length: 8, ceiling: 3.14 }, { x: 57, z: 105, along: Z, length: 8, ceiling: 2.94 }] },
  'toa-payoh': { bigTrees: [{ x: -116, z: -148.5, height: 8, colors: CANDY }], decks: [{ x: 14, z: 113, along: Z, length: 8, ceiling: 3.4 }, { x: 89, z: -187, along: X, length: 8, ceiling: 3.4 }] },
  bishan: { bigTrees: [{ x: 29.3, z: 56.5, height: 8, colors: FROST }], decks: [{ x: -217, z: -148, along: Z, length: 8, ceiling: 3.4 }, { x: -160, z: 41, along: X, length: 8, ceiling: 3.4 }, { x: 44, z: -133, along: Z, length: 8, ceiling: 3.4 }] },
  yishun: { bigTrees: [{ x: -65, z: -70, height: 10, colors: FESTIVE }], decks: [{ x: -150, z: -104, along: X, length: 8, ceiling: 3.2 }] },
  tampines: { bigTrees: [{ x: 59.3, z: 10.5, height: 10, colors: CANDY }], decks: [{ x: -207, z: -42, along: Z, length: 8, ceiling: 3.3 }, { x: 177, z: -33, along: Z, length: 8, ceiling: 3.3 }, { x: -81, z: 138, along: Z, length: 8, ceiling: 3.3 }] },
  woodlands: { bigTrees: [{ x: -16.3, z: 75.5, height: 10, colors: FROST }], decks: [{ x: -120, z: -55, along: Z, length: 8, ceiling: 3.4 }, { x: 18, z: 149, along: Z, length: 8, ceiling: 3.4 }, { x: -123, z: 137, along: X, length: 8, ceiling: 3.4 }] },
  punggol: { bigTrees: [{ x: 12.7, z: -34, height: 9, colors: LAGOON }], decks: [{ x: -244, z: 84, along: X, length: 8, ceiling: 3.4 }, { x: -220, z: 111, along: X, length: 8, ceiling: 3.4 }, { x: -175, z: -69, along: X, length: 8, ceiling: 3.4 }] },
  'jurong-lake': { bigTrees: [{ x: 101, z: -82, height: 10, colors: FROST }], decks: [{ x: -256, z: 24, along: X, length: 8, ceiling: 3.4 }, { x: 149, z: 174, along: Z, length: 8, ceiling: 3.4 }, { x: -148, z: -189, along: Z, length: 8, ceiling: 3.4 }] },
  // Where there is hardly anybody to put one up: one small tree.
  tuas: { bigTrees: [{ x: -102, z: -110, height: 4, colors: FESTIVE }] },
  'bukit-timah': { bigTrees: [{ x: -29.5, z: 61.7, height: 5, colors: FESTIVE }] },
  'pulau-ubin': { bigTrees: [{ x: -75, z: 138, height: 3.5, colors: FESTIVE }] },
};

const WARM = '#ffe2ae', GOLD = '#ffc457', PALE = '#fff4dc', ROSE = '#ffb59a';
export type Glow = { x: number; y: number; z: number; size: number; color: string };

/** Lines of light as thin square tubes, gathered into one coloured piece, with the soft glows that go with them. */
export function strokes() {
  const parts: THREE.BufferGeometry[] = [], glows: Glow[] = [];
  const paint = (geometry: THREE.BufferGeometry, color: string) => {
    const c = new THREE.Color(color), n = geometry.getAttribute('position').count, colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
    geometry.deleteAttribute('uv'); geometry.deleteAttribute('normal'); geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3)); parts.push(geometry.index ? geometry.toNonIndexed() : geometry);
  };
  return {
    glows, paint,
    line(points: readonly (readonly [number, number, number])[], radius: number, color: string, smooth = true) {
      const at = points.map(p => new THREE.Vector3(...p));
      if (smooth) paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(at), Math.max(4, (points.length - 1) * 3), radius, 3), color);
      else for (let i = 1; i < at.length; i++) paint(new THREE.TubeGeometry(new THREE.LineCurve3(at[i - 1], at[i]), 1, radius, 3), color);
    },
    /** A flat four-pointed star facing along z. */
    star(x: number, y: number, z: number, size: number, color = PALE) {
      const shape = new THREE.Shape();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? size * .2 : i % 4 ? size * .72 : size, px = Math.sin(a) * r, py = Math.cos(a) * r; if (i) shape.lineTo(px, py); else shape.moveTo(px, py); }
      paint(new THREE.ExtrudeGeometry(shape, { depth: .06, bevelEnabled: false }).translate(x, y, z - .03), color);
      glows.push({ x, y, z, size: size * 2.6, color: WARM });
    },
    leaf(x: number, y: number, z: number, angle: number, size: number, color: string) {
      paint(new THREE.SphereGeometry(1, 6, 4).scale(size * .42, size, size * .3).rotateZ(angle).translate(x, y, z), color);
      glows.push({ x, y, z, size: size * 3, color });
    },
    geometry() { const merged = mergeGeometries(parts, false)!; parts.forEach(p => p.dispose()); return merged; },
  };
}

/** One string across the road, hung on a wire in the gap the rain trees leave: a star in the middle and a curling vine out to each side. */
function streetString(half: number) {
  const s = strokes();
  s.line([[-half, 1.5, 0], [-half * .5, 1.12, 0], [0, 1, 0], [half * .5, 1.12, 0], [half, 1.5, 0]], .012, '#6b6250');
  for (const side of [-1, 1]) {
    const p = (x: number, y: number) => [side * x, y, 0] as const;
    s.line([p(1.15, -.75), p(1.7, -.05), p(2.6, .4), p(3.5, .25), p(4.3, -.05), p(5.1, .05), p(5.8, .4)], .04, PALE);
    s.line([p(3.2, .33), p(4, .75), p(4.4, 1.3), p(4.1, 1.75), p(3.6, 1.7), p(3.5, 1.35)], .035, PALE);
    s.line([p(1.6, -.12), p(1.95, .6), p(1.8, 1.15)], .03, PALE);
    for (const [x, y, a, c] of [[1.1, -.86, .6, ROSE], [1.76, 1.28, .1, GOLD], [2.1, .5, -.9, ROSE], [2.75, .14, 2.4, GOLD], [2.95, .62, -.6, PALE], [3.46, 1.22, 2.9, ROSE], [4.3, 1.82, -.8, GOLD], [4.55, .18, -.5, ROSE], [4.75, -.24, 2.3, GOLD], [5.4, .5, -.8, ROSE]] as const) s.leaf(side * x, y, 0, side * a, .17, c);
    s.star(side * 2.75, 1.5, 0, .48); s.star(side * 5.3, 1.2, 0, .32);
  }
  s.star(0, .3, 0, 1.15);
  return s;
}

/** A garland from post to post: a string of bulbs, and three stars and two flakes hung from it. */
function garland(half: number, colors: Palette) {
  const s = strokes(), sag = (x: number) => -.75 * (1 - (x / half) ** 2);
  s.line([-1, -.5, 0, .5, 1].map(f => [f * half, sag(f * half), 0] as const), .012, '#5d574c');
  const bulbs = Math.round(half * 2 / .55); for (let i = 1; i < bulbs; i++) { const x = (i / bulbs * 2 - 1) * half; s.leaf(x, sag(x) - .1, 0, 0, .075, colors[i % colors.length]); }
  for (const [f, drop, size] of [[0, .85, .62], [-.56, .6, .36], [.56, .6, .36]] as const) { const x = f * half, y = sag(x) - drop; s.line([[x, sag(x), 0], [x, y + size * .9, 0]], .008, '#5d574c', false); s.star(x, y, 0, size); }
  for (const side of [-1, 1]) {
    const x = side * half * .28, y = sag(x) - .62; s.line([[x, sag(x), 0], [x, y, 0]], .008, '#5d574c', false); s.glows.push({ x, y, z: 0, size: .9, color: colors[0] });
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, c = Math.cos(a), d = Math.sin(a); s.line([[x, y, 0], [x + c * .34, y + d * .34, 0]], .018, colors.at(-1)!, false); for (const t of [-.5, .5]) s.line([[x + c * .2, y + d * .2, 0], [x + c * .2 + Math.cos(a + t) * .12, y + d * .2 + Math.sin(a + t) * .12, 0]], .014, colors.at(-1)!, false); }
  }
  return s;
}

/** What residents put up under a block, along x: paper chains and stars tied to the ceiling, coloured bulbs, a thin tree and a few small parcels. */
function homemade(length: number, ceiling: number) {
  const paper = strokes(), lit = strokes(), half = length / 2, PAPER = ['#d8433a', '#2f8f4e', '#e8b53c', '#f3ead8'], top = ceiling - .08;
  for (const z of [-1.2, 1.2]) for (let swag = 0; swag < 3; swag++) {
    const at = (t: number) => [-half + (swag + t) * length / 3, top - .42 * 4 * t * (1 - t), z] as const, links = 15;
    for (let i = 0; i < links; i++) paper.line([at(i / links), at((i + .86) / links)], .045, PAPER[(i + swag) % 4], false);
  }
  for (let i = 0; i < 9; i++) {
    const x = -half + (i + .5) * length / 9, z = (i % 3 - 1) * .75, y = top - .4 - (i * 7 % 4) * .1; paper.line([[x, top, z], [x, y + .15, z]], .005, '#cfc8ba', false);
    const shape = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, r = k % 2 ? .08 : .19; if (k) shape.lineTo(Math.sin(a) * r, Math.cos(a) * r); else shape.moveTo(0, r); }
    paper.paint(new THREE.ExtrudeGeometry(shape, { depth: .012, bevelEnabled: false }).rotateY(i * 1.1).translate(x, y, z), PAPER[(i * 3 + 2) % 4]);
  }
  for (const z of [-1.5, 1.5]) for (let i = 0; i < length * 3; i++) lit.leaf(-half + i / 3, top - .05 - .05 * (i % 2), z, 0, .035, ['#ff5647', '#ffc457', '#4fd67c', '#6fb4ff'][i % 4]);
  wireTree(lit, half - .7, 0, 0, 1.9, 1.15, 8, .012, 70, ['#3fae62', '#2f8f4e'], ['#ff5647', '#ffc457', '#6fb4ff']);
  for (const [dx, dz, w, c, ribbon] of [[-.85, .35, .3, 0, 3], [-.75, -.4, .24, 2, 0], [-1.2, 0, .2, 1, 2]] as const) {
    const h = w * .7, x = half - .7 + dx; paper.paint(new THREE.BoxGeometry(w, h, w).translate(x, h / 2, dz), PAPER[c]);
    for (const [a, b] of [[w + .01, .04], [.04, w + .01]]) paper.paint(new THREE.BoxGeometry(a, h + .01, b).translate(x, h / 2, dz), PAPER[ribbon]);
  }
  return { paper, lit };
}

/** A tree of light in outline: tiers with turned-up tips, drawn on planes that cross up its middle. */
function wireTree(s: ReturnType<typeof strokes>, x: number, y: number, z: number, height: number, width: number, planes: number, radius: number, beads = 0, colors: Palette = GOLDEN, bulbs: Palette = [...colors, colors[0]]) {
  const outline: [number, number][] = [[.02, 1]];
  // Each tier sweeps out and turns up at its tip, then steps back in under it to where the next begins.
  for (const [top, bottom, reach, inner] of [[1, .67, .5, .02], [.67, .34, .76, .26], [.34, 0, 1, .42]] as const) { for (const f of [.35, .65, .88]) outline.push([inner + (reach - inner) * f ** 1.35, top - (top - bottom) * f]); outline.push([reach, bottom + .035], [reach * .86, bottom], [bottom ? reach * .4 : .1, bottom + .012]); }
  for (let i = 0; i < planes; i++) {
    const a = i * Math.PI * 2 / planes, at = ([r, h]: [number, number]) => [x + Math.cos(a) * r * width / 2, y + Math.max(0, h) * height, z + Math.sin(a) * r * width / 2] as const;
    s.line(outline.map(at), radius, colors[i % colors.length], false);
  }
  // Small bulbs all over it, spread by the golden angle so that they fall in no rows.
  for (let k = 0; k < beads; k++) { const h = 1 - Math.sqrt((k + .5) / beads), tier = h > .67 ? [1, .67, .5, .02] : h > .34 ? [.67, .34, .76, .26] : [.34, 0, 1, .42], f = (tier[0] - h) / (tier[0] - tier[1]), r = tier[3] + (tier[2] - tier[3]) * f ** 1.35, a = k * 2.399963; s.glows.push({ x: x + Math.cos(a) * r * width / 2, y: y + h * height, z: z + Math.sin(a) * r * width / 2, size: .2 + height * .018, color: bulbs[k % bulbs.length] }); }
  for (const [h, r] of [[.03, 1], [.375, .76], [.705, .5]] as const) s.line(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * Math.PI * 2; return [x + Math.cos(a) * r * width / 2, y + h * height, z + Math.sin(a) * r * width / 2] as const; }), radius, colors[0]);
  s.star(x, y + height * 1.06, z, height * .09);
}

/** The gate over the road: an open lattice of gold wire with trees and stars along the top and the street's name in the middle. */
function gate(half: number, height: number) {
  const s = strokes(), inner: [number, number][] = [], outer: [number, number][] = [];
  for (let i = 0; i <= 28; i++) {
    const t = i / 28 * 2 - 1, u = Math.abs(t), rise = u > .72 ? 1 - ((u - .72) / .28) ** 2.2 : 1, wave = .28 * Math.cos(t * Math.PI * 3) * rise;
    const x = Math.sign(t) * Math.min(half, u / .8 * half), y = rise * height * .8 + wave; inner.push([x, Math.max(0, y)]);
    outer.push([Math.sign(t) * Math.min(half + 1.5, u / .8 * (half + 1.5)), Math.max(0, y + 1.7 * Math.min(1, rise * 1.4))]);
  }
  for (const z of [-.45, .45]) {
    s.line(inner.map(([x, y]) => [x, y, z] as const), .07, PALE); s.line(outer.map(([x, y]) => [x, y, z] as const), .07, PALE);
    for (let i = 1; i < 28; i++) s.line([[...inner[i], z], [...outer[i + (i % 2 ? 1 : -1)], z]] as [number, number, number][], .022, GOLD, false);
  }
  for (let i = 0; i <= 28; i += 2) s.line([[...inner[i], -.45], [...inner[i], .45]] as [number, number, number][], .03, GOLD, false);
  for (const [i, h] of [[6, 1.5], [8, 2.4], [10, 1.5], [18, 1.5], [20, 2.4], [22, 1.5]] as const) wireTree(s, outer[i][0], outer[i][1] - .15, 0, h, h * .62, 6, .025, 16);
  for (const side of [-1, 1]) {
    for (const [dx, h] of [[2.6, 3], [4.1, 2]] as const) wireTree(s, side * (half + dx), 0, 0, h, h * .6, 8, .025, 40);
    s.line([[side * (half + 1.5), height * .5, 0], [side * (half + 2.5), height * .72, 0], [side * (half + 2.2), height * 1, 0], [side * (half + 1.2), height * 1.08, 0], [side * (half + .9), height * .92, 0]], .045, PALE);
    s.star(side * (half + 1.6), height * 1.2, 0, .55); s.star(side * half * .5, height * 1.32, 0, .45);
  }
  s.star(0, height * 1.36, 0, .95);
  for (let i = 1; i < 28; i++) for (let k = 0; k < 44; k++) { const f = (k * .618034 + i * .37) % 1, g = (k * .754878 + i * .21) % 1, a = inner[i], b = outer[i], c = inner[Math.min(28, i + 1)], d = outer[Math.min(28, i + 1)], mix = (n: 0 | 1) => (a[n] + (b[n] - a[n]) * f) * (1 - g) + (c[n] + (d[n] - c[n]) * f) * g; s.glows.push({ x: mix(0), y: mix(1), z: (k % 2 ? -1 : 1) * .45, size: .34, color: k % 4 ? GOLD : PALE }); }
  return s;
}

/** Fairy lights wound round the trunks and low limbs the scene already has, read off the trees' own bark. */
function trunkLights(scene: THREE.Scene, near: (x: number, z: number) => boolean, height: number) {
  const out: Glow[] = [], feet: THREE.Vector3[] = [], matrix = new THREE.Matrix4(), world = new THREE.Matrix4(), p = new THREE.Vector3(), foot = new THREE.Vector3(), seen = new Set<string>();
  scene.updateMatrixWorld(true);
  scene.traverse(object => {
    if (!(object instanceof THREE.Mesh) || Array.isArray(object.material) || !/bark/.test(object.material.name) || object.visible === false) return;
    const at = object.geometry.getAttribute('position'), count = object instanceof THREE.InstancedMesh ? object.count : 1;
    for (let i = 0; i < count; i++) {
      if (object instanceof THREE.InstancedMesh) { object.getMatrixAt(i, matrix); world.multiplyMatrices(object.matrixWorld, matrix); } else world.copy(object.matrixWorld);
      foot.setFromMatrixPosition(world); const key = `${foot.x.toFixed(1)},${foot.z.toFixed(1)}`;
      if (!near(foot.x, foot.z) || seen.has(key)) continue; seen.add(key); feet.push(foot.clone());
      // One light to each small cell of bark, which spaces them evenly whatever the trunk's own triangles are.
      const cells = new Set<string>();
      for (let v = 0; v + 2 < at.count; v += 3) for (const [a, b] of [[.34, .33], [.8, .1], [.1, .8], [.1, .1]] as const) {
        const c = 1 - a - b; p.set(at.getX(v) * a + at.getX(v + 1) * b + at.getX(v + 2) * c, at.getY(v) * a + at.getY(v + 1) * b + at.getY(v + 2) * c, at.getZ(v) * a + at.getZ(v + 1) * b + at.getZ(v + 2) * c).applyMatrix4(world);
        const up = p.y - foot.y; if (up < .25 || up > height) continue;
        const cell = `${Math.round(p.x / .3)},${Math.round(p.y / .3)},${Math.round(p.z / .3)}`; if (cells.has(cell)) continue; cells.add(cell);
        const dx = p.x - foot.x, dz = p.z - foot.z, d = Math.hypot(dx, dz) || 1;
        out.push({ x: p.x + dx / d * .05, y: p.y + Math.sin(p.x * 91 + p.z * 57) * .09, z: p.z + dz / d * .05, size: .2, color: (v / 3) % 4 ? WARM : GOLD });
      }
    }
  });
  return { lights: out, feet };
}

/** Every bulb and glow of a light-up as one draw: points that keep a small bright heart and lose their skirt by day. */
export function lightPoints(glows: readonly Glow[]) {
  const points = new THREE.BufferGeometry(), place = new Float32Array(glows.length * 3), tint = new Float32Array(glows.length * 3), size = new Float32Array(glows.length), beat = new Float32Array(glows.length), c = new THREE.Color();
  glows.forEach((g, i) => { place.set([g.x, g.y, g.z], i * 3); c.set(g.color); tint.set([c.r, c.g, c.b], i * 3); size[i] = g.size; beat[i] = (i * .618034) % 1; });
  points.setAttribute('position', new THREE.BufferAttribute(place, 3)); points.setAttribute('tint', new THREE.BufferAttribute(tint, 3)); points.setAttribute('size', new THREE.BufferAttribute(size, 1)); points.setAttribute('beat', new THREE.BufferAttribute(beat, 1));
  const glow = new THREE.ShaderMaterial({
    uniforms: { level: { value: 0 }, clock: { value: 0 }, scale: { value: 700 }, fogNear: { value: 150 }, fogFar: { value: 700 } },
    vertexShader: `uniform float scale, clock; attribute float size, beat; attribute vec3 tint; varying vec3 vTint; varying float vDepth;
      void main() { vec4 view = modelViewMatrix * vec4(position, 1.0); vDepth = -view.z; gl_Position = projectionMatrix * view;
        float px = scale * size / max(1.0, vDepth); gl_PointSize = clamp(px, 1.5, 150.0);
        vTint = tint * (.78 + .22 * sin(clock * 1.7 + beat * 6.2832)) * min(1.0, px / 1.5); }`,
    fragmentShader: `uniform float level, fogNear, fogFar; varying vec3 vTint; varying float vDepth;
      void main() { float r = length(gl_PointCoord - .5) * 2.0; if (r > 1.0) discard;
        float light = pow(1.0 - r, 2.4) * .5 + exp(-r * r * 26.0) * 1.1;
        vec3 c = vTint * light * level * (1.0 - smoothstep(fogNear, fogFar, vDepth)); gl_FragColor = vec4(c, 1.0); }`,
    ...LIGHT_BLENDING,
  });
  const lights = new THREE.Points(points, glow); lights.frustumCulled = false; lights.renderOrder = 2;
  return {
    lights,
    update(time: number, night: number, reduced: boolean, fog: THREE.Fog) { glow.uniforms.level.value = .12 + 1.1 * night; glow.uniforms.clock.value = reduced ? 0 : time; glow.uniforms.fogNear.value = fog.near; glow.uniforms.fogFar.value = fog.far; },
    dispose() { points.dispose(); glow.dispose(); },
  };
}

export interface ChristmasLights { root: THREE.Group; /** It goes up as well as the plain strings, and not in their place. */ beside?: boolean; /** The warm pools it throws on the ground, for the night's light map. */ lamps: StreetLamp[]; counts: { strings: number; lights: number; triangles: number }; update(time: number, night: number, reduced: boolean, fog: THREE.Fog): void; dispose(): void }
export function createChristmasLights(scene: THREE.Scene, layout: ChristmasLayout, ground: (x: number, z: number) => number = () => 0, obstacles: readonly Obstacle[] = []): ChristmasLights {
  const root = new THREE.Group(); root.name = 'christmas-lights'; root.userData.fpsEffect = true;
  const owned: { dispose(): void }[] = [], glows: Glow[] = [], wire = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), paper = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), steel = new THREE.MeshStandardMaterial({ color: '#6c7377', roughness: .6, metalness: .4 });
  owned.push(wire, paper, steel);
  let triangles = 0;
  const lamps: StreetLamp[] = [], pool = (x: number, z: number, height: number, reach: number, power: number) => { lamps.push({ x, z, y: ground(x, z), dx: 0, dz: 0, height, reach, power }); };
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
  /** Stands copies of a motif about, and its glows with each. */
  const stand = (motif: ReturnType<typeof strokes>, spots: readonly { x: number; y: number; z: number; yaw: number }[], material = wire) => {
    if (!spots.length) return;
    const geometry = motif.geometry(), mesh = new THREE.InstancedMesh(geometry, material, spots.length); owned.push(geometry, mesh);
    spots.forEach((s, i) => { matrix.compose(v.set(s.x, s.y, s.z), turn.setFromAxisAngle(up, s.yaw), one); mesh.setMatrixAt(i, matrix); for (const g of motif.glows) { v.set(g.x, g.y, g.z).applyMatrix4(matrix); glows.push({ ...g, x: v.x, y: v.y, z: v.z }); } });
    mesh.computeBoundingSphere(); root.add(mesh); triangles += geometry.getAttribute('position').count / 3 * spots.length;
  };
  // No post stands in a side road, the mouth of a zebra or a wall.
  const streets = scene.userData.kerbedStreets as KerbedStreets | undefined, footway = (x: number, z: number) => !streets || streets.height(x, z) > -.01 && !streets.crossingAt(x, z, .3), built = (x: number, z: number) => obstacles.some(o => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ && (o.maxY ?? 99) > ground(x, z) + .5 && (o.minY ?? -99) < ground(x, z) + 7 && (!o.footprint || insideFootprint(o.footprint, x, z)));
  let strung = 0;
  for (const run of layout.streets ?? []) {
    const named = typeof run.street === 'string' ? streets?.streets.find(s => s.id === run.street) : undefined, line = typeof run.street === 'string' ? named?.line : run.street;
    if (!line) continue;
    const vines = run.hang === 'vines', half = run.half ?? named!.width / 2 + .8, post = run.post ?? run.height, colors = run.colors ?? GOLDEN;
    const lengths = [0]; for (let i = 1; i < line.length; i++) lengths.push(lengths[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    /** The street so many metres along: where, and the turn that lies a thing across it. */
    const along = (s: number) => {
      let i = 1; while (i < lengths.length - 1 && lengths[i] < s) i++;
      const [ax, az] = line[i - 1], [bx, bz] = line[i], f = (s - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
      return { x: ax + (bx - ax) * f, z: az + (bz - az) * f, yaw: Math.atan2(bx - ax, bz - az) };
    };
    const strings: { x: number; y: number; z: number; yaw: number }[] = [], posts: typeof strings = [];
    for (let s = run.from; s <= Math.min(run.to, lengths.at(-1)! - 6); s += run.every) {
      if (run.arch && Math.abs(s - run.arch.at) < run.every * .7) continue;
      const { x, z, yaw } = along(s), y = ground(x, z), ends = [-1, 1].map(side => ({ x: x + Math.cos(yaw) * side * half, z: z - Math.sin(yaw) * side * half })), good = ends.filter(e => footway(e.x, e.z) && !built(e.x, e.z));
      // A garland is tied to its posts, so it goes up only where both of them can stand.
      if (!vines && good.length < 2) continue;
      strings.push({ x, y: y + run.height, z, yaw }); pool(x, z, run.height, vines ? 14 : 11, vines ? .7 : .45);
      for (const e of good) posts.push({ ...e, y: ground(e.x, e.z), yaw });
    }
    strung += strings.length;
    if (strings.length) {
      stand(vines ? streetString(half) : garland(half, colors), strings);
      const topper = strokes(); if (vines) wireTree(topper, 0, post, 0, 2.3, 1.45, 6, .02, 22); else topper.star(0, post + .35, 0, .34); stand(topper, posts);
      if (posts.length) {
        const pole = new THREE.CylinderGeometry(.05, .07, post + .2, 6).translate(0, post / 2 + .1, 0), poles = new THREE.InstancedMesh(pole, steel, posts.length); owned.push(pole, poles);
        posts.forEach((s, i) => poles.setMatrixAt(i, matrix.makeTranslation(s.x, s.y, s.z))); poles.computeBoundingSphere(); poles.name = 'posts'; root.add(poles);
      }
    }
    if (run.arch) {
      const { at, half, height, words } = run.arch, { x, z, yaw } = along(at), y = ground(x, z); stand(gate(half, height), [{ x, y, z, yaw }]); for (const side of [-1, 0, 1]) pool(x + Math.cos(yaw) * side * half, z - Math.sin(yaw) * side * half, side ? 4 : height, side ? 9 : 14, .6);
      const face = letteringTexture({ text: words, color: '#8a6420', textColor: '#fff3d2', font: 'bold 74px Georgia, serif' });
      if (face) {
        const plate = new THREE.PlaneGeometry(7.2, 1.2), paint = new THREE.MeshBasicMaterial({ map: face }); owned.push(face, plate, paint);
        for (const side of [0, 1]) { const board = new THREE.Mesh(plate, paint), out = side ? -.52 : .52; board.position.set(x + Math.sin(yaw) * out, y + height * .8 + 1.05, z + Math.cos(yaw) * out); board.rotation.y = yaw + side * Math.PI; root.add(board); }
      }
    }
    if (run.trees) {
      const { within, height } = run.trees, near = (x: number, z: number) => { for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < within) return true; } return false; };
      const wrapped = trunkLights(scene, near, height); for (const g of wrapped.lights) glows.push(g); for (const f of wrapped.feet) pool(f.x, f.z, 3, 6, .4);
    }
  }
  for (const { x, z, height, colors } of layout.bigTrees ?? []) { const tree = strokes(), planes = height < 7 ? 12 : 16; wireTree(tree, 0, .1, 0, height, height * .6, planes, height < 7 ? .025 : .035, Math.round(height * 52), colors); stand(tree, [{ x, y: ground(x, z), z, yaw: 0 }]); pool(x, z, height * .4, height + 3, .9); }
  for (const { x, z, along, length, ceiling } of layout.decks ?? []) { const made = homemade(length, ceiling), spot = [{ x, y: ground(x, z), z, yaw: along }]; stand(made.paper, spot, paper); stand(made.lit, spot); pool(x, z, Math.min(2.4, ceiling - .3), 7, .45); }

  const shine = lightPoints(glows); owned.push(shine); root.add(shine.lights);
  root.traverse(object => { object.raycast = () => {}; object.userData.fpsEffect = true; });
  return {
    root, lamps, counts: { strings: strung, lights: glows.length, triangles },
    update(time, night, reduced, fog) {
      // Lit by day as well, as the real ones are, but only just: the wire reads as pale gold against the sky.
      wire.color.setScalar(.8 + 1.5 * night); paper.color.setScalar(.85 - .3 * night); shine.update(time, night, reduced, fog);
    },
    dispose() { root.removeFromParent(); owned.forEach(o => o.dispose()); },
  };
}
