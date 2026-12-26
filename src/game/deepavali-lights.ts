import * as THREE from 'three';
import type { ChristmasLights } from './christmas-lights';
import { archTrim, cardPeacock, clayLamps, flowerGarland, gateway, kolam, lampPost, streetFrame } from './deepavali-pieces';
import { planPath, type PlanPoint } from './level-plan';
import { createLightUpKit, type Spot } from './light-up-kit';
import { littleIndiaStreet } from './little-india-layout';
import { LUNAR_LAYOUTS, type LunarLayout } from './lunar-layouts';
import type { Silks } from './lunar-pieces';
import type { Obstacle } from './region-collision';

export interface DeepavaliLayout {
  /** Frames of light along a road, hung across it from posts where there is room for one. None goes up within `room` metres of an arch or a gateway. */
  frames?: { path: readonly PlanPoint[]; half: number; every: number; height: number; from: number; to: number; room: number };
  /** Where the arches are that stand over that road all year, by z: they are lit along their edges. */
  arches?: readonly number[];
  gateways?: readonly { z: number; height: number }[];
  /** Flower garlands from side to side over a walk, `half` its width between the house fronts. */
  garlands?: readonly { path: readonly PlanPoint[]; every: number; height: number; from: number; to: number; half: number }[];
  /** Kolam on the ground, with clay lamps round them. */
  kolam?: readonly { x: number; z: number; size: number }[];
  decks?: LunarLayout['decks'];
}
/** The blocks that the other festivals use too. */
const TOWNS = ['toa-payoh', 'queenstown', 'bishan', 'yishun', 'tampines', 'woodlands', 'punggol', 'jurong-lake'] as const;
export const DEEPAVALI_LAYOUTS: Readonly<Record<string, DeepavaliLayout>> = {
  ...Object.fromEntries(TOWNS.map(id => [id, { decks: LUNAR_LAYOUTS[id].decks }])),
  'little-india': {
    // The district's own three arches stay where they are, and the frames are hung between them.
    frames: { path: planPath(littleIndiaStreet('serangoon')), half: 6.8, every: 11, height: 7.7, from: 46, to: 408, room: 6 },
    arches: [160, 22, -92], gateways: [{ z: 170, height: 7.4 }],
    garlands: [{ path: planPath(littleIndiaStreet('campbell')), every: 4, height: 6.3, from: 14, to: 100, half: 8.6 }, { path: planPath(littleIndiaStreet('kerbau')), every: 5, height: 6.3, from: 14, to: 40, half: 7.5 }],
    kolam: [{ x: -62, z: 52, size: 1.7 }, { x: -26, z: 58, size: 1.7 }, { x: 15, z: 55, size: 1.6 }, { x: -150, z: -10, size: 2.1 }],
  },
};

