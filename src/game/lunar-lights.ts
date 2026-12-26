import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lightPoints, type ChristmasLights, type Glow } from './christmas-lights';
import type { KerbedStreets } from './kerbed-streets';
import { buildGoat } from './lunar-goat';
import { insideFootprint, type Obstacle } from './region-collision';
import type { StreetLamp } from './world-night-lights';

/**
 * A district's Lunar New Year (docs/WORLD-EVENTS.md). Chinatown's follows photographs of its street light-ups: scalloped red beams topped with
 * flowers and hung with pale lanterns over New Bridge Road, a lit red column at each end of them, curtains of fairy lights
 * over the stall streets, round lanterns everywhere, and the year's animal as one great lantern. Nothing here has a collider, so whatever stands within
 * reach of a player is thin enough to see round.
 */
export interface LunarLayout {
  /** Roads with a lit beam across every so often, or a string of round lanterns. */
  streets: readonly { street: string; hang: 'beam' | 'lanterns'; every: number; height: number; from: number; to: number }[];
  /** Walks with fairy lights over them: the middle line's ends, how wide and high, and how often a curtain hangs across. */
  curtains: readonly { from: readonly [number, number]; to: readonly [number, number]; half: number; height: number; every: number }[];
  animal: { x: number; z: number; yaw: number };
}
export const LUNAR_LAYOUTS: Readonly<Record<string, LunarLayout>> = {
  chinatown: {
    streets: [{ street: 'new-bridge-road', hang: 'beam', every: 19, height: 7.2, from: 40, to: 420 }, { street: 'south-bridge-road', hang: 'lanterns', every: 17, height: 7, from: 40, to: 420 }],
    curtains: [{ from: [-49, -15], to: [23, -15], half: 6.3, height: 9.35, every: 6 }, { from: [-49, 80], to: [23, 80], half: 6.3, height: 9.35, every: 6 }],
    animal: { x: -112.5, z: 78, yaw: -Math.PI / 2 },
  },
};
const RED = '#e01b1f', HOT = '#ff5a1c', GOLD = '#ffc545', PALE = '#efe4ff', LEAF = '#2f9a3f', PINK = '#ff8fae';
type Spot = { x: number; y: number; z: number; yaw: number };
type Paint = (x: number, y: number, z: number) => string;

