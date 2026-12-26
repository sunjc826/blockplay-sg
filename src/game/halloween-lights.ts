import * as THREE from 'three';
import type { ChristmasLights } from './christmas-lights';
import { beastPaint, boneGiant, kraken, towerWeb, type Beast } from './halloween-beasts';
import { createMoonAndPumpkins, windowFace, type Pumpkin } from './halloween-lanterns';
import { batString, houseWeb, pole, SAG } from './halloween-pieces';
import { createLightUpKit, type Spot } from './light-up-kit';
import { LUNAR_LAYOUTS, type LunarLayout } from './lunar-layouts';
import type { Obstacle } from './region-collision';
import { UPPER_THOMSON_HOUSE, UPPER_THOMSON_HOUSES } from './upper-thomson-layout';

/** Each district's Halloween (docs/WORLD-EVENTS.md). Decorations only, by the owner's choice: pumpkins, strings and webs, and in some districts one thing far too big to be there, which keeps still. */
export interface HalloweenLayout {
  moon: { yaw: number; height: number; size: number };
  /** Strings of bulbs, paper bats and pumpkins over a road, among the district's kerbed streets. */
  streets?: readonly { street: string; every: number; height: number; from: number; to: number }[];
  /** Pumpkins on open ground: the middle, how far they spread and how many. */
  patches?: readonly { x: number; z: number; r: number; n: number }[];
  /** Webs on the houses' fronts and pumpkins along their garden walls. */
  houses?: boolean;
  decks?: LunarLayout['decks'];
  giant?: { x: number; z: number; yaw: number; size: number };
  arms?: Parameters<typeof kraken>[1];
  web?: { x: number; y: number; z: number; half: number; tall: number };
  /** Lit faces on walls: the middle, which way they look, and how big. */
  faces?: readonly { x: number; y: number; z: number; yaw: number; w: number; h: number }[];
}
const TOWNS = ['toa-payoh', 'queenstown', 'bishan', 'tampines', 'woodlands', 'punggol', 'jurong-lake'] as const;
export const HALLOWEEN_LAYOUTS: Readonly<Record<string, HalloweenLayout>> = {
  ...Object.fromEntries(TOWNS.map(id => [id, { moon: { yaw: 2.2, height: .36, size: .12 }, decks: LUNAR_LAYOUTS[id].decks }])),
  'upper-thomson': { moon: { yaw: -2.05, height: .3, size: .13 }, houses: true, streets: [{ street: 'upper-thomson-road', every: 14, height: 6.6, from: 150, to: 240 }, { street: 'upper-thomson-road', every: 14, height: 6.6, from: 262, to: 270 }], giant: { x: -196, z: -150, yaw: .95, size: 1.65 } },
  'raffles-place': { moon: { yaw: Math.PI - .12, height: .3, size: .13 }, patches: [{ x: 0, z: 36, r: 13, n: 34 }], web: { x: 2, y: 78, z: -48, half: 93, tall: 100 } },
  'marina-bay': { moon: { yaw: 2.2, height: .26, size: .13 }, patches: [{ x: -14, z: 40, r: 9, n: 22 }], arms: [{ x: 14, z: -44, height: 46, lean: 2.6, curl: 1, thick: 4 }, { x: -20, z: -46, height: 30, lean: .6, curl: 1, thick: 2.9 }, { x: 40, z: -16, height: 34, lean: 3.6, curl: 1, thick: 3.2 }, { x: -44, z: -50, height: 38, lean: .2, curl: 1, thick: 3.4 }, { x: 4, z: -12, height: 17, lean: 4.4, curl: 1, thick: 2 }] },
  yishun: { moon: { yaw: Math.PI / 2 + .42, height: .42, size: .12 }, patches: [{ x: 90, z: 60, r: 20, n: 60 }], decks: LUNAR_LAYOUTS.yishun.decks, faces: [{ x: 127.55, y: 16.6, z: 63, yaw: -Math.PI / 2, w: 31, h: 24 }] },
};
export function createHalloweenLights(scene: THREE.Scene, layout: HalloweenLayout, ground: (x: number, z: number) => number = () => 0, obstacles: readonly Obstacle[] = []): ChristmasLights {
  const kit = createLightUpKit('halloween-lights', scene, ground, obstacles), paint = beastPaint(), faces: THREE.ShaderMaterial[] = [], pumpkins: Pumpkin[] = []; kit.keep(0, [], paint); let strings = 0, turn = 0;
  const { moon } = layout, chance = () => { const v = Math.sin(++turn * 91.7) * 43758.5453; return v - Math.floor(v); }, light = (yaw = 0): [number, number, number] => { const a = moon.yaw - yaw; return [Math.sin(a) * .8, .75, Math.cos(a) * .8]; };
  const place = (made: Beast, name: string, x: number, y: number, z: number, yaw = 0, size = 1) => {
    const g = made.geometry(), mesh = new THREE.Mesh(g, paint), v = new THREE.Vector3(); mesh.name = name; mesh.position.set(x, y, z); mesh.rotation.y = yaw; mesh.scale.setScalar(size); mesh.updateMatrix(); kit.root.add(mesh); kit.keep(g.getAttribute('position').count / 3, [], g);
    for (const o of made.glows) { v.set(o.x, o.y, o.z).applyMatrix4(mesh.matrix); kit.glows.push({ ...o, x: v.x, y: v.y, z: v.z, size: o.size * size }); }
  };
  if (layout.giant) { const g = layout.giant; place(boneGiant(light(g.yaw + 2.2)), 'bone-giant', g.x, 0, g.z, g.yaw, g.size); }
  if (layout.arms) place(kraken(light(1.6), layout.arms), 'kraken', 0, 0, 0);
  if (layout.web) { const w = layout.web; place(towerWeb([.3, .6, .7], w.half, w.tall), 'tower-web', w.x, w.y, w.z); }
  for (const f of layout.faces ?? []) { const g = new THREE.PlaneGeometry(1, 1), m = new THREE.ShaderMaterial(windowFace()), mesh = new THREE.Mesh(g, m); mesh.name = 'window-face'; mesh.position.set(f.x, f.y, f.z); mesh.rotation.y = f.yaw; mesh.scale.set(f.w, f.h, 1); kit.root.add(mesh); kit.keep(2, [], g, m); faces.push(m); }
  /** A pumpkin sits on the ground, too low to crouch behind. */
  const sit = (x: number, z: number, yaw: number, size: number, on = 0) => pumpkins.push({ x, y: ground(x, z) + on + size * .74, z, yaw, size });
  for (const run of layout.streets ?? []) {
    const spots: Spot[] = [], posts: Spot[] = [], half = (kit.along(run.street, run.from, run.to, run.every)[0]?.half ?? 6) + .6;
    for (const { x, z, yaw } of kit.along(run.street, run.from, run.to, run.every)) {
      const ends = [-1, 1].map(side => ({ x: x + Math.cos(yaw) * side * half, z: z - Math.sin(yaw) * side * half })); if (!ends.every(e => kit.clear(e.x, e.z, .2))) continue;
      spots.push({ x, y: ground(x, z) + run.height, z, yaw }); for (const e of ends) posts.push({ ...e, y: ground(e.x, e.z), yaw }); kit.pool(x, z, run.height, 11, .55);
      for (const u of [-.47, 0, .47]) pumpkins.push({ x: x + Math.cos(yaw) * u * half, y: ground(x, z) + run.height - SAG * (1 - u * u) - .62, z: z - Math.sin(yaw) * u * half, yaw: yaw + (u ? .3 * Math.sign(u) : 0), size: u ? .36 : .46 });
    }
    strings += spots.length; kit.stand(batString(half), spots, 'bat-strings'); kit.stand(pole(run.height), posts, 'posts');
  }
  for (const p of layout.patches ?? []) { const put: [number, number][] = []; for (let i = 0; i < p.n * 6 && put.length < p.n; i++) { const a = chance() * Math.PI * 2, r = p.r * Math.sqrt(chance()), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, size = .2 + chance() ** 2 * .17; if (!kit.clear(x, z, .5) || put.some(([b, c]) => Math.hypot(b - x, c - z) < .75)) continue; put.push([x, z]); sit(x, z, chance() * Math.PI * 2, size); } kit.pool(p.x, p.z, 2, p.r * .8, .35); }
  if (layout.houses) {
    const webs: Spot[] = [], { deep, front, garden } = UPPER_THOMSON_HOUSE;
    UPPER_THOMSON_HOUSES.forEach((h, i) => {
      if (i % 4 === 3) return; const [ox, oz] = h.face === 'e' ? [1, 0] : h.face === 'w' ? [-1, 0] : h.face === 's' ? [0, 1] : [0, -1], yaw = Math.atan2(ox, oz), side = i % 2 ? 1 : -1, at = (a: number, o: number): [number, number] => [h.x - oz * a + ox * o, h.z + ox * a + oz * o];
      if (i % 2 === 0) { const [x, z] = at(-side * 1.2, deep / 2 + .3); webs.push({ x, y: ground(x, z) + 4.5, z, yaw }); }
      // Along the top of the garden wall, and either side of the gate.
      for (const [k, a] of [-front / 2 + 1, -front / 2 + 1.7, -front / 2 + 3.2, -front / 2 + 4.4].entries()) { const [x, z] = at(side * a, deep / 2 + garden); sit(x, z, yaw + (chance() - .5) * .7, [.3, .2, .26, .34][k], 1.2); } const [px, pz] = at(-side * 2.75, deep / 2 + garden + .8); kit.pool(px, pz, 1.6, 5, .5);
    });
    kit.stand(houseWeb(), webs, 'house-webs');
  }
  const deckWebs: Spot[] = [], deckStrings: Spot[] = [];
  for (const { x, z, along: yaw, length, ceiling } of layout.decks ?? []) {
    const y = ground(x, z) + ceiling - .08, at = (a: number, b: number) => ({ x: x + Math.cos(yaw) * a + Math.sin(yaw) * b, z: z - Math.sin(yaw) * a + Math.cos(yaw) * b }); for (const b of [-1.4, 1.4]) deckStrings.push({ ...at(0, b), y, yaw, size: length / 12.4 }); deckWebs.push({ ...at(-length / 2, 0), y: y - .75, yaw: yaw + Math.PI / 2, size: .34 });
    for (let i = 0; i < 9; i++) { const p = at((i / 8 - .5) * length * .8, (i % 2 ? .5 : -.5) + chance() * .5); if (kit.clear(p.x, p.z, .4)) sit(p.x, p.z, yaw + (i % 2 ? 0 : Math.PI) + (chance() - .5) * .8, .2 + chance() * .14); } kit.pool(x, z, Math.min(2.4, ceiling - .3), 7, .55);
  }
  kit.stand(batString(6.2, .35), deckStrings, 'deck-strings'); kit.stand(houseWeb(), deckWebs, 'deck-webs');
  const extra = createMoonAndPumpkins(kit.root, moon, pumpkins); kit.keep(0, [], extra); const made = kit.finish(strings);
  // A town has only its void decks, so the plain strings stay up too.
  return { ...made, beside: !!layout.decks && !layout.faces, update(time, night, reduced, fog) {
    made.update(time, night, reduced, fog); extra.uniforms.clock.value = reduced ? 0 : time; extra.uniforms.level.value = .15 + .85 * night; extra.dark.value = night; paint.uniforms.level.value = .5 + .75 * night;
    for (const u of [extra.uniforms, paint.uniforms]) { u.haze.value.copy(fog.color); u.fogNear.value = fog.near; u.fogFar.value = fog.far; } for (const f of faces) { f.uniforms.clock.value = reduced ? 0 : time; f.uniforms.level.value = night; }
  } };
}
