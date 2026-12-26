import * as THREE from 'three';
import type { ChristmasLights } from './christmas-lights';
import { createLightUpKit, type Spot } from './light-up-kit';
import { LUNAR_LAYOUTS, type LunarLayout } from './lunar-layouts';
import { silks } from './lunar-pieces';
import { garland, greatCrescent, ketupat, medallion, pelitaRail, smallLantern } from './raya-pieces';
import type { Obstacle } from './region-collision';

type At = readonly [x: number, z: number];
export interface RayaLayout {
  /** Garlands over a road, each on two posts with a medallion. */
  garlands?: readonly { street: string; every: number; height: number; from: number; to: number; holds?: 'star' | 'lantern' }[];
  /** Strings from one side to the other over a walk, hung with ketupat and lanterns: its middle line's ends, half its width, how high and how often. */
  canopies?: readonly { from: At; to: At; half: number; height: number; every: number; warm?: boolean; posts?: boolean; /** Wires down both sides that the strings are tied to, from palm to palm. */ sides?: boolean }[];
  /** Drops of fairy lights, as off the rain trees along Sims Avenue: from one point to another, from this high down to that. */
  curtains?: readonly { from: At; to: At; top: number; bottom: number }[];
  /** Trees or palms with fairy lights wound up their trunks. */
  wraps?: readonly At[];
  /** Oil lamps on a low rail, `yaw` along it. */
  pelita?: readonly { x: number; z: number; yaw: number }[];
  crescent?: { x: number; z: number; yaw: number; size: number };
  /** Under a block: lights and ribbon ketupat that residents tie to the ceiling. */
  decks?: LunarLayout['decks'];
}
/** Only under a few blocks of the HDB towns, the same ones that Christmas and Lunar New Year use; their town centres keep the plain strings. */
const TOWNS = ['toa-payoh', 'queenstown', 'bishan', 'yishun', 'tampines', 'woodlands', 'punggol', 'jurong-lake'] as const;
/** The owner's choice, 2026-12-26: Geylang Serai has the big show, Kampong Glam a quieter one that leaves the mosque alone, and the rest of the city hardly any. */
export const RAYA_LAYOUTS: Readonly<Record<string, RayaLayout>> = {
  ...Object.fromEntries(TOWNS.map(id => [id, { decks: LUNAR_LAYOUTS[id].decks }])),
  geylang: {
    garlands: [{ street: 'sims', every: 19, height: 7.3, from: 305, to: 505 }, { street: 'geylang-road', every: 19, height: 7.3, from: 440, to: 560, holds: 'lantern' }],
    canopies: [{ from: [156, -44], to: [244, -44], half: 7.4, height: 5.5, every: 3.6, posts: true }],
    curtains: [{ from: [150, -59], to: [150, -47], top: 8.2, bottom: 3.4 }, { from: [150, -41], to: [150, -31], top: 8.2, bottom: 3.4 }],
    crescent: { x: 155.5, z: -66, yaw: Math.PI / 2, size: 1 },
    pelita: [[156, 137], [178, 138.6], [158, 165], [182, 170], [170, 118], [196, 148.2]].map(([x, z]) => ({ x, z, yaw: 0 })),
  },
  'kampong-glam': {
    canopies: [{ from: [10, -110], to: [10, -56], half: 16.7, height: 7.4, every: 4.5, warm: true, sides: true }, { from: [153.5, -150], to: [153.5, -48], half: 8, height: 5.7, every: 5, warm: true, posts: true }],
    wraps: [-110, -92, -74, -56].flatMap(z => [-7, 27].map(x => [x, z] as const)),
  },
};
const RIBBONS = [['#1f9a4c', '#f3d25a'], ['#d23b86', '#ffd0e2'], ['#2a6fd0', '#bfe3ff'], ['#e07a1e', '#ffe7a8']] as const;
const TEAL = '#39d6e8', VIOLET = '#b45cff', GOLD = '#ffc85a', MIXED = ['#4ff08a', '#ff5fc0', '#5a8cff', '#ffd45a', '#ff7a4a', '#b87aff'];