/** Pieces of lit silk gathered into one coloured mesh. */
function silks() {
  const parts: THREE.BufferGeometry[] = [], glows: Glow[] = [];
  const add = (geometry: THREE.BufferGeometry, color: string | Paint) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.getAttribute('position'), out = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { c.set(typeof color === 'string' ? color : color(p.getX(i), p.getY(i), p.getZ(i))); out.set([c.r, c.g, c.b], i * 3); }
    g.deleteAttribute('uv'); g.deleteAttribute('normal'); g.setAttribute('color', new THREE.BufferAttribute(out, 3)); parts.push(g);
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string | Paint) => add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color);
  return { glows, add, box, geometry() { const g = mergeGeometries(parts, false)!; parts.forEach(p => p.dispose()); return g; } };
}
/** A round lantern: ribbed silk, gold caps and a tassel. */
function roundLantern(s: ReturnType<typeof silks>, x: number, y: number, z: number, r: number, detail = 10) {
  s.add(new THREE.SphereGeometry(r, detail, 6).scale(1, .84, 1).translate(x, y, z), (_x, py) => { const v = Math.abs(py - y) / (r * .84); return v > .8 ? '#c01016' : v > .35 ? '#f0281e' : '#ff5526'; });
  for (const side of [-1, 1]) s.add(new THREE.CylinderGeometry(r * .36, r * .36, r * .16, 8).translate(x, y + side * r * .86, z), GOLD);
  s.add(new THREE.CylinderGeometry(r * .05, r * .14, r * .95, 5).translate(x, y - r * 1.4, z), '#e8202a'); s.glows.push({ x, y, z, size: r * 4.6, color: '#ff4a22' });
}
/** Five petals and an eye on each face, so one does for both sides. */
function flower(s: ReturnType<typeof silks>, x: number, y: number, z: number, r: number, color: string) {
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 + x; s.add(new THREE.SphereGeometry(1, 6, 3).scale(r * .4, r * .58, r * .3).translate(0, r * .52, 0).rotateZ(a).translate(x, y, z), i % 2 ? color : '#ffb9c8'); }
  for (const side of [-1, 1]) s.add(new THREE.SphereGeometry(r * .26, 5, 3).translate(x, y, z + side * r * .24), '#ffe27a');
}
/** A beam across a road: two swags of red silk with a gold hem, a round of light at each end and the middle, flowers along the top, and pale cubes below. */
function beam(half: number) {
  const s = silks(), at = (x: number) => .55 * Math.abs(Math.cos(x / half * Math.PI)) ** 1.6 - .28, N = 48, depth = .22;
  for (let i = 0; i < N; i++) {
    const x0 = (i / N * 2 - 1) * half, x1 = ((i + 1) / N * 2 - 1) * half, y0 = at(x0), y1 = at(x1), slab = (lo: number, hi: number, d: number, color: string) => {
      const g = new THREE.BoxGeometry(x1 - x0, 1, d * 2), p = g.getAttribute('position'); for (let k = 0; k < p.count; k++) { const right = p.getX(k) > 0, up = p.getY(k) > 0; p.setXYZ(k, right ? x1 : x0, (right ? y1 : y0) + (up ? hi : lo), p.getZ(k)); } s.add(g, color); };
    // Bulbs stand upright inside the silk, so it is lit in bars.
    slab(-.3, .3, depth, i % 2 ? RED : HOT); slab(-.38, -.3, depth + .03, GOLD); slab(.3, .36, depth + .03, GOLD);
    if (i % 2 === 0) s.glows.push({ x: x0, y: y0, z: 0, size: 1.5, color: '#ff3a18' });
  }
  for (const x of [-half, 0, half]) for (const side of [-1, 1]) {
    const z = side * (depth + .1), y = at(x); s.add(new THREE.CylinderGeometry(.62, .62, .1, 20).rotateX(Math.PI / 2).translate(x, y, z), RED);
    s.add(new THREE.TorusGeometry(.6, .06, 4, 16).translate(x, y, z), GOLD); s.add(new THREE.TorusGeometry(.26, .05, 4, 10).translate(x, y, z + side * .06), GOLD);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; s.add(new THREE.BoxGeometry(.06, .26, .05).translate(0, .43, 0).rotateZ(a).translate(x, y, z + side * .06), GOLD); }
    s.glows.push({ x, y, z, size: 2.6, color: '#ff6a24' });
  }
  const blooms = Math.round(half * 1.7); for (let i = 0; i < blooms; i++) {
    const x = ((i + .5) / blooms * 2 - 1) * (half - .7), y = at(x) + .5, big = i % 3 === 1;
    flower(s, x, y + (big ? .16 : 0), 0, big ? .44 : .32, i % 2 ? PINK : '#ff6d74');
    for (const dx of [-.34, .34]) s.add(new THREE.SphereGeometry(1, 5, 4).scale(.3, .13, .16).rotateZ(dx * 2).translate(x + dx, y - .1, 0), LEAF); s.glows.push({ x, y, z: 0, size: 1, color: '#ff8a7a' });
  }
  for (const f of [-.78, -.4, 0, .4, .78]) { const x = f * half, y = at(x) - 1.25; s.box(.02, .95, .02, x, y + .72, 0, '#7a4a34'); s.box(.52, .52, .52, x, y, 0, (_x, py) => Math.abs(py - y) > .25 ? '#d9c4f4' : PALE); for (const e of [-.27, .27]) s.box(.57, .04, .57, x, y + e, 0, '#b483d8'); s.glows.push({ x, y, z: 0, size: 1.9, color: '#cda8ff' }); }
  return s;
}
/** A string of round lanterns over a road, a coin between each two. */
function lanternString(half: number) {
  const s = silks(), sag = (x: number) => -.8 * (1 - (x / half) ** 2), n = 5;
  for (let i = 0; i < 16; i++) { const a = (i / 16 * 2 - 1) * half, b = ((i + 1) / 16 * 2 - 1) * half, g = new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(a, sag(a), 0), new THREE.Vector3(b, sag(b), 0)), 1, .015, 3); s.add(g, '#5b2c20'); }
  for (let i = 0; i < n; i++) { const x = ((i + .5) / n * 2 - 1) * half; roundLantern(s, x, sag(x) - .72, 0, .52); }
  for (let i = 1; i < n; i++) { const x = (i / n * 2 - 1) * half, y = sag(x) - .42; s.add(new THREE.TorusGeometry(.24, .07, 5, 16).translate(x, y, 0), GOLD); s.add(new THREE.BoxGeometry(.15, .15, .05).translate(x, y, 0), '#ff9f2a'); s.glows.push({ x, y, z: 0, size: 1, color: GOLD }); }
  return s;
}
/** What holds a beam up: thin legs to above head height, and a column of lit red silk on them. */
function column(height: number) {
  const s = silks(), low = 2.7, top = height + .9;
  for (const [x, z] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) s.box(.035, top, .035, x, top / 2, z, '#8a1c1a');
  for (let y = .5; y < low; y += .55) for (const r of [0, 1]) s.add(new THREE.BoxGeometry(.36, .02, .02).rotateZ(y % 1.1 > .55 ? .6 : -.6).translate(0, y, .17).rotateY(r * Math.PI / 2), '#8a1c1a');
  for (let y = low; y < top - .3; y += .3) s.box(.3, .26, .3, 0, y + .15, 0, Math.round((y - low) / .3) % 2 ? RED : HOT);
  s.box(.42, .07, .42, 0, low, 0, GOLD); s.box(.42, .07, .42, 0, top - .28, 0, GOLD); for (let y = low + .4; y < top; y += .8) s.glows.push({ x: 0, y, z: 0, size: 1.6, color: '#ff3a18' });
  return s;
}
/** Small motifs of lit wire that hang among the fairy lights: a mandarin orange, a coin and a red packet. */
function motif(kind: number) {
  const s = silks();
  if (kind === 0) { s.add(new THREE.SphereGeometry(.42, 12, 8).scale(1, .9, 1), (_x, y) => y > .2 ? '#ffb02e' : '#ff8a12'); for (const side of [-1, 1]) s.add(new THREE.SphereGeometry(1, 6, 4).scale(.26, .09, .13).rotateZ(side * .5).translate(side * .2, .45, 0), LEAF); s.glows.push({ x: 0, y: 0, z: 0, size: 2, color: '#ff9a2a' }); }
  if (kind === 1) { s.add(new THREE.TorusGeometry(.36, .1, 6, 22), GOLD); s.box(.24, .24, .08, 0, 0, 0, '#ff8f1f'); s.glows.push({ x: 0, y: 0, z: 0, size: 2, color: GOLD }); }
  if (kind === 2) { s.box(.5, .74, .1, 0, 0, 0, RED); for (const side of [-1, 1]) { s.add(new THREE.CylinderGeometry(.13, .13, .03, 12).rotateX(Math.PI / 2).translate(0, .04, side * .06), GOLD); s.box(.5, .035, .03, 0, .2, side * .05, GOLD); } s.glows.push({ x: 0, y: 0, z: 0, size: 2, color: '#ff4a2a' }); }
  return s;
}

