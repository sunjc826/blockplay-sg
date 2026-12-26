import * as THREE from 'three';
import type { ChristmasLights } from './christmas-lights';
import { LIGHT_BLENDING } from './light-blending';
import { createLightUpKit, type Spot } from './light-up-kit';
import { LUNAR_LAYOUTS, type LunarLayout } from './lunar-layouts';
import { silks, type Silks } from './lunar-pieces';
import { MARINA_WEST_BLOCKS } from './marina-river';
import { banner, bars, bunting, fan, flag, lightTower, orchidColumn, paperBall, pennant, swag, RED, WHITE } from './national-pieces';
import type { Obstacle } from './region-collision';
import { BISHAN_SLABS } from './bishan-layout';
import { JURONG_SLABS } from './jurong-lake-layout';
import { PUNGGOL_SLABS } from './punggol-layout';
import { HDB_WIDTH, QUEENSTOWN_HDB_BLOCKS } from './queenstown-housing-layout';
import { TAMPINES_SLABS } from './tampines-layout';
import { TOA_PAYOH_SLABS } from './toa-payoh-layout';
import { WOODLANDS_SLABS } from './woodlands-layout';
import { slabPoint, YISHUN_SLABS } from './yishun-layout';

type At = readonly [x: number, z: number];
/** One side of a block to hang flags on: its middle and which way it faces, then every place there is for one (along it, and how high), and the share of them that have one. */
export interface Front { x: number; z: number; yaw: number; at: readonly (readonly [u: number, y: number])[]; share: number; /** The middle of a block built up from the ground there, and not from nought. */ foot?: At }
export interface NationalLayout {
  /** A front with columns, dressed for the parade: where its columns are along it, their size, and how high the roof's edge is. */
  hall?: { x: number; z: number; yaw: number; columns: readonly number[]; column: { high: number; wide: number; back: number }; eaves: number; half: number };
  /** The flag thrown on a wall in light, after dark. */
  thrown?: { x: number; y: number; z: number; yaw: number; wide: number };
  towers?: readonly { x: number; z: number; yaw: number }[];
  /** Rings of lights afloat, clear of the bay show's fountains (a line across the water at z 12). */
  rings?: { y: number; radius: number; at: readonly At[] };
  /** Banners on posts either side of a road, with bunting from one to the other. */
  streets?: readonly { street: string; every: number; height: number; from: number; to: number }[];
  fronts?: readonly Front[];
  decks?: LunarLayout['decks'];
}
const hall = MARINA_WEST_BLOCKS.find(b => b.id === 'city-hall')!, wall = MARINA_WEST_BLOCKS.find(b => b.id === 'quay-block-north')!;
type Slab = { x: number; z: number; long: number; deep: number; turn: number; height: number; terrace?: number };
/** Some blocks have more neighbours who put one out than others. */
const SHARES = [.3, .16, .22, .12], DECK = 3.4, FLOOR = 3;
/** The slab blocks with a corridor down one side: a flag to a parapet, clear of the number painted high up at an end. */
const corridors = (slabs: readonly Slab[]): Front[] => slabs.map((slab, i) => {
  const [x, z] = slabPoint(slab, 0, slab.deep / 2 + 2.1), half = slab.long / 2, at: [number, number][] = [], t = slab.terrace ?? 0, storeys = (h: number) => Math.round(h / FLOOR) * FLOOR;
  // Punggol's step down towards one end (its scene, `masses`).
  const parts = t ? [[0, .56, slab.height], [.56, .79, storeys(slab.height * .62)], [.79, 1, storeys(slab.height * .3)]] : [[0, 1, slab.height]];
  for (const [from, to, height] of parts) for (let y = DECK + FLOOR * .7; y < Math.min(height, slab.height) + DECK - 1.6; y += FLOOR) for (let along = from * slab.long + 2.2; along < to * slab.long - 1.8; along += 3) {
    const u = (along - half) * (t < 0 ? -1 : 1); if (y - .5 > slab.height + DECK - 5.6 && Math.abs(u) > half - 10) continue; at.push([u, y - .5]);
  }
  return { x, z, yaw: -slab.turn * Math.PI / 180, at, share: SHARES[i % 4] };
});
/** Yishun's and Tampines's have painted panels on both sides, with a window every eight metres: two places between each pair. */
const panels = (slabs: readonly Slab[], first: number, step: number): Front[] => slabs.flatMap((slab, i) => [1, -1].map(side => {
  const [x, z] = slabPoint(slab, 0, side * (slab.deep / 2 + .42)), half = slab.long / 2, at: [number, number][] = [];
  for (let y = first; y < slab.height + 5; y += step) for (let gap = -half + 9; gap < half - 9; gap += 8) for (const off of [-1, 1]) if (y < slab.height + .6 || Math.abs(gap) < half - 11) at.push([(gap + off) * side, y]);
  return { x, z, yaw: -slab.turn * Math.PI / 180 + (side < 0 ? Math.PI : 0), at, share: SHARES[(i + (side < 0 ? 1 : 0)) % 4] };
}));
const galleries: Front[] = QUEENSTOWN_HDB_BLOCKS.map((block, i) => ({ x: block.x, z: block.z + 8.53, yaw: 0, share: SHARES[i % 4], foot: [block.x, block.z], at: Array.from({ length: block.storeys }, (_, floor) => Array.from({ length: Math.floor((HDB_WIDTH - 4) / 3) + 1 }, (_, n) => [-HDB_WIDTH / 2 + 2 + n * 3, 3.925 + floor * 2.8] as const)).flat() }));
const columns: number[] = []; for (let x = -hall.width / 2 + 14.25; x <= hall.width / 2 - 14; x += 4.5) columns.push(x);
export const NATIONAL_LAYOUTS: Readonly<Record<string, NationalLayout>> = {
  'marina-bay': {
    hall: { x: hall.x, z: hall.z + hall.depth / 2, yaw: 0, columns, column: { high: hall.height - 3, wide: .9, back: .7 }, eaves: hall.height, half: hall.width / 2 - 12 },
    thrown: { x: wall.x + Math.cos(wall.yaw) * (wall.width / 2 + 1.15), y: 11.8, z: wall.z - Math.sin(wall.yaw) * (wall.width / 2 + 1.15), yaw: wall.yaw + Math.PI / 2, wide: 22.8 },
    towers: [-188, -172, -156, -140, -124, -108, -92, -76].map(x => ({ x, z: -172.6, yaw: 0 })),
    rings: { y: -.15, radius: 8, at: [[-30, -5], [30, -5]] },
    streets: [{ street: 'bayfront-avenue', every: 22, height: 6.4, from: 14, to: 214 }, { street: 'boulevard', every: 22, height: 6.4, from: 40, to: 330 }],
  },
  ...Object.fromEntries(([
    ['toa-payoh', corridors(TOA_PAYOH_SLABS)], ['bishan', corridors(BISHAN_SLABS)], ['woodlands', corridors(WOODLANDS_SLABS)], ['jurong-lake', corridors(JURONG_SLABS)], ['punggol', corridors(PUNGGOL_SLABS)],
    ['yishun', panels(YISHUN_SLABS, 9, 3.2)], ['tampines', panels(TAMPINES_SLABS, 6.4 + FLOOR * .8, FLOOR)], ['queenstown', galleries],
  ] as const).map(([id, fronts]) => [id, { fronts, decks: LUNAR_LAYOUTS[id].decks }])),
};