/** Puts up a district's Hari Raya (docs/WORLD-EVENTS.md). Geylang Serai's follows photographs of the street's 2025 and 2026 light-ups. */
export function createRayaLights(scene: THREE.Scene, layout: RayaLayout, ground: (x: number, z: number) => number = () => 0, obstacles: readonly Obstacle[] = []): ChristmasLights {
  const kit = createLightUpKit('raya-lights', scene, ground, obstacles), { glows } = kit; let strings = 0;
  const posts: Spot[] = [];
  for (const run of layout.garlands ?? []) {
    const spots: Spot[] = []; let half = 0;
    for (const { x, z, yaw, half: kerb } of kit.along(run.street, run.from, run.to, run.every)) {
      half = kerb + .8; const ends = [-1, 1].map(side => ({ x: x + Math.cos(yaw) * side * half, z: z - Math.sin(yaw) * side * half })); if (ends.some(e => !kit.clear(e.x, e.z))) continue;
      spots.push({ x, y: ground(x, z) + run.height, z, yaw }); for (const e of ends) posts.push({ ...e, y: ground(e.x, e.z), yaw, tall: (run.height + .8) / 8.1 }); kit.pool(x, z, run.height, 12, .55);
    }
    strings += spots.length; if (spots.length) kit.stand(garland(half, run.holds), spots, 'garlands');
  }
  kit.stand(medallion(8.1), posts, 'posts');
  const wires = silks(), hung: Spot[][] = MIXED.slice(0, 4).map(() => []), rice: Spot[] = [], poles: Spot[] = [];
  for (const run of layout.canopies ?? []) {
    const [ax, az] = run.from, [bx, bz] = run.to, length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az), c = Math.cos(yaw), d = Math.sin(yaw), n = Math.round(length / run.every);
    const at = (i: number, u: number) => { const f = i / n; return { x: ax + (bx - ax) * f + c * u * run.half, z: az + (bz - az) * f - d * u * run.half }; };
    if (run.sides) for (const u of [-1, 1]) { const a = at(0, u), b = at(n, u); wires.add(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(a.x, ground(a.x, a.z) + run.height, a.z), new THREE.Vector3(b.x, ground(b.x, b.z) + run.height, b.z)), 1, .015, 3), '#2f2a24'); }
    for (let i = 0; i <= n; i++) {
      strings++; const mid = at(i, 0), base = ground(mid.x, mid.z) + run.height, y = (u: number) => base - Math.min(1.3, run.half * .1) * (1 - u * u);
      // Bulbs along the string, a hand apart, and every so often something hanging from it.
      for (let k = 0; k < 10; k++) { const a = at(i, k / 5 - 1), b = at(i, (k + 1) / 5 - 1); wires.add(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(a.x, y(k / 5 - 1), a.z), new THREE.Vector3(b.x, y((k + 1) / 5 - 1), b.z)), 1, .01, 3), '#2f2a24'); }
      const bulbs = Math.round(run.half * 2 / .42); for (let k = 0; k <= bulbs; k++) { const u = k / bulbs * 2 - 1, p = at(i, u); glows.push({ x: p.x, y: y(u) - .06, z: p.z, size: .42, color: run.warm ? (k % 7 ? '#ffbe58' : '#ffe2a6') : MIXED[(k + i) % MIXED.length] }); }
      const pieces = Math.max(5, Math.round(run.half * 2 / 3)); for (let j = 0; j < pieces; j++) { const u = (j + .5 + (i % 2 ? .16 : -.16)) / pieces * 2 - 1, p = at(i, u), spot = { x: p.x, y: y(u) - .5, z: p.z, yaw: yaw + (i * 7 + j * 3) % 5 * .3 }; if ((i + j) % 2) rice.push({ ...spot, size: 1.15 }); else if (!run.warm || j % 2 === 0) hung[(i + j * 2) % (run.warm ? 1 : 4)].push({ ...spot, size: 1.1 }); }
      if (run.posts) for (const u of [-1, 1]) { const p = at(i, u); if ((i % 2 === 0 || run.every > 4.5) && kit.clear(p.x, p.z)) poles.push({ ...kit.on(p.x, p.z), tall: run.height }); }
      if (i % 2) { const p = at(i, 0); kit.pool(p.x, p.z, 4.6, 9, .5); }
    }
  }
  kit.stand(ketupat(), rice, 'ketupat'); (layout.canopies?.every(c => c.warm) ? ['#ffb84a'] : ['#37d67e', '#ff5fb0', '#4f8cff', '#ffb53a']).forEach((color, i) => kit.stand(smallLantern(color), hung[i], 'lanterns'));
  for (const [n, run] of (layout.curtains ?? []).entries()) {
    const [ax, az] = run.from, [bx, bz] = run.to; for (const [x, z] of [run.from, run.to]) if (kit.clear(x, z)) poles.push({ ...kit.on(x, z), tall: run.top + .1 });
    wires.add(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(ax, ground(ax, az) + run.top, az), new THREE.Vector3(bx, ground(bx, bz) + run.top, bz)), 1, .015, 3), '#2f2a24');
    const count = Math.round(Math.hypot(bx - ax, bz - az) / .42);
    for (let i = 0; i <= count; i++) { const x = ax + (bx - ax) * i / count, z = az + (bz - az) * i / count, end = run.bottom + ((i * .618 + n * .3) % 1) * 1.8, color = [TEAL, VIOLET, GOLD, GOLD][(i >> 1) % 4]; for (let y = run.top; y > end; y -= .2) glows.push({ x, y: ground(x, z) + y, z, size: .3, color }); }
  }
  if (layout.canopies) kit.stand(wires, [{ x: 0, y: 0, z: 0, yaw: 0 }], 'wires');
  const pole = silks(); pole.add(new THREE.CylinderGeometry(.035, .05, 1, 6).translate(0, .5, 0), '#8d8a98'); kit.stand(pole, poles, 'poles');
  for (const [x, z] of layout.wraps ?? []) for (let i = 0; i < 90; i++) { const a = i * .62; glows.push({ x: x + Math.cos(a) * .33, y: ground(x, z) + .7 + i * .06, z: z + Math.sin(a) * .33, size: .3, color: '#ffbe58' }); }
  if (layout.pelita) { kit.stand(pelitaRail(), layout.pelita.map(p => kit.on(p.x, p.z, p.yaw)), 'pelita'); for (const p of layout.pelita) kit.pool(p.x, p.z, 1.2, 4, .5); }
  // A void deck: three lines of small lights under the ceiling, and ketupat plaited from ribbon, in whatever colours there were.
  const ribbon: Spot[][] = RIBBONS.map(() => []);
  for (const [n, { x, z, along: yaw, length, ceiling }] of (layout.decks ?? []).entries()) {
    const y = ground(x, z) + ceiling - .1, at = (a: number, b: number) => ({ x: x + Math.cos(yaw) * a + Math.sin(yaw) * b, z: z - Math.sin(yaw) * a + Math.cos(yaw) * b }), count = Math.round(length / .3);
    for (const [row, b] of [-1.5, 0, 1.5].entries()) {
      for (let i = 0; i <= count; i++) { const u = i / count, sag = .16 * Math.abs(Math.sin(u * Math.PI * 3)), p = at((u - .5) * length, b); glows.push({ ...p, y: y - sag, size: .36, color: ['#4ff08a', '#ffc85a', '#ffe6b0'][(i + row) % 3] }); }
      for (let i = 0; i < 5; i++) { const p = at(((i + .5 + (row % 2) * .4 - .2) / 5 - .5) * length, b); ribbon[(i * 2 + row + n) % RIBBONS.length].push({ ...p, y: y - .38, yaw: yaw + (i % 3 - 1) * .35, size: .68 }); }
    }
    kit.pool(x, z, Math.min(2.4, ceiling - .3), 7, .5);
  }
  RIBBONS.forEach((tones, i) => kit.stand(ketupat(tones), ribbon[i], 'ribbon'));
  if (layout.crescent) { const { x, z, yaw, size } = layout.crescent; kit.stand(greatCrescent(), [kit.on(x, z, yaw, size)], 'crescent'); kit.pool(x, z, 5, 14, 1); }
  return { ...kit.finish(strings), beside: !layout.garlands && !layout.canopies };
}