export function createLunarLights(scene: THREE.Scene, layout: LunarLayout, ground: (x: number, z: number) => number = () => 0, obstacles: readonly Obstacle[] = []): ChristmasLights {
  const root = new THREE.Group(); root.name = 'lunar-lights';
  const owned: { dispose(): void }[] = [], glows: Glow[] = [], lamps: StreetLamp[] = [], silk = new THREE.MeshBasicMaterial({ vertexColors: true }), shell: THREE.MeshBasicMaterial[] = [silk]; owned.push(silk);
  let triangles = 0, strung = 0;
  const pool = (x: number, z: number, height: number, reach: number, power: number) => { lamps.push({ x, z, y: ground(x, z), dx: 0, dz: 0, height, reach, power }); };
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
  const stand = (made: ReturnType<typeof silks>, spots: readonly Spot[], name: string) => {
    if (!spots.length) return;
    const geometry = made.geometry(), mesh = new THREE.InstancedMesh(geometry, silk, spots.length); mesh.name = name; owned.push(geometry, mesh);
    spots.forEach((s, i) => { matrix.compose(v.set(s.x, s.y, s.z), turn.setFromAxisAngle(up, s.yaw), one); mesh.setMatrixAt(i, matrix); for (const g of made.glows) { v.set(g.x, g.y, g.z).applyMatrix4(matrix); glows.push({ ...g, x: v.x, y: v.y, z: v.z }); } });
    mesh.computeBoundingSphere(); root.add(mesh); triangles += geometry.getAttribute('position').count / 3 * spots.length;
  };
  const streets = scene.userData.kerbedStreets as KerbedStreets | undefined, footway = (x: number, z: number) => !streets || streets.height(x, z) > -.01 && !streets.crossingAt(x, z, .3), built = (x: number, z: number) => obstacles.some(o => x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ && (o.maxY ?? 99) > ground(x, z) + .5 && (o.minY ?? -99) < ground(x, z) + 7 && (!o.footprint || insideFootprint(o.footprint, x, z)));
  const columns: Spot[] = [];
  for (const run of layout.streets) {
    const street = streets?.streets.find(s => s.id === run.street); if (!street) continue;
    const line = street.line, half = street.width / 2 + .8, spots: Spot[] = []; let gone = 0, next = run.from;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], length = Math.hypot(bx - ax, bz - az);
      for (; next <= Math.min(gone + length, run.to); next += run.every) {
        const f = (next - gone) / (length || 1), x = ax + (bx - ax) * f, z = az + (bz - az) * f, yaw = Math.atan2(bx - ax, bz - az), ends = [-1, 1].map(side => ({ x: x + Math.cos(yaw) * side * half, z: z - Math.sin(yaw) * side * half }));
        if (ends.some(e => !footway(e.x, e.z) || built(e.x, e.z))) continue;
        spots.push({ x, y: ground(x, z) + run.height, z, yaw }); for (const e of ends) columns.push({ ...e, y: ground(e.x, e.z), yaw }); pool(x, z, run.height, 12, .55);
      }
      gone += length;
    }
    strung += spots.length; stand(run.hang === 'beam' ? beam(half) : lanternString(half), spots, run.hang);
  }
  stand(column(7), columns, 'posts');
  // Curtains of fairy lights: warm drops of uneven length on a wire that sags, and a motif in the middle of every other one.
  const motifs: Spot[][] = [[], [], []]; let n = 0;
  for (const run of layout.curtains) {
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
  motifs.forEach((spots, k) => stand(motif(k), spots, 'motifs'));
  // The lanterns that hang there all year, lit: a little larger than the plain ones, which are inside them.
  const hung = (scene.userData.lanterns ?? []) as readonly (readonly [number, number, number])[], big = silks(); roundLantern(big, 0, 0, 0, .56, 12);
  stand(big, hung.map(([x, y, z]) => ({ x, y, z, yaw: 0 })), 'hung-lanterns');
  // The animal, on a low red step with flowers at its feet.
  const { x, z, yaw } = layout.animal, y = ground(x, z), spot: Spot[] = [{ x, y, z, yaw }], goat = buildGoat(), animal = new THREE.Group(); animal.name = 'animal'; animal.position.set(x, y + .3, z); animal.rotation.y = yaw; root.add(animal);
  for (const { geometry, map } of goat.parts) { const paint = new THREE.MeshBasicMaterial({ vertexColors: true, map, side: THREE.DoubleSide }); shell.push(paint); owned.push(geometry, paint); if (map) owned.push(map); animal.add(new THREE.Mesh(geometry, paint)); }
  triangles += goat.triangles;
  const feet = silks(); feet.box(7.4, .34, 3.2, -.3, .17, 0, '#b5161b'); feet.box(7.5, .05, 3.3, -.3, .33, 0, GOLD);
  for (let i = 0; i < 15; i++) { const a = i * 2.399963, px = -.3 + Math.cos(a) * 3.2, pz = Math.sin(a) * 1.25; if (Math.abs(pz) < .75 && Math.abs(px) < 3) continue; flower(feet, px, .62, pz, .34 + i % 3 * .06, i % 2 ? '#ff7d9c' : '#b48bff'); feet.add(new THREE.SphereGeometry(1, 6, 4).scale(.36, .12, .3).translate(px, .42, pz), LEAF); feet.glows.push({ x: px, y: .6, z: pz, size: 1.2, color: '#ff8f9c' }); }
  for (const [gx, gy, size] of [[-1.7, 4.8, 7], [1.2, 4.9, 7], [2.4, 6.3, 4.4]] as const) feet.glows.push({ x: gx, y: gy, z: 0, size, color: '#ff8a1e' });
  stand(feet, spot, 'step'); pool(x, z, 5, 15, 1);

  const shine = lightPoints(glows); owned.push(shine); root.add(shine.lights);
  root.traverse(object => { object.raycast = () => {}; object.userData.fpsEffect = true; });
  return {
    root, lamps, counts: { strings: strung, lights: glows.length, triangles },
    update(time, night, reduced, fog) { for (const paint of shell) paint.color.setScalar(.8 + .75 * night); shine.update(time, night * .62, reduced, fog); },
    dispose() { root.removeFromParent(); owned.forEach(o => o.dispose()); },
  };
}