/** Puts up a district's National Day (docs/WORLD-EVENTS.md). `national` is whether the flag may be used (`flagSeason`). */
export function createNationalLights(scene: THREE.Scene, layout: NationalLayout, ground: (x: number, z: number) => number = () => 0, obstacles: readonly Obstacle[] = [], national = true): ChristmasLights {
  const kit = createLightUpKit('national-lights', scene, ground, obstacles), { glows } = kit; let strings = 0;
  // Cloth is not lit from inside, so it goes down with the daylight, though never so far that its colours are lost.
  const cloth = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), front = new THREE.MeshBasicMaterial({ vertexColors: true }), matrix = new THREE.Matrix4(), scale = new THREE.Vector3();
  const hang = (made: Silks, spots: readonly Spot[], name: string, paint = cloth) => {
    const geometry = made.geometry(); if (!spots.length) { geometry.dispose(); return; } const mesh = new THREE.InstancedMesh(geometry, paint, spots.length); mesh.name = name;
    spots.forEach((s, i) => { mesh.setMatrixAt(i, matrix.makeRotationY(s.yaw).scale(scale.setScalar(s.size ?? 1)).setPosition(s.x, s.y, s.z)); for (const g of made.glows) { const p = new THREE.Vector3(g.x, g.y, g.z).applyMatrix4(matrix); glows.push({ x: p.x, y: p.y, z: p.z, size: g.size * (s.size ?? 1), color: g.color }); } });
    mesh.computeBoundingSphere(); kit.root.add(mesh); kit.keep(geometry.getAttribute('position').count / 3 * spots.length, [], geometry, mesh);
  };
  const flood = new THREE.MeshBasicMaterial({ vertexColors: true, ...LIGHT_BLENDING }); kit.keep(0, [], cloth, front, flood);
  if (layout.hall) {
    const { x, z, yaw, columns: at, column, eaves, half } = layout.hall, base = ground(x, z), put = (u: number, y: number, out: number, more: Partial<Spot> = {}): Spot => ({ x: x + Math.cos(yaw) * u + Math.sin(yaw) * out, y: base + y, z: z - Math.sin(yaw) * u + Math.cos(yaw) * out, yaw, ...more });
    const n = Math.round(half * 2 / 5.1), step = half * 2 / n, reds: Spot[] = [], whites: Spot[] = []; for (let i = 0; i < n; i++) (i % 2 ? reds : whites).push(put(-half + (i + .5) * step, eaves - .15, .3));
    hang(swag(step / 2, RED, WHITE), whites, 'swags'); hang(swag(step / 2, WHITE, RED), reds, 'swags');
    const middle = Math.floor(at.length / 2), wound = (i: number) => i >= middle - 3 && i < middle + 3;
    hang(orchidColumn(column.high - .05, column.wide + .12), at.flatMap((u, i) => wound(i) ? [put(u, .02, -column.back)] : []), 'orchid-columns');
    hang(pennant(7.6), at.slice(0, -1).flatMap((u, i) => wound(i) || wound(i + 1) ? [] : [put((u + at[i + 1]) / 2, 11.6, -.2)]), 'pennants');
    // Red and white floodlights at the feet of the columns, and what they light: the wall between, brightest at the foot.
    const wash = silks(), fall = (g: THREE.BufferGeometry, color: string) => { const c = new THREE.Color(color), p = new THREE.Color(); wash.add(g, (_x, y) => `#${p.copy(c).multiplyScalar((1 - Math.min(1, Math.max(0, y / 13))) ** 2.6).getHexString()}`); };
    for (const [i, u] of at.entries()) { const color = i % 2 ? '#b0141f' : '#a08a7a'; if (i < at.length - 1) fall(new THREE.PlaneGeometry(4.5, 13, 1, 14).translate(u + 2.25, 6.5, -3.02), color); if (!wound(i)) fall(new THREE.PlaneGeometry(column.wide, 13, 1, 8).translate(u, 6.5, -column.back + column.wide / 2 + .02), color); }
    hang(wash, [put(0, 0, 0)], 'wash', flood);
    for (const [i, u] of at.entries()) { const p = put(u + 2.25, .4, .5); glows.push({ x: p.x, y: p.y, z: p.z, size: 1.3, color: i % 2 ? '#ff4048' : '#ffe9d8' }); if (i % 3 === 0) kit.pool(p.x, p.z + 2, 6, 9, .55); }
    strings += n;
  }
  const lit = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  if (layout.thrown) { const { x, y, z, yaw, wide } = layout.thrown; hang(national ? flag(wide) : bars(wide), [{ x, y: ground(x, z) + y, z, yaw }], 'thrown-flag', lit); } kit.keep(0, [], lit);
  if (layout.towers) kit.stand(lightTower(8.5), layout.towers.filter(t => kit.clear(t.x, t.z)).map(t => kit.on(t.x, t.z, t.yaw)), 'towers');
  if (layout.rings) { const { y, radius, at } = layout.rings, ring = silks(); ring.add(new THREE.TorusGeometry(radius, .12, 5, 72).rotateX(Math.PI / 2), '#5a4a3a'); for (let i = 0; i < 52; i++) { const a = i / 52 * Math.PI * 2; ring.add(new THREE.CylinderGeometry(.09, .12, .5, 5).translate(Math.cos(a) * radius, .3, Math.sin(a) * radius), '#ffd9a0'); ring.glows.push({ x: Math.cos(a) * radius, y: .62, z: Math.sin(a) * radius, size: 1.5, color: '#ffb85a' }); } kit.stand(ring, at.map(([x, z]) => ({ x, y, z, yaw: 0 })), 'rings'); }
  const posts: Spot[] = [], banners: Spot[] = [];
  for (const run of layout.streets ?? []) {
    const spots: Spot[] = []; let half = 0;
    for (const { x, z, yaw, half: kerb } of kit.along(run.street, run.from, run.to, run.every)) {
      half = kerb + .8; const ends = [-1, 1].map(side => ({ x: x + Math.cos(yaw) * side * half, z: z - Math.sin(yaw) * side * half, side })); if (ends.some(e => !kit.clear(e.x, e.z))) continue;
      spots.push({ x, y: ground(x, z) + run.height, z, yaw }); kit.pool(x, z, run.height, 10, .45);
      for (const e of ends) { const y = ground(e.x, e.z); posts.push({ x: e.x, y, z: e.z, yaw, tall: run.height + .1 }); banners.push({ x: e.x + Math.cos(yaw) * e.side * .62, y: y + run.height - 1.7, z: e.z - Math.sin(yaw) * e.side * .62, yaw }); }
    }
    strings += spots.length; if (spots.length) hang(bunting(half, .7, true, .48), spots, 'bunting');
  }
  hang(banner(), banners, 'banners'); const pole = silks(); pole.add(new THREE.CylinderGeometry(.04, .055, 1, 6).translate(0, .5, 0), '#a7a9b4'); kit.stand(pole, posts, 'posts');
  // A flag here and there up the blocks, as households put them out: a metre by one and a half, flat on the parapet or the panel.
  const flags: Spot[] = [];
  for (const [b, run] of (layout.fronts ?? []).entries()) for (const [i, [u, up]] of run.at.entries()) {
    const y = up + (run.foot ? ground(...run.foot) : 0);
    const roll = Math.sin(b * 127.1 + i * 311.7 + u * 7.47) * 43758.5453; if (roll - Math.floor(roll) < run.share) flags.push({ x: run.x + Math.cos(run.yaw) * u, y, z: run.z - Math.sin(run.yaw) * u, yaw: run.yaw });
  }
  hang(national ? flag(1.5) : fan(1.4), flags, 'flags', front);
  const balls: Spot[] = [], lines = new Map<number, Spot[]>();
  for (const { x, z, along: yaw, length, ceiling } of layout.decks ?? []) {
    const y = ground(x, z) + ceiling - .08, at = (a: number, b: number) => ({ x: x + Math.cos(yaw) * a + Math.sin(yaw) * b, z: z - Math.sin(yaw) * a + Math.cos(yaw) * b });
    for (const b of [-1.7, -.6, .6, 1.7]) (lines.get(length) ?? lines.set(length, []).get(length)!).push({ ...at(0, b), y, yaw });
    for (let i = 0; i < 7; i++) { const size = Math.min(i % 3 ? .8 : 1.25, (ceiling - 2.08) / 1.09); balls.push({ ...at(((i + .5) / 7 * 2 - 1) * length / 2, [-1.15, 1.15, 0][i % 3]), y: y - .49 * size, yaw: i, size }); }
    kit.pool(x, z, Math.min(2.4, ceiling - .3), 7, .5); strings += 4;
  }
  for (const [length, spots] of lines) hang(bunting(length / 2, .22, true, .22), spots, 'deck-bunting'); hang(paperBall(.22), balls, 'balls');
  const made = kit.finish(strings);
  return { ...made, beside: !layout.hall, update(time, night, reduced, fog) {
    made.update(time, night, reduced, fog); cloth.color.setScalar(.92 - .5 * night); front.color.setScalar(.92 - .56 * night); flood.color.setScalar(.75 * night);
    lit.color.setScalar(.9); lit.opacity = Math.min(1, Math.max(0, night * 1.5 - .4));
  } };
}
