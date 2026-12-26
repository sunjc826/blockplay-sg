import * as THREE from 'three';
import type { ChristmasLights } from './christmas-lights';
import { createLightUpKit, type Spot } from './light-up-kit';
import { LUNAR_ANIMALS, zodiacOf } from './lunar-animals';
import type { LunarLayout } from './lunar-layouts';
import { beam, blossomTree, column, deckSet, flower, blossomString, lanternString, lanternTower, lionOnPoles, lotus, motif, orangePot, paperPrint, papers, roundLantern, silks, swag, WORD_HEIGHT, wordRing } from './lunar-pieces';
import { insideFootprint, type Obstacle } from './region-collision';
import { lunarYear } from './world-events';

/**
 * Puts up a district's Lunar New Year (docs/WORLD-EVENTS.md): the pieces in lunar-pieces.ts, where lunar-layouts.ts says, with the year's animal in the
 * middle. Chinatown's, the void decks and Raffles Place's words of light follow photographs of the real ones. Nothing here
 * has a collider, so whatever stands within reach of a player is thin enough to see round.
 */
const GOLD = '#ffc545', BRIGHT = ['#ff6fa3', '#ffd23f', '#3fd0c0', '#ff8a3a'];

export function createLunarLights(scene: THREE.Scene, layout: LunarLayout, ground: (x: number, z: number) => number = () => 0, obstacles: readonly Obstacle[] = [], year = lunarYear(Date.now())): ChristmasLights {
  const kit = createLightUpKit('lunar-lights', scene, ground, obstacles), { root, glows, pool, stand, on, along } = kit; let strung = 0;
  /** The side of a building, and not of a car or a planter that was never given a height. */
  const walls = obstacles.filter(o => o.maxX - o.minX > 3 && o.maxZ - o.minZ > 3), walled = (x: number, z: number) => walls.some(o => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ && (o.maxY ?? 99) > ground(x, z) + 5 && (o.minY ?? -99) < ground(x, z) + 3 && (!o.footprint || insideFootprint(o.footprint, x, z)));
  const columns: Spot[] = [], poles: Spot[] = [], lanterns: Spot[] = [], bright: Spot[] = [], wires = silks();
  const wire = (a: THREE.Vector3, b: THREE.Vector3) => wires.add(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, .012, 3), '#5b2c20');
  for (const run of layout.streets ?? []) {
    // Both of its posts have to stand clear of a road, a crossing and a wall.
    const spots: Spot[] = []; let half = 0;
    for (const { x, z, yaw, half: kerb } of along(run.street, run.from, run.to, run.every)) {
      half = kerb + .8; const ends = [-1, 1].map(side => ({ x: x + Math.cos(yaw) * side * half, z: z - Math.sin(yaw) * side * half }));
      if (ends.some(e => !kit.clear(e.x, e.z))) continue;
      spots.push({ x, y: ground(x, z) + run.height, z, yaw }); for (const e of ends) (run.columns ? columns : poles).push({ ...e, y: ground(e.x, e.z), yaw, tall: run.columns ? 1 : run.height + .15 }); pool(x, z, run.height, 12, .55);
    }
    strung += spots.length; if (spots.length) stand(run.hang === 'beam' ? beam(half) : run.hang === 'blossom' ? blossomString(half) : lanternString(half), spots, run.hang);
  }
  for (const { x, z, yaw, half } of layout.arches ?? []) { strung++; stand(beam(half), [{ ...on(x, z, yaw), y: ground(x, z) + 5.4 }], 'arch'); for (const side of [-1, 1]) columns.push({ ...on(x + Math.cos(yaw) * side * half, z - Math.sin(yaw) * side * half, yaw), tall: 5.4 / 7 }); pool(x, z, 5, 10, .7); }
  for (const { from: [ax, az], to: [bx, bz], height = 4.8, bright: coloured } of layout.strings ?? []) {
    const length = Math.hypot(bx - ax, bz - az), spans = Math.max(1, Math.round(length / 14)), each = length / spans, n = Math.max(3, Math.round(each / 2.3)); strung += spans;
    for (let k = 0; k <= spans; k++) poles.push({ ...on(ax + (bx - ax) * k / spans, az + (bz - az) * k / spans), size: 1, tall: height + .1 });
    for (let k = 0; k < spans; k++) {
      const at = (t: number) => { const f = (k + t) / spans, x = ax + (bx - ax) * f, z = az + (bz - az) * f, low = (k + Math.round(t)) / spans, base = ground(ax + (bx - ax) * low, az + (bz - az) * low); return new THREE.Vector3(x, base + height - .55 * 4 * t * (1 - t), z); };
      for (let i = 0; i < 10; i++) wire(at(i / 10), at((i + 1) / 10));
      for (let i = 0; i < n; i++) { const p = at((i + .5) / n); (coloured ? bright : lanterns).push({ x: p.x, y: p.y - .42, z: p.z, yaw: i, size: 1 }); }
      const p = at(.5); pool(p.x, p.z, 4, 9, .45);
    }
  }
  const hanging = silks(); roundLantern(hanging, 0, 0, 0, .34); hanging.box(.012, .16, .012, 0, .36, 0, '#5b2c20'); stand(hanging, lanterns, 'strings');
  // Pale silk, for each lantern's own colour to tint.
  const plain = silks(); plain.add(new THREE.SphereGeometry(.34, 10, 6).scale(1, .84, 1), '#ffffff'); for (const side of [-1, 1]) plain.add(new THREE.CylinderGeometry(.12, .12, .05, 8).translate(0, side * .29, 0), '#fff2c8'); plain.box(.012, .16, .012, 0, .36, 0, '#8a7a5a'); plain.glows.push({ x: 0, y: 0, z: 0, size: 1.5, color: '#ffffff' }); stand(plain, bright, 'bright-strings', BRIGHT);
  if (lanterns.length || bright.length) stand(wires, [{ x: 0, y: 0, z: 0, yaw: 0 }], 'wires');
  const pole = silks(); pole.add(new THREE.CylinderGeometry(.04, .055, 1, 6).translate(0, .5, 0), '#7a2320'); stand(pole, poles, 'posts'); stand(column(7), columns, 'columns');
  // Shopfronts: walk out from the kerb to the first real wall, and hang the cloth flat on it, turned as the wall is.
  const swags: Spot[] = [];
  for (const run of layout.fronts ?? []) for (const { x, z, yaw, half } of along(run.street, run.from, run.to, run.every ?? 5.5)) {
    const wall = (shift: number) => { const ox = x + Math.sin(yaw) * shift, oz = z + Math.cos(yaw) * shift; for (let d = half + .5; d < half + (run.reach ?? 9); d += .1) { const px = ox + Math.cos(yaw) * run.side * d, pz = oz - Math.sin(yaw) * run.side * d; if (walled(px, pz)) return d; } return null; };
    const [a, b, c] = [wall(-1.9), wall(0), wall(1.9)]; if (a === null || b === null || c === null || Math.abs(a - c) > .9 || Math.abs((a + c) / 2 - b) > .3) continue;
    const d = Math.min(b, (a + c) / 2) - .12; swags.push({ x: x + Math.cos(yaw) * run.side * d, y: ground(x + Math.cos(yaw) * run.side * d, z - Math.sin(yaw) * run.side * d) + run.height, z: z - Math.sin(yaw) * run.side * d, yaw: yaw - run.side * (Math.PI / 2) + Math.atan2(c - a, 3.8) * run.side });
    if (swags.length % 2) pool(swags.at(-1)!.x, swags.at(-1)!.z, 3, 6, .35);
  }
  stand(swag(), swags, 'swags');
  // Curtains of fairy lights: warm drops of uneven length on a wire that sags, and a motif in the middle of every other one.
  const motifs: Spot[][] = [[], [], []]; let n = 0;
  for (const run of layout.curtains ?? []) {
    const [ax, az] = run.from, [bx, bz] = run.to, length = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az);
    for (let s = 0; s <= length + .01; s += run.every, n++) {
      const x = ax + (bx - ax) * s / length, z = az + (bz - az) * s / length, base = ground(x, z) + run.height; strung++;
      for (let i = 0, k = Math.round(run.half * 2 / .26); i <= k; i++) {
        const u = (i / k * 2 - 1) * run.half, top = base - .55 * (1 - (u / run.half) ** 2) - .05, drop = .5 + 1.5 * ((i * .618034 + n * .37) % 1);
        for (let d = 0; d <= drop; d += .2) glows.push({ x: x + Math.cos(yaw) * u, y: top - d, z: z - Math.sin(yaw) * u, size: .25, color: (i + n) % 6 ? '#ffb338' : '#ffd98a' });
      }
      if (n % 2) motifs[(n >> 1) % 3].push({ x: x + Math.cos(yaw) * ((n >> 1) % 2 ? 1.6 : -1.6), y: base - 1.9, z: z - Math.sin(yaw) * ((n >> 1) % 2 ? 1.6 : -1.6), yaw });
      pool(x, z, 6, 8, .4);
    }
  }
  motifs.forEach((spots, k) => { if (spots.length) stand(motif(k), spots, 'motifs'); });
  // The lanterns that hang there all year, lit: a little larger than the plain ones, which are inside them.
  const hung = (scene.userData.lanterns ?? []) as readonly (readonly [number, number, number])[], big = silks(); roundLantern(big, 0, 0, 0, .56, 12);
  stand(big, hung.map(([x, y, z]) => ({ x, y, z, yaw: 0 })), 'hung-lanterns');

  if (layout.blossoms) { stand(blossomTree(), layout.blossoms.map(([x, z], i) => on(x, z, i * 1.9, .95 + i % 3 * .1)), 'blossoms'); for (const [x, z] of layout.blossoms) pool(x, z, 3.2, 6, .5); }
  if (layout.oranges) { stand(orangePot(), layout.oranges.map(([x, z], i) => on(x, z, i)), 'oranges'); }
  if (layout.towers) { stand(lanternTower(), layout.towers.map(t => on(t.x, t.z, 0, t.size)), 'towers'); for (const t of layout.towers) pool(t.x, t.z, 5, 12, .9); }
  if (layout.lotus) { const { y, at } = layout.lotus; stand(lotus(), at.map(([x, z], i) => ({ x, y, z, yaw: i * 2.4, size: 1.05 + i % 3 * .25 })), 'lotus'); }
  if (layout.lion) { const { x, z, yaw } = layout.lion; stand(lionOnPoles(), [on(x, z, yaw)], 'lion'); pool(x, z, 5, 10, .9); }
  const paper = papers();
  if (layout.words) { stand(wordRing(), layout.words.map(w => on(w.x, w.z, w.yaw, w.size)), 'words'); for (const { x, z, yaw, word, size = 1 } of layout.words) { paper.word(x, ground(x, z) + WORD_HEIGHT * size, z, 2.5 * size, yaw, word); pool(x, z, 4, 9 * size, .8); } }
  for (const homemade of [true, false]) for (const length of new Set((layout.decks ?? []).map(d => d.length))) stand(deckSet(length, homemade), (layout.decks ?? []).filter(d => !!d.homemade === homemade && d.length === length).map(d => ({ ...on(d.x, d.z, d.along), y: ground(d.x, d.z) + d.ceiling - .04 })), 'decks');
  const pots: Spot[] = []; for (const [n, { x, z, along: yaw, length, ceiling }] of (layout.decks ?? []).entries()) {
    const at = (a: number, b: number) => [x + Math.cos(yaw) * a + Math.sin(yaw) * b, z - Math.sin(yaw) * a + Math.cos(yaw) * b] as const, y = ground(x, z) + ceiling - .06, half = length / 2;
    for (const [i, [a, b]] of ([[-half, -1.5], [-half, 1.5], [half, -1.5], [half, 1.5]] as const).entries()) { const [px, pz] = at(a, b); paper.couplet(px, y - .66, pz, 1.3, yaw + Math.PI / 2, i + n); }
    for (const [i, a] of [-half * .5, 0, half * .5].entries()) { const [px, pz] = at(a, -1.75); paper.diamond(px, y - .45, pz, .72, yaw, i); }
    for (const b of [-1.1, 1.1]) { const [px, pz] = at(half - .3, b); pots.push(on(px, pz)); } pool(x, z, Math.min(2.4, ceiling - .3), 7, .5);
  }
  stand(orangePot(), pots, 'oranges');
  const print = paper.empty ? null : paperPrint();
  if (print) { const geometry = paper.geometry(), sheet = new THREE.MeshBasicMaterial({ map: print, alphaTest: .4 }), mesh = new THREE.Mesh(geometry, sheet); mesh.name = 'papers'; kit.keep(geometry.getAttribute('position').count / 3, [sheet], print, geometry); root.add(mesh); }

  // The year's animal, on a low red step with flowers at its feet, or a tower of lanterns for a year whose animal is not made yet.
  const make = LUNAR_ANIMALS[zodiacOf(year)], stands = (layout.animals ?? []).map(a => on(a.x, a.z, a.yaw, a.size));
  if (stands.length) {
    const feet = silks(); feet.box(7.4, .34, 3.2, -.3, .17, 0, '#b5161b'); feet.box(7.5, .05, 3.3, -.3, .33, 0, GOLD);
    for (let i = 0; i < 15; i++) { const a = i * 2.399963, px = -.3 + Math.cos(a) * 3.2, pz = Math.sin(a) * 1.25; if (Math.abs(pz) < .75 && Math.abs(px) < 3) continue; flower(feet, px, .62, pz, .34 + i % 3 * .06, i % 2 ? '#ff7d9c' : '#b48bff'); feet.add(new THREE.SphereGeometry(1, 6, 4).scale(.36, .14, .3).translate(px, .45, pz), '#2f9a3f'); }
    if (make) {
      const animal = make(), matrix = new THREE.Matrix4(), scale = new THREE.Vector3();
      for (const { geometry, map } of animal.parts) {
        const paint = new THREE.MeshBasicMaterial({ vertexColors: true, map, side: THREE.DoubleSide }), mesh = new THREE.InstancedMesh(geometry, paint, stands.length); mesh.name = 'animal'; kit.keep(0, [paint], geometry, mesh, ...(map ? [map] : []));
        stands.forEach((s, i) => mesh.setMatrixAt(i, matrix.makeRotationY(s.yaw).scale(scale.setScalar(s.size!)).setPosition(s.x, s.y + .3 * s.size!, s.z))); mesh.computeBoundingSphere(); root.add(mesh);
      }
      kit.keep(animal.triangles * stands.length, []); feet.glows.push(...animal.glows);
    } else stand(lanternTower(), stands.map(s => ({ ...s, y: s.y + .3 * s.size! })), 'year-tower');
    stand(feet, stands, 'step'); for (const s of stands) pool(s.x, s.z, 5 * s.size!, 5 + 10 * s.size!, 1);
  }
  return kit.finish(strung);
}