/** Every so many metres along a line on the plan, with the turn that lies a thing across it. */
function walked(path: readonly PlanPoint[], from: number, to: number, every: number) {
  const out: { x: number; z: number; yaw: number }[] = []; let gone = 0, next = from;
  for (let i = 1; i < path.length; i++) { const [ax, az] = path[i - 1], [bx, bz] = path[i], length = Math.hypot(bx - ax, bz - az); for (; next <= Math.min(gone + length, to); next += every) { const f = (next - gone) / (length || 1); out.push({ x: ax + (bx - ax) * f, z: az + (bz - az) * f, yaw: Math.atan2(bx - ax, bz - az) }); } gone += length; }
  return out;
}
/** Puts up a district's Deepavali (docs/WORLD-EVENTS.md). Little India's follows photographs of Serangoon Road in 2026. */
export function createDeepavaliLights(scene: THREE.Scene, layout: DeepavaliLayout, ground: (x: number, z: number) => number = () => 0, obstacles: readonly Obstacle[] = []): ChristmasLights {
  const kit = createLightUpKit('deepavali-lights', scene, ground, obstacles), posts: Spot[] = []; let strings = 0;
  // Flowers and coloured rice are not lit from inside, so they go down with the daylight, though never so far that their colours are lost. The rice
  // is pulled towards the camera past everything else that is laid flat on the ground.
  const cloth = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), rice = new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -14, polygonOffsetUnits: -14 }), matrix = new THREE.Matrix4(), scale = new THREE.Vector3(); kit.keep(0, [], cloth, rice);
  const lay = (made: Silks, spots: readonly Spot[], name: string, paint = cloth) => {
    const geometry = made.geometry(); if (!spots.length) { geometry.dispose(); return; } const mesh = new THREE.InstancedMesh(geometry, paint, spots.length); mesh.name = name;
    spots.forEach((s, i) => mesh.setMatrixAt(i, matrix.makeRotationY(s.yaw).scale(scale.setScalar(s.size ?? 1)).setPosition(s.x, s.y, s.z))); mesh.computeBoundingSphere(); kit.root.add(mesh); kit.keep(geometry.getAttribute('position').count / 3 * spots.length, [], geometry, mesh);
  };
  if (layout.frames) {
    const run = layout.frames, spots: Spot[] = [], { half } = run, fine = walked(run.path, 0, 1e4, 1), nearest = (z: number) => fine.reduce((best, q) => Math.abs(q.z - z) < Math.abs(best.z - z) ? q : best);
    const arches = (layout.arches ?? []).map(nearest), gates = (layout.gateways ?? []).map(g => ({ ...nearest(g.z), height: g.height }));
    for (const { x, z, yaw } of walked(run.path, run.from, run.to, run.every)) {
      if ([...arches, ...gates].some(p => Math.hypot(p.x - x, p.z - z) < run.room)) continue;
      const ends = [-1, 1].map(side => ({ x: x + Math.cos(yaw) * side * half, z: z - Math.sin(yaw) * side * half }));
      spots.push({ x, y: ground(x, z) + run.height, z, yaw }); for (const e of ends) if (kit.clear(e.x, e.z)) posts.push({ ...e, y: ground(e.x, e.z), yaw }); kit.pool(x, z, run.height, 12, .6);
    }
    strings += spots.length; kit.stand(streetFrame(half), spots, 'frames'); kit.stand(lampPost(run.height + .9), posts, 'posts');
    kit.stand(archTrim(), arches.map(p => ({ x: p.x, y: ground(p.x, p.z), z: p.z, yaw: p.yaw })), 'arches'); for (const p of [...arches, ...gates]) kit.pool(p.x, p.z, 8, 14, .9);
    for (const p of gates) { kit.stand(gateway(half + .3, p.height), [{ x: p.x, y: ground(p.x, p.z), z: p.z, yaw: p.yaw }], 'gateway'); strings++; }
  }
  for (const run of layout.garlands ?? []) {
    const spots = walked(run.path, run.from, run.to, run.every).map(({ x, z, yaw }, i) => ({ x, y: ground(x, z) + run.height + (i % 2) * .5, z, yaw })); strings += spots.length;
    lay(flowerGarland(run.half, 1.1, 9), spots, 'flowers');
    // A thread of small warm bulbs goes along with the flowers.
    for (const p of spots) { for (let i = 0; i <= 40; i++) { const u = i / 20 - 1; kit.glows.push({ x: p.x + Math.cos(p.yaw) * u * run.half, y: p.y - 1.1 * (1 - u * u) + .12, z: p.z - Math.sin(p.yaw) * u * run.half, size: .34, color: i % 4 ? '#ffb84a' : '#ff6ac0' }); } } spots.forEach((p, i) => { if (i % 2) kit.pool(p.x, p.z, 5, 9, .5); });
  }
  const drawn: Spot[] = (layout.kolam ?? []).map(k => ({ x: k.x, y: ground(k.x, k.z) + .03, z: k.z, yaw: 0, size: k.size }));
  // A void deck: garlands and card peacocks under the ceiling, and a kolam on the floor.
  const deckFlowers: Spot[] = [], birds: Spot[] = [];
  for (const { x, z, along: yaw, length, ceiling } of layout.decks ?? []) {
    const base = ground(x, z), y = base + ceiling - .1, at = (a: number, b: number) => ({ x: x + Math.cos(yaw) * a + Math.sin(yaw) * b, z: z - Math.sin(yaw) * a + Math.cos(yaw) * b });
    for (const b of [-1.5, 1.5]) for (const a of [-.25, .25]) deckFlowers.push({ ...at(a * length, b), y, yaw, size: .5 });
    for (let i = 0; i <= 26; i++) { const p = at((i / 26 - .5) * length, 0); kit.glows.push({ ...p, y: y - .14 * Math.abs(Math.sin(i / 26 * Math.PI * 3)), size: .36, color: ['#ffb84a', '#ff6ac0', '#8f7bff'][i % 3] }); }
    for (const [i, a] of [-.3, 0, .3].entries()) birds.push({ ...at(a * length, 0), y: y - .05, yaw: yaw + [.5, 1.9, -.5][i], size: .27 }); drawn.push({ x, y: base + .02, z, yaw: 0, size: 1.15 }); kit.pool(x, z, Math.min(2.4, ceiling - .3), 7, .55);
  }
  lay(flowerGarland(4, .7, 7), deckFlowers, 'deck-flowers'); lay(cardPeacock(), birds, 'peacocks');
  lay(kolam(), drawn, 'kolam', rice); kit.stand(clayLamps(), drawn.map(d => ({ ...d, tall: 1 / (d.size ?? 1) * 1.2 })), 'clay-lamps'); for (const d of layout.kolam ?? []) kit.pool(d.x, d.z, 1.5, 4, .5);
  const made = kit.finish(strings);
  return { ...made, beside: !layout.frames, update(time, night, reduced, fog) { made.update(time, night, reduced, fog); cloth.color.setScalar(.95 - .3 * night); rice.color.setScalar(.92 - .42 * night); } };
}
