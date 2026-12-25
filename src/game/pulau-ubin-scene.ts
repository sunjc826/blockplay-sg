import * as THREE from 'three';

import { createSceneKit } from './scene-kit';
import { mixWater } from './water';
import { createWaterScenery } from './water-scenery';
import { withVerticalPlaces, type PlaceFloor, type VerticalPlace } from './vertical-places';
import { bumboat } from './bumboat';
import { stageCanopy, stageTree } from './stage-props';
import { PULAU_UBIN_STAMPS } from '../data/region-stamps';
import { REGION_SECTORS } from '../data/region-sectors.ts';
import { arenaPoints } from './heartland-streets';
import { PALM_SPECS } from './palm-species';
import type { PlanPoint } from './level-plan';
import { accelerateMeshRaycast } from './mesh-raycast';
import { createUbinKit, hash, pick, type Opening } from './pulau-ubin-props';
import { SEA_FLOOR, UBIN_WATER, buildUbinGround, ubinBedHeight, ubinGroundHeight as ground, ubinPadLevel, type UbinRibbon } from './pulau-ubin-ground';
import {
  PEKAN_QUARRY, PEKAN_QUARRY_WATER, PUAKA_TOP, UBIN_BUILDINGS as B, UBIN_DECKS, UBIN_EXTENT, UBIN_HOUSES, UBIN_LANDINGS, UBIN_LANES, UBIN_PLATFORMS as D, UBIN_PONDS, UBIN_QUARRY, UBIN_QUARRY_WATER, UBIN_RANGE, UBIN_SHELTERS, UBIN_SHORE,
  distanceToLanes, inland, inLot, insidePit, insideWater, lanesNear, lineDistance, onDeck, ubinWaterRows, type Lot,
} from './pulau-ubin-layout';

export const PULAU_UBIN_SPAWN = { x: 0, z: 146, yaw: 0 };
export const PULAU_UBIN_BOUNDS = { ...UBIN_EXTENT, groundHeight: ground };
const MAIN = ['jetty-road', 'village-street', 'quarry-road', 'kampong-lane', 'durian-road', 'west-road', 'north-road', 'east-road', 'inland-road'];
export const PULAU_UBIN_MAP_ROADS = UBIN_LANES.filter(l => MAIN.includes(l.id)).map(l => ({ points: l.points.filter((_, i) => i % 2 === 0 || i === l.points.length - 1).map(([x, z]) => ({ x, z })) }));
/** Where the stage's court is paved, and the square the jetty comes in to. */
export const UBIN_COURT: Lot = { x: -77, z: 138, w: 25, d: 26 }, UBIN_SQUARE: Lot = { x: 0, z: 153.5, w: 42, d: 15 };
/** The rain tree by the crossing: it comes down north-west, over the jetty road. */
export const UBIN_TREE = { x: 7.6, z: 129, heading: -2.21, length: 12 };

/** Shelters a match can bring down: each is a roof on posts, `w` by `d`. */
export const UBIN_SHEDS = [['quarry-shed', -132, -27.4, 8, 5], ['fork-shed', 160, 51, 8, 5], ['orchard-shed', 26, 13, 8, 5]] as const;

const wave = (x: number, z: number) => .5 + .5 * Math.sin(x * .045 + 1.7 * Math.sin(z * .031)) * Math.sin(z * .052 + 1.4 * Math.sin(x * .027 + 1));
/** How thick the trees stand, from 0 to 1: closed forest inland and in the west, glades in it, and open ground where people live. */
function wood(x: number, z: number) {
  if (inland(x, z) < 4 || insidePit(x, z)) return 0;
  if (z > 80 && x > -108 && x < 82) return .13;
  if (Math.abs(x - UBIN_RANGE.x) < UBIN_RANGE.halfX + 1 && z > UBIN_RANGE.far && z < 30) return 0;
  if (x > -38 && x < 78 && z > -14 && z <= 80) return .2;
  if (x > -218 && x < -146 && z > 82) return .1;
  const top = Math.hypot(x - PUAKA_TOP.x, z - PUAKA_TOP.z); if (top < 14) return 0; if (top < 24) return .35;
  const n = wave(x, z); return n < .2 ? .16 : Math.min(.95, .5 + n * .5);
}

/**
 * Pulau Ubin compressed to 540 m by 445 m: the jetty and its village, kampong lanes, two flooded quarries with Puaka
 * Hill over the larger, the old prawn ponds, Ketam's trails and Chek Jawa's boardwalks, built from the `kampong-island`
 * plan (src/plans/pulau-ubin-kampong-island.ts). Named places are stylised counterparts, not surveys (docs/PULAU-UBIN.md).
 */
export function buildPulauUbinScene() {
  const k = createSceneKit({ look: 'nature', background: '#cedfdc', fogNear: 300, fogFar: 1050, shadow: { extent: 285, far: 760 }, module: true });
  const { scene, mat, sign, plant } = k, U = createUbinKit(k), { M, piece, round, stop, spot, on } = U;
  const obstacles = k.obstacles, places: VerticalPlace[] = [];

  // The ground: lanes with worn edges, the paved court and square, and a floor under every roof.
  const LANE = { concrete: ['#b9b2a1', '#8f8a6c'], laterite: ['#b98a5c', '#957250'], trail: ['#a5875f', '#7f6f4c'], rock: ['#a7a093', '#8b8577'] } as const;
  const floor = (f: Lot, color: string, grow = 0): UbinRibbon => { const c = Math.cos(f.yaw ?? 0), s = Math.sin(f.yaw ?? 0), w = f.w / 2 + grow; return { points: [[f.x - w * c, f.z + w * s], [f.x + w * c, f.z - w * s]], width: f.d + grow * 2, color, square: true }; };
  const { cottage, engineHouse, stage, temple, ...rows } = B;
  // Where lanes cross, the harder made lies over the softer, each a little higher than the last so that no two share a plane.
  const TIER = { trail: .095, rock: .105, laterite: .11, concrete: .135 } as const, EARTH = '#a89069', yard = (f: Lot, w: number, d: number, v: number): UbinRibbon => { const c = Math.cos(f.yaw ?? 0), s = Math.sin(f.yaw ?? 0), x = f.x + v * s, z = f.z + v * c; return { points: [[x - w * c, z + w * s], [x + w * c, z - w * s]], width: d, color: EARTH, lift: .035, ragged: 1.1 }; };
  const order = [...UBIN_LANES].sort((a, b) => TIER[a.kind] - TIER[b.kind]), over = (rank: number) => (x: number, z: number) => lanesNear(x, z).some(near => near.distance < near.lane.width / 2 - (rank < 0 ? .35 : .6) && order.indexOf(near.lane) > rank);
  const ribbons: UbinRibbon[] = [
    // Trodden earth before the shops and about the houses.
    ...[B.northWest, B.north, B.northEast].map(f => yard(f, f.w / 2 - 2, 15, 5)), ...[B.southWest, B.southEast].map(f => yard(f, f.w / 2 - 2, 15, -5)), yard(B.corner, 9, 22, -1), yard(B.hireShed, 7, 13, 1), yard(B.temple, 4, 15, 0), yard(B.cottage, 8, 15, 4), ...UBIN_HOUSES.map(f => yard(f, f.w / 2 - 1, 15, 2)),
    ...UBIN_LANES.map((l, i): UbinRibbon => ({ points: l.points, width: l.width + (l.kind === 'concrete' ? 1 : 1.5), color: LANE[l.kind][1], lift: .045 + i * .0004, covered: over(-1), ragged: l.kind === 'concrete' ? .3 : .55 })),
    ...order.map((l, i): UbinRibbon => ({ points: l.points, width: l.width, color: LANE[l.kind][0], lift: TIER[l.kind] + i * .0004, covered: over(i), ragged: l.kind === 'concrete' ? .05 : .3, ruts: l.kind === 'laterite' })),
    ...[floor(UBIN_COURT, '#b4ab96'), floor(UBIN_SQUARE, '#b7b09f'), ...Object.values(rows).map(f => floor(f, '#aca592', .5)), floor(temple, '#a9705a', .8), floor(cottage, '#b8a98d', 1), floor(engineHouse, '#96917f', .4), ...UBIN_HOUSES.map(f => floor(f, '#a79877', .4)), ...UBIN_SHELTERS.map(f => floor(f, '#b1a88f', .2))].map(f => ({ ...f, lift: .15 })),
  ];
  const terrain = buildUbinGround(ribbons, wood); scene.add(terrain.mesh, terrain.paths);

  // Water. The sea lies over the terrain's own bed as far as the map goes and over a bed of its own beyond; the quarries
  // and the ponds have their own colours. The land is cut out of the sea's sheet.
  const sea = k.water('strait'), far = k.water('strait'), deep = k.water('lake'), pond = k.water('pond');
  // The creek and the bay of the mangroves are brown with mud, which runs a little way out into the sea.
  for (const m of [sea, far]) mixWater(m, 'creek', [{ x: -134, z: 90, rx: 45, rz: 102 }, { x: 195, z: 102, rx: 76, rz: 76 }]);
  for (const m of [sea, far, deep, pond]) m.userData.modelledBed = true;
  const outline = (line: readonly PlanPoint[]) => new THREE.Path(line.map(([x, z]) => new THREE.Vector2(x, -z)));
  const sheet = (shape: THREE.Shape, m: THREE.Material) => { const mesh = new THREE.Mesh(k.geo(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2)), m); mesh.position.y = UBIN_WATER; mesh.receiveShadow = true; scene.add(mesh); };
  const shape = (line: readonly PlanPoint[], ...holes: (readonly PlanPoint[])[]) => { const s = new THREE.Shape(line.map(([x, z]) => new THREE.Vector2(x, -z))); s.holes.push(...holes.map(outline)); return s; };
  const E = UBIN_EXTENT, edge: PlanPoint[] = [[E.minX, E.minZ], [E.maxX, E.minZ], [E.maxX, E.maxZ], [E.minX, E.maxZ]], R = 1300;
  /** The shore's outline drawn in by `d` metres, so that the sheet runs in under the bank. */
  const inner = UBIN_SHORE.map((p, i): PlanPoint => { const a = UBIN_SHORE[(i || UBIN_SHORE.length) - 1], b = UBIN_SHORE[(i + 1) % UBIN_SHORE.length], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = p[0] - (b[1] - a[1]) / n * 2.4, z = p[1] + (b[0] - a[0]) / n * 2.4; return inland(x, z) > 0 ? [x, z] : p; });
  sheet(shape(edge, inner), sea); sheet(shape([[-R, -R], [R, -R], [R, R], [-R, R]], edge), far);
  // The sea's floor beyond the terrain, level with the terrain's own at the edge of the map: left to the shared beds, the join would be taken for a shore.
  const deepFloor = new THREE.Mesh(k.geo(new THREE.ShapeGeometry(shape([[-R, -R], [R, -R], [R, R], [-R, R]], edge)).rotateX(-Math.PI / 2)), mat('#575c4c', .98)); deepFloor.position.y = SEA_FLOOR; deepFloor.name = 'Sea floor'; deepFloor.userData.waterBed = UBIN_WATER; scene.add(deepFloor);
  sheet(shape(UBIN_QUARRY_WATER), deep); sheet(shape(PEKAN_QUARRY_WATER), deep); for (const p of UBIN_PONDS) sheet(shape(p), pond);
  for (const row of ubinWaterRows()) obstacles.push({ ...row, maxY: .2 });

  // Boards over the water: one mesh, a plank's width at a time, on piles.
  {
    const at: number[] = [], tint: number[] = [], faces: number[] = [], tones = ['#9b8263', '#8f7758', '#a58c6c'].map(c => new THREE.Color(c));
    for (const [order, d] of UBIN_DECKS.entries()) {
      // Where two walks cross, the later one lies a few millimetres higher and the planks wholly under it are left out.
      const under = (x: number, z: number) => UBIN_DECKS.some((o, i) => i > order && lineDistance(o.line, x, z) < o.width / 2 + .05);
      const rowsOf: [number, number, number, number][] = [];
      for (let i = 1; i < d.line.length; i++) {
        const [a, b] = [d.line[i - 1], d.line[i]], length = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(length / .8));
        const turn = (p: number) => { const u = d.line[Math.max(0, p - 1)], v = d.line[Math.min(d.line.length - 1, p + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l]; }, [p, q] = [turn(i - 1), turn(i)];
        for (let j = i === 1 ? 0 : 1; j <= n; j++) { const t = j / n; rowsOf.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
      }
      const half = d.width / 2 + .1;
      for (let i = 1; i < rowsOf.length; i++) {
        const [a, b] = [rowsOf[i - 1], rowsOf[i]], corner = (r: typeof a, s: number, y: number) => [r[0] + r[2] * half * s, y, r[1] + r[3] * half * s], c = tones[Math.floor(hash(a[0], a[1]) * 3)], y = .08 + order * .005;
        const face = (...q: number[][]) => { const f = at.length / 3; q.forEach(p => { at.push(...p); tint.push(c.r, c.g, c.b); }); faces.push(f, f + 1, f + 2, f, f + 2, f + 3); };
        if (![corner(a, -1, y), corner(a, 1, y), corner(b, 1, y), corner(b, -1, y)].every(q => under(q[0], q[2]))) face(corner(a, -1, y), corner(a, 1, y), corner(b, 1, y), corner(b, -1, y)); face(corner(a, 1, y), corner(a, 1, y - .3), corner(b, 1, y - .3), corner(b, 1, y)); face(corner(a, -1, y - .3), corner(a, -1, y), corner(b, -1, y), corner(b, -1, y - .3));
        if (i % 5 === 2) for (const s of [-1, 1]) { const x = a[0] + a[2] * (half - .3) * s, z = a[1] + a[3] * (half - .3) * s; if (insideWater(x, z)) U.round(x, -1.4, z, .13, 2.8, M.dark); }
      }
      if (d.rails) for (const s of [-1, 1]) for (let i = 3; i < rowsOf.length; i += 3) {
        const p = rowsOf[i - 3], q = rowsOf[i], ends = [p, q].map(r => [r[0] + r[2] * (half + .02) * s, r[1] + r[3] * (half + .02) * s] as const), beyond = [p, q].map(r => [r[0] + r[2] * (half + .8) * s, r[1] + r[3] * (half + .8) * s] as const);
        if (beyond.some(c => !insideWater(c[0], c[1]) || onDeck(c[0], c[1]))) continue;
        for (const h of [.55, 1.05]) U.beam([ends[0][0], h, ends[0][1]], [ends[1][0], h, ends[1][1]], .045, M.timber); piece(ends[1][0], .5, ends[1][1], .1, 1.2, .1, M.timber);
      }
    }
    const geometry = k.geo(new THREE.BufferGeometry()); geometry.setIndex(faces); geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); geometry.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); geometry.computeVertexNormals();
    const boards = mat('#ffffff', .9) as THREE.MeshStandardMaterial; boards.vertexColors = true; boards.side = THREE.DoubleSide; const mesh = new THREE.Mesh(geometry, boards); mesh.name = 'Boardwalks'; mesh.receiveShadow = true; mesh.userData.groundSurface = mesh.userData.groundPaving = true; accelerateMeshRaycast(mesh); scene.add(mesh);
  }
  /** A platform over the water: boards on piles. */
  const platform = (f: Lot) => { piece(f.x, -.1, f.z, f.w, .34, f.d, M.plank, 0, true); for (let u = -f.w / 2 + 1; u <= f.w / 2; u += 4) for (let v = -f.d / 2 + 1; v <= f.d / 2; v += 4) if (insideWater(f.x + u, f.z + v)) round(f.x + u, -1.5, f.z + v, .16, 2.6, M.dark); };
  for (const f of Object.values(D)) platform(f);
  const label = (text: string, x: number, y: number, z: number, w: number, h: number, yaw = 0, color = '#2f5a45') => { const panel = sign(text, x, y, z, w, h, color); panel.rotation.y = yaw; return panel; };

  // The jetty: a roofed wait half way out, rails, buoys and mooring posts, and the bumboat at its end.
  const ferry = bumboat(k, 10.6, 197), dock = new THREE.Group(); dock.position.y = UBIN_WATER + .05; scene.add(dock); dock.add(ferry.root);
  {
    const J = on(0, 179, 0, 0);
    for (const s of [-1, 1]) for (const v of [-6, 0, 6]) J.pole(s * 5.6, v, 3.2, .26, M.white);
    J.pitched(0, 0, 11.6, 12.6, 3.2, 1.5, M.rust, { along: 'v', overhang: .6, ends: M.white });
    U.bench(-5.2, 176, Math.PI / 2, 0); U.bench(-5.2, 181.4, Math.PI / 2, 0); U.bench(5.2, 177, -Math.PI / 2, 0); U.bench(5.2, 182.6, -Math.PI / 2, 0);
    J.wall('v', 6.1, -5.4, 1.4, 1.05, M.white); J.wall('v', -6.1, -1.6, 5.4, 1.05, M.white);
    for (const s of [-1, 1]) for (const [a, b] of s < 0 ? [[161.5, 168], [186, 192], [200, 210]] : [[161.5, 168], [186, 190], [204, 210]]) { for (const h of [.55, 1.05]) piece(s * 6.85, h, (a + b) / 2, .08, .08, b - a, M.white); for (let z = a; z <= b; z += 2) piece(s * 6.85, .5, z, .12, 1.1, .12, M.white); stop(s * 6.85, (a + b) / 2, .14, b - a, 0, 1.1, 0, false, false); }
    for (const [x, z] of [[-6.2, 194], [6.2, 193], [6.2, 201], [-6.2, 199]] as const) { round(x, .35, z, .22, .7, M.black); round(x, .72, z, .3, .1, M.black); stop(x, z, .5, .5, 0, .78); }
    U.crates(-3.8, 189.4, .2, 6, 0); U.crates(4, 171, 1.5, 5, 0); U.traps(-4.4, 170, .3); U.stack(4.4, 189, Math.PI / 2, 2.2, 1.1); U.buoy(6.3, 186.4, -Math.PI / 2, 0); U.buoy(-6.3, 172.6, Math.PI / 2, 0); U.drums(-5, 206, 3, 0); U.crates(4.8, 209, 0, 4, 0);
    label('PULAU UBIN JETTY · BUMBOAT TO CHANGI', 0, 3.7, 185.9, 9, .8, 0, '#376961');
  }
  for (const [x, z, yaw, length] of [[-12, 183, 1.5, 6], [-14, 194, 1.2, 5], [14, 183, -1.4, 5.4], [-60, 172, .3, 5], [66, 176, 2.8, 6], [-126, 66, 1.4, 4.6], [-132, 146, 1.7, 5], [250, 33, .2, 5.4], [205, 128, .8, 4.2]] as const) U.boat(x, z, yaw, length, UBIN_WATER);
  // Fish farms standing off the shore: huts and nets on poles.
  for (const [x, z, yaw] of [[104, 199, .2], [-96, 198, -.3], [-206, 196, .5], [196, 206, -.2], [70, 262, 0], [-40, 280, .4], [-250, -190, .4], [120, -212, .1], [262, -110, 1.2]] as const) {
    const f = on(x, z, yaw, 0); for (const u of [-7, -2, 3, 8]) for (const v of [-5, 0, 5]) { const [px, pz] = f.at(u, v); round(px, .1, pz, .12, 5.2, M.dark); }
    for (const v of [-5, 0, 5]) f.put(.5, .8, v, 16, .12, .7, M.plank); for (const u of [-7, -2, 3, 8]) f.put(u, .82, 0, .7, .12, 10.6, M.plank); f.put(5.5, 2, 2.5, 4.4, 2.3, 4.2, M.rust, true); f.pitched(5.5, 2.5, 4.4, 4.2, 3.1, .9, M.zinc, { overhang: .4 }); for (const u of [-4.5, .5]) for (const v of [-2.5, 2.5]) f.put(u, .1, v, 4.2, 1.2, 4, M.net);
  }

  // The village: rows of shops, each a run of units under one zinc roof with a verandah along its front.
  type Unit = 'cycles' | 'store' | 'kopi' | 'home' | 'shut';
  function shopRow(f: Lot, yaw: number, units: readonly Unit[], paints: readonly THREE.Material[]) {
    const F = on(f.x, f.z, yaw, 0), n = units.length, w = f.w / n, back = -f.d / 2 + .12, front = f.d / 2 - 2.7, H = 3.2;
    units.forEach((kind, i) => {
      const a = -f.w / 2 + i * w, b = a + w, c = (a + b) / 2, paint = paints[i % paints.length];
      if (kind === 'shut') {
        F.wall('u', front, a, b, H, paint); F.wall('u', back, a, b, H, paint); F.bar(c, (front + back) / 2, w, front - back, 0, H, false, false);
        F.put(c, 1.25, front + .16, w * .66, 2.5, .1, M.zinc); for (let y = .4; y < 2.4; y += .4) F.put(c, y, front + .22, w * .66, .05, .04, M.steel);
      } else {
        const glass = U.shops[kind === 'cycles' ? 0 : kind === 'kopi' ? 2 : 1];
        const doors: Record<Exclude<Unit, 'shut'>, Opening[]> = { cycles: [[c + .3, w * .6, 'bay']], store: [[c - w * .16, w * .46, 'shop'], [c + w * .3, 1.7, 'door']], kopi: [[c, w * .68, 'bay']], home: [[c - w * .22, 1.5, 'door'], [c + w * .2, 1.7, 'window']] };
        F.wall('u', front, a, b, H, paint, doors[kind], 0, false, .24, glass); F.wall('u', back, a, b, H, paint, kind === 'store' ? [[c, 1.7, 'window']] : [[c + (kind === 'home' ? .8 : -w * .26), 1.6, 'door']]);
        if (kind !== 'store') F.put(c + (kind === 'home' ? w * .2 : -w * .37), 1.6, front + .14, 1, 1.3, .06, glass);
        F.put(c, .06, (front + back) / 2, w - .3, .1, front - back - .3, M.concrete);
        if (kind === 'cycles') { U.bicycles(...F.at(c + w * .24, back + 2.4), yaw + Math.PI / 2, 4, 0); F.thing(c - w * .28, back + 3.6, .7, 1, 2, M.timber); F.thing(c + w * .3, front - 1.2, 1.4, 1.7, .5, M.steel); }
        if (kind === 'store') { for (const u of [-w * .3, w * .02]) { F.thing(c + u, back + 3, .6, 1.75, 3, M.pale); for (let y = .5; y < 1.8; y += .55) F.put(c + u, y, back + 3, .68, .3, 2.8, pick([M.plastic, M.ochre, M.tarp], Math.round(y * 3 + u))); } F.thing(c + w * .34, back + 2.4, .7, 1.05, 2.4, M.timber); F.thing(c - w * .36, front - .9, .9, 1.9, .8, M.blue); }
        if (kind === 'kopi') { U.table(...F.at(c - w * .18, front - 2.2), 0); U.table(...F.at(c + w * .24, front - 3), 0); F.thing(c + w * .12, back + 1.3, w * .5, 1.1, .7, M.white); F.thing(c + w * .4, back + .8, .8, 1.9, .8, M.blue); }
        if (kind === 'home') { F.thing(c + w * .24, back + 1.6, 1.4, .55, 2, M.sky); F.thing(c - w * .3, back + 2.4, .6, 1.7, 1.3, M.timber); }
      }
      if (i) F.wall('v', a, back + .12, front - .12, H, paints[(i - 1) % paints.length], units[i - 1] !== 'shut' && kind !== 'shut' && i % 2 ? [[front - 1.6, 1.5, 'door']] : []);
      F.put(c, 2.78, f.d / 2 - .3, w * .7, .5, .06, pick([M.green, M.red, M.blue, M.ochre], i + Math.round(f.x))); round(...((p: readonly [number, number]) => [p[0], 2.55, p[1]] as const)(F.at(c, front + 1.2)), .13, .16, U.lit);
    });
    F.wall('v', -f.w / 2 + .12, back + .12, front - .12, H, paints[0], [[0, 1.6, 'window']]); F.wall('v', f.w / 2 - .12, back + .12, front - .12, H, paints[(n - 1) % paints.length], [[-1, 1.6, 'window']]);
    F.pitched(0, (front + back) / 2, f.w, front - back + .24, H, 1.9, M.zinc, { overhang: .5, ends: paints[1 % paints.length] }); F.lean(0, f.d / 2 - 1.1, f.w + .6, 3, 3.15, 2.5, M.rust);
    for (let i = 0; i <= n; i++) F.pole(-f.w / 2 + .15 + i * (f.w - .3) / n, f.d / 2 - .1, 2.5, .18, M.timber);
    return F;
  }
  const NW = shopRow(B.northWest, 0, ['cycles', 'home', 'shut', 'store'], [M.mint, M.cream, M.ochre, M.sky]);
  const N = shopRow(B.north, 0, ['store', 'kopi', 'cycles', 'home'], [M.cream, M.rose, M.sky, M.mint]);
  const NE = shopRow(B.northEast, 0, ['kopi', 'shut', 'cycles', 'home'], [M.ochre, M.mint, M.cream, M.rose]);
  const SW = shopRow(B.southWest, Math.PI, ['cycles', 'store', 'home', 'kopi'], [M.sky, M.cream, M.rose, M.ochre]);
  const SE = shopRow(B.southEast, Math.PI, ['home', 'cycles', 'store', 'shut'], [M.mint, M.rose, M.cream, M.sky]);
  // What stands out on the forecourts: bicycles for hire, tables, drinks crates, fridges, pots and helmets on rails.
  U.bicycles(...NW.at(-9.5, 7.6), .05, 5); U.crates(...NW.at(-2.4, 6.6), 0, 5); U.pots(...NW.at(4.4, 6.3), 0, 4); U.cart(...NW.at(9.4, 7.8), .4); U.bench(...NW.at(1, 4.2), Math.PI, 0);
  U.table(...N.at(-4.6, 7), 0); U.table(...N.at(-1.2, 8.2), 0, false, M.tarp); U.crates(...N.at(-9.6, 6.8), .1, 6); U.bicycles(...N.at(5.6, 7.4), .1, 5); U.pots(...N.at(12, 6.4), 0, 3); N.thing(-13.4, 4.1, .8, 1.9, .8, M.blue);
  U.table(...NE.at(-10.4, 7.4), 0); U.table(...NE.at(-6.8, 6.6), 0, false, M.blue); U.bicycles(...NE.at(3, 7.8), -.1, 6); U.drums(...NE.at(9.4, 6.8), 3); U.pots(...NE.at(12.4, 6.2), 0, 3); NE.thing(-13, 4.1, .8, 1.9, .8, M.red);
  U.bicycles(...SW.at(-9, 7.4), .06, 5); U.crates(...SW.at(-2.8, 6.8), .2, 4); U.pots(...SW.at(4, 6.4), 0, 4); U.table(...SW.at(9.6, 7.4), 0); SW.thing(12.8, 4.1, .8, 1.9, .8, M.blue);
  U.pots(...SE.at(-9.6, 6.4), 0, 4); U.bicycles(...SE.at(-3, 7.2), 0, 5); U.crates(...SE.at(3.4, 6.8), .1, 5); U.cart(...SE.at(9.4, 7.4), -.3);
  // Stalls under tarpaulins down the jetty road and along the street, and the fences and hedges of the plots behind.
  function stall(x: number, z: number, yaw: number, cloth: THREE.Material) {
    const F = on(x, z, yaw, 0); for (const u of [-1.5, 1.5]) { F.pole(u, -1, 2.5, .1, M.steel); F.pole(u, 1.3, 2.2, .1, M.steel); } F.lean(0, .15, 3.7, 3, 2.62, 2.2, cloth); F.thing(0, .5, 2.9, .9, .9, M.plank);
    for (let i = 0; i < 6; i++) F.put(-1.15 + i * .46, 1, .5 + (i % 2) * .16, .38, .2, .4, pick([M.ochre, M.red, M.green, M.orange, M.rose], Math.floor(hash(x + i, z) * 5))); F.thing(-.7, -.8, .9, .62, .5, M.tarp);
  }
  stall(-8.6, 133.6, Math.PI / 2, M.tarp); stall(-9, 127.4, Math.PI / 2, M.orange); stall(-10, 118.4, Math.PI / 2, M.green); stall(-20.6, 97.6, 0, M.red); stall(29.6, 99.4, .3, M.tarp); stall(-81.6, 99.4, .1, M.green); stall(71.8, 113.4, Math.PI, M.orange); stall(12, 98.6, 0, M.ochre);
  const nearLane = (x: number, z: number) => distanceToLanes(x, z) < .9;
  for (const line of [[[-13.6, 113], [-13.6, 121], [-14.4, 136]], [[-50.4, 129.6], [-44, 130.6], [-33, 130.4]], [[36, 128], [36.6, 145]], [[41, 132], [66, 132.6]], [[-90, 100], [-90, 85], [-78, 84]], [[-46, 84.4], [-44, 98]], [[12, 86], [13, 97]], [[40, 82], [41.4, 97.4]], [[-104, 112], [-88, 113]], [[-24.6, 126], [-24.6, 135]], [[76.6, 100], [77, 88]]] as const) U.fence(line, { m: M.zinc, h: 1.7, gap: (x, z) => nearLane(x, z) || hash(Math.round(x / 3), Math.round(z / 3), 77) < .24, solid: true });
  for (const [x0, z0, x1, z1] of [[-30, 112, -18, 113], [-88, 118, -88, 126], [36, 107, 36, 114], [14, 134, 24, 138], [44, 142, 64, 143], [-50, 145, -40, 144.6], [-30, 140, -18, 141], [82, 114, 80, 132]] as const) { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.25); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; if (!nearLane(x, z) && hash(x, z, 78) > .16) U.shrub(x, z, .85, 1.5 + hash(x, z, 79) * .5, U.leaves[2]); } }
  // The kampong's plots: leaning zinc and paling between neighbours, bean rows on their poles, and firewood.
  for (const [line, zinc] of [[[[-25, 75], [-19, 74], [-18, 61]], true], [[[4, 75.6], [4.6, 61]], false], [[[24.6, 62], [25, 77]], true], [[[-21, 45], [-18, 27]], false], [[[4, 44], [4.6, 26]], false], [[[27, 46], [26, 28]], true], [[[46, 78], [46.6, 58]], false], [[[-20, 11], [-10, 9], [-9, -6]], false], [[[22, 8], [22.6, -5]], true], [[[-26, 12], [-24, 2]], true], [[[-14, -21], [4, -24]], false], [[[26, 12], [33, 11]], false], [[[50, 26], [51, 6]], false], [[[28, -14], [31, -24]], true]] as const) U.fence(line, { m: zinc ? M.zinc : M.plank, h: zinc ? 1.7 : 1.25, gap: (x, z) => nearLane(x, z) || hash(Math.round(x / 3), Math.round(z / 3), 78) < .2, solid: true });
  for (const [x, z, yaw] of [[-14, 74, .1], [12, 60, 0], [30, 72, 1.4], [-23, 33, 1.5], [22, 23, .2], [-15, 2, .4], [48, 34, 1.4], [30, 36, 1.5]] as const) for (const row of [0, 1.5]) for (let u = -3; u <= 3; u += 1.2) { const [px, pz] = spot(x, z, yaw, u, row); if (!nearLane(px, pz)) U.shrub(px, pz, .55, 1.7, U.leaves[1]); }
  U.stack(12, 27, .2, 2.6, 1.2, M.dark); U.stack(-22, 57, 1.4, 2.6, 1.1, M.dark); U.stack(44, 50, .3, 2.6, 1.1, M.dark); U.stack(28, 4, 1.3, 2.4, 1.1, M.dark); U.stack(-11.9, -7.9, .5, 2.6, 1.1, M.dark); U.cart(-22, 66, .6); U.drums(46, 54, 3);
  // Behind them: gas cylinders, generators, tanks and washing.
  U.generator(-70, 84.6, .1); U.tank(-52.5, 84.2); U.washing(-61, 82.8, 0, 6); U.drums(-17, 83.4, 3); U.generator(46, 80.6, .05); U.tank(64.6, 80.2); U.washing(-44, 127, 0, 6); U.tank(-30, 127.4); U.stack(-52, 126.4, 0, 2.6, 1.1, M.dark); U.generator(60, 127.6, 0); U.washing(48, 128.6, .1, 5); U.stack(41, 127, .2, 2.4, 1.2);
  U.van(-88, 99.6, .5, M.white); U.van(33, 112.6, .1, M.sky); U.van(82, 109.4, -.3, M.cream);

  // The corner shophouse: a coffee shop open on two sides, with rooms and a gallery upstairs.
  const inner1 = (f: Lot, y: number, up: number) => ({ F: on(f.x, f.z, f.yaw ?? 0, y), up });
  {
    const f = B.corner, { F } = inner1(f, 0, 3.6), x0 = -f.w / 2, x1 = f.w / 2, z0 = -f.d / 2, z1 = f.d / 2, up = 3.6;
    F.wall('u', z0 + .12, x0, x1, 3.34, M.cream, [[-6.6, 4.4, 'bay'], [-.8, 4.4, 'bay'], [6, 3, 'shop']], 0, false, .24, U.shops[2]); F.wall('u', z1 - .12, x0, x1, 3.34, M.cream, [[-6, 1.6, 'window'], [7.4, 1.7, 'door']]);
    F.wall('v', x0 + .12, z0 + .24, z1 - .24, 3.34, M.cream, [[-3.4, 4, 'bay'], [2.6, 3.4, 'bay']]); F.wall('v', x1 - .12, z0 + .24, z1 - .24, 3.34, M.cream, [[-3.6, 1.7, 'window'], [2, 1.7, 'door']]);
    F.wall('v', 3.4, z0 + .24, 3.6, 3.34, M.mint, [[-1.6, 1.8, 'door']]); F.put(0, .06, 0, f.w - .6, .1, f.d - .6, M.concrete);
    for (const [u, v] of [[-6.6, -2.6], [-6.8, 1.6], [-2.6, -3.4], [-2.4, .8]] as const) U.table(...F.at(u, v), 0, false, pick([M.plastic, M.tarp], Math.round(u + v))); F.thing(1.6, 1.4, .8, 1.1, 4, M.white); F.thing(2.7, -4.6, .8, 1.9, 1.2, M.blue);
    F.thing(6.6, -2.6, 2.4, 1, 1, M.steel); F.thing(9.2, -4.8, .7, 1.8, 2.2, M.pale); F.thing(6.2, 1.6, 1.6, .9, .8, M.timber);
    // Upstairs: a long room, a store and the gallery over the jetty road. The stair comes up along the south wall.
    places.push({ id: 'corner-shophouse', name: 'Corner shophouse', note: 'A two-storey shophouse at the village crossing; authored.', floors: [
      { id: 'rooms', x: f.x, z: f.z - 1.4, y: up, width: f.w, depth: f.d - 2.8, rails: false, supports: false, color: '#8a6d50' }, { id: 'landing', x: f.x + 5.6, z: f.z + z1 - 1.4, y: up, width: 8.8, depth: 2.8, rails: false, supports: false, color: '#8a6d50' }, { id: 'gallery', x: f.x + x0 - 1.3, z: f.z - 1.4, y: up, width: 2.6, depth: f.d - 2.8, supports: false, color: '#8a6d50' }],
      connections: [{ id: 'stair', from: { x: f.x - 7.4, y: 0, z: f.z + z1 - 1.5 }, to: { x: f.x + 1.2, y: up, z: f.z + z1 - 1.5 }, width: 2.4, stairs: true, color: '#8a6d50', rails: false }] });
    F.wall('u', z0 + .12, x0, x1, 2.9, M.sky, [[-7, 1.7, 'window'], [-2.4, 1.7, 'window'], [2.4, 1.7, 'window'], [7, 1.7, 'window']], up, true); F.wall('u', z1 - .12, x0, x1, 2.9, M.sky, [[-5, 1.7, 'window'], [5.6, 1.7, 'window']], up, true);
    F.wall('v', x0 + .12, z0 + .24, z1 - .24, 2.9, M.sky, [[-4, 1.6, 'door'], [.4, 1.7, 'window']], up, true); F.wall('v', x1 - .12, z0 + .24, z1 - .24, 2.9, M.sky, [[-3, 1.7, 'window'], [3, 1.7, 'window']], up, true);
    F.wall('v', 2.2, z0 + .24, 4, 2.9, M.cream, [[2, 1.8, 'door']], up, true); F.wall('u', 4.12, x0 + .24, 1.2, 1, M.timber, [], up, true, .12);
    F.thing(-5.4, -3.2, 2.2, .78, 1.1, M.timber, up, true); F.thing(-1.6, -5, .6, 1.7, 1.8, M.dark, up, true); F.thing(6.8, -4.6, 2, .55, 1.4, M.rose, up, true); F.thing(8.9, 1, .7, 1.7, 1.6, M.dark, up, true); F.thing(4.4, -1.4, 1.4, .8, .9, M.pale, up, true);
    for (const v of [-6.6, 0, 3.6]) { const [px, pz] = F.at(x0 - 2.4, v); U.post(px, pz, 0, 3.34, .24, M.timber); }
    F.pitched(0, 0, f.w, f.d, up + 2.9, 2.6, M.tile, { overhang: .8, ends: M.sky }); F.lean(x0 - 1.4, -1.4, 3, f.d - 2.4, up + 2.8, up + 2.4, M.rust);
    for (const u of [-7, -2.4, 2.4, 7]) F.put(u, up - .1, z0 - .2, 2.4, .3, .4, M.white);
    label('KOPI · MAKAN · DRINKS', f.x - 3, 3.35, f.z + z0 - .16, 9, .62, Math.PI, '#8c3f33');
    U.table(5.4, 116.6, 0); U.table(4.4, 121.6, 0, false, M.tarp); U.crates(9.6, 132.4, .2, 6); U.bicycles(22, 133.4, 0, 4); U.pots(29, 115.8, 0, 3); U.bench(8.4, 113.8, Math.PI);
  }
  // The arrival square: the ferry shelter, the island office, a map, bins, and the shed the hire bicycles come out of.
  {
    const S = on(B.ferryShelter.x, B.ferryShelter.z, 0, 0); for (const u of [-5.7, 0, 5.7]) for (const v of [-2.7, 2.7]) S.pole(u, v, 2.8, .22, M.white); S.pitched(0, 0, 12, 6, 2.8, 1.5, M.rust, { overhang: .7, ends: M.white }); S.wall('u', -2.6, -5.6, -1.2, 1.05, M.white); S.wall('u', 2.6, .6, 5.6, 1.05, M.white); U.bench(...S.at(-3.4, -1.9), 0, 0); U.bench(...S.at(3.2, 1.9), Math.PI, 0); U.crates(...S.at(4.6, -1.6), .3, 4, 0);
    const P = on(B.post.x, B.post.z, 0, 0), w = B.post.w / 2, d = B.post.d / 2; P.wall('u', d - .12, -w, w, 3, M.white, [[-1.4, 1.8, 'door'], [1.9, 1.8, 'window']]); P.wall('u', -d + .12, -w, w, 3, M.white, [[1.4, 1.7, 'door'], [-1.8, 1.7, 'window']]); P.wall('v', -w + .12, -d + .24, d - .24, 3, M.white, [[0, 1.8, 'window']]); P.wall('v', w - .12, -d + .24, d - .24, 3, M.white, [[0, 1.8, 'glass']]); P.pitched(0, 0, B.post.w, B.post.d, 3, 1.7, M.tile, { overhang: .9, ends: M.white }); P.thing(.4, .4, 2.6, 1.05, .7, M.timber); P.put(0, .06, 0, 7.4, .1, 5.4, M.concrete); label('ISLAND OFFICE', 16, 2.7, 146.2, 4, .5, 0, '#3b5d74');
    const H = on(B.hireShed.x, B.hireShed.z, 0, 0); for (const u of [-6.8, -2.3, 2.3, 6.8]) for (const v of [-3.3, 3.3]) H.pole(u, v, 2.9, .2, M.timber); H.pitched(0, 0, 14, 7, 2.9, 1.5, M.zinc, { overhang: .6, ends: M.zinc }); H.wall('u', -3.2, -6.8, -.4, 2.7, M.zinc); H.wall('v', 6.7, -3.2, .4, 2.7, M.zinc); U.bicycles(...H.at(-4.2, -1.7), 0, 5, 0); U.bicycles(...H.at(-3.6, 1.7), .05, 5, 0); U.bicycles(...H.at(4.4, -1.5), 0, 4, 0); H.thing(1, 2, 1.6, 1, .7, M.timber); label('BICYCLE HIRE', -36, 2.8, 142.75, 5, .6, 0, '#a2452f');
    U.board(9.6, 152.6, Math.PI); U.bin(-6, 150.6); U.bin(11.6, 147.6); U.bench(20.6, 154, -Math.PI / 2); U.pots(-19.4, 150.8, Math.PI / 2, 3); U.buoy(8.4, 159.4); U.finger(-4.9, 144, [Math.PI / 2, 2.6, .3]); U.crates(6.6, 157.4, 1.4, 6); U.traps(-22.4, 158.8, 1.2); U.cart(16.8, 158.4, .5); U.stack(-9.4, 151.2, .1, 2.4, 1.1); U.nets(27, 153.4, .3, 5); U.boat(28, 158, .4, 5); U.boat(-52, 156.4, -.2, 4.6); U.boat(58, 156.6, .2, 5.2); U.boat(82, 161, -.3, 4.8);
    label('UBIN VILLAGE', -9.6, 3.1, 139, 6, .8, .1); for (const x of [-12.2, -7]) U.post(x, 139 + (x < -9 ? .26 : -.26), 0, 3.5, .18, M.timber);
  }
  // The eating places on stilts either side of the jetty: tables under a roof, live fish in tanks and a kitchen behind a hatch.
  for (const [f, s] of [[D.westKitchen, 1], [D.eastKitchen, -1]] as const) {
    const F = on(f.x, f.z, 0, 0), wall = s > 0 ? M.mint : M.ochre, a = s > 0 ? -13.8 : 6.6, b = a + 7.2;
    F.wall('u', -7.6, a, b, 3, wall, [[(a + b) / 2, 1.7, 'door']]); F.wall('u', 2.4, a, b, 3, wall, [[(a + b) / 2, 2.4, 'window']]); F.wall('v', s > 0 ? b : a, -7.5, 2.3, 3, wall, [[-5, 1.7, 'door'], [-.4, 3, 'window']]); F.wall('v', s > 0 ? a : b, -7.5, 2.3, 3, wall, [[-2, 1.8, 'window']]);
    F.pitched((a + b) / 2, -2.6, 7.2, 10, 3, 1.4, M.zinc, { along: 'v', overhang: .4, ends: wall }); F.thing((a + b) / 2, .6, 4.6, .95, .8, M.steel); F.thing((a + b) / 2 - s * 2.4, -3, .8, 1.8, 2, M.steel); F.thing((a + b) / 2 + s * 1.2, -3.2, 1.6, .9, .8, M.white);
    const c = s > 0 ? 3.4 : -3.4; for (const u of [-9, -3, 3, 9]) for (const v of [-7.6, 0, 7.8]) F.pole(c + u, v, 3.1, .2, M.timber); F.pitched(c, 0, 19.4, 16.6, 3.1, 2.4, M.rust, { along: 'u', overhang: .6, ends: M.zinc });
    for (const u of [-6.4, 0, 6.2]) for (const v of [-3.6, 3.6]) if (hash(u, v, s) < .86) U.table(...F.at(c + u + v * .2, v + u * .08), .02, false, pick([M.plastic, M.tarp, M.green], Math.round(u)));
    for (const u of [-4.6, -1.4]) { F.thing(c + u * s, -7.2, 2.6, .5, 1, M.concrete); F.put(c + u * s, .84, -7.2, 2.5, .7, .9, U.glass); F.bar(c + u * s, -7.2, 2.6, 1, .5, 1.2); }
    for (const [p, q] of s > 0 ? [[-13.8, 13.8]] : [[-13.8, 13.8]]) { for (const h of [.5, 1]) F.put((p + q) / 2, h, 8.8, q - p, .08, .08, M.white); for (let u = p; u <= q; u += 2.3) F.put(u, .5, 8.8, .1, 1.1, .1, M.white); F.bar((p + q) / 2, 8.8, q - p, .12, 0, 1.05, false, false); }
    F.thing(c + 4 * s, 7.9, 3.4, .85, .5, M.plank); U.pots(...F.at(c - 5 * s, 8.1), 0, 4, .02); F.thing(c + 8.6 * s, -5.8, .8, 1.9, .8, M.blue); U.crates(...F.at((a + b) / 2, 4), 0, 6, .02); U.drums(...F.at((a + b) / 2 + 2.4 * s, 6.4), 3, .02); label(s > 0 ? 'SEAFOOD ON THE WATER' : 'SEAFOOD · COLD DRINKS', f.x + c, 3.05, f.z - 8.95, 8, .7, Math.PI, '#8c3f33');
  }
  // The wayang stage and its court.
  {
    const f = stage, F = on(f.x, f.z, -Math.PI / 2, 0), H = 1.1;
    places.push({ id: 'wayang-stage', name: 'Wayang stage', note: 'An open-air stage across the court from the temple; authored.', floors: [{ id: 'boards', x: f.x, z: f.z, y: H, width: f.w, depth: f.d - 2, foundation: 'solid', rails: false, color: '#8f7354' }],
      connections: [{ id: 'north-steps', from: { x: f.x + 3.4, y: 0, z: f.z - f.d / 2 - 1.9 }, to: { x: f.x + 3.4, y: H, z: f.z - f.d / 2 + 1 }, width: 2.4, stairs: true, color: '#8f7354', rails: false }, { id: 'south-steps', from: { x: f.x + 3.4, y: 0, z: f.z + f.d / 2 + 1.9 }, to: { x: f.x + 3.4, y: H, z: f.z + f.d / 2 - 1 }, width: 2.4, stairs: true, color: '#8f7354', rails: false }] });
    // Its front faces the court, west; the painted back wall parts the stage from the players' room.
    for (const u of [-5.3, 5.3]) for (const v of [-5.8, 0, 5.8]) F.pole(u, v, 4.2, .28, M.red, H); F.wall('u', -1.4, -5.2, 5.2, 3.4, M.gold, [[-3.4, 1.6, 'door'], [3.4, 1.6, 'door']], H); F.put(0, H + 1.9, -1.24, 4.6, 2.2, .06, M.rose); F.put(-1, H + 1.6, -1.18, 1.6, 1.2, .04, M.sky); F.wall('u', -5.8, -5.2, 5.2, 2.6, M.zinc, [], H);
    F.pitched(0, 0, 11.4, 12.4, H + 4.2, 2.2, M.tile, { along: 'u', overhang: 1, ends: M.red }); F.put(0, H + 3.9, 6, 10.8, .7, .1, M.red); for (const u of [-4, -2, 0, 2, 4]) F.put(u, H + 3.4, 5.95, .5, .5, .5, U.lit);
    F.thing(-3.6, -5.1, 1.6, .8, .8, M.timber, H); F.thing(2.2, -5, 1, 1.2, .9, M.dark, H); F.thing(3.6, 3.4, 1.2, .9, .8, M.red, H); F.thing(-3.2, 2.6, 1.3, 1, .9, M.dark, H);
    for (const [x, z, yaw] of [[-70, 133.4, Math.PI / 2], [-70, 142.4, Math.PI / 2], [-73.4, 129.6, Math.PI / 2], [-73.4, 146.4, Math.PI / 2]] as const) U.bench(x, z, yaw + Math.PI, 0); U.stack(-69.7, 151.3, 0, 3, 1.1, M.red); U.crates(-66.6, 128.4, .2, 6); U.cart(-86.4, 127.4, 1.2); U.pots(-87.8, 133.4, Math.PI / 2, 4); U.pots(-87.8, 146.4, Math.PI / 2, 4); U.lamp(-65.8, 125.6, 1.2); U.board(-84.4, 151.6, Math.PI);
  }
  // The temple: a small hall with a tiled roof and a porch, facing the court, with its burner and urn outside. Nobody fights in it.
  {
    const f = temple, F = on(f.x, f.z, Math.PI / 2, 0); F.wall('u', .8, -4.6, 4.6, 3.4, M.rose); F.wall('u', -5.2, -4.6, 4.6, 3.4, M.rose); F.wall('v', -4.5, -5.1, .7, 3.4, M.rose); F.wall('v', 4.5, -5.1, .7, 3.4, M.rose); F.bar(0, -2.2, 9, 6, 0, 3.4, false, false);
    F.put(0, 1.3, .96, 2.2, 2.6, .1, M.red); for (const u of [-.55, .55]) F.put(u, 1.4, 1.03, .7, .9, .04, M.gold); for (const u of [-3, 3]) F.put(u, 1.7, .96, 1.2, 1.2, .08, M.gold); F.put(0, 2.95, 1, 3.2, .5, .1, M.black);
    for (const u of [-3.8, -1.4, 1.4, 3.8]) { const [x, z] = F.at(u, 4.6); round(x, 1.7, z, .2, 3.4, M.red); round(x, .12, z, .32, .3, M.granite); stop(x, z, .42, .42, 0, 3.4, 0, false, false); }
    F.pitched(0, -2.2, 9.6, 6, 3.4, 2.1, M.orange, { along: 'u', overhang: .8, ends: M.rose }); F.lean(0, 3.1, 10, 4.2, 3.5, 3.05, M.orange); for (const s of [-1, 1]) F.put(s * 4.6, 5.62, -2.2, .7, .34, .5, M.green); F.put(0, 5.75, -2.2, 1.1, .5, .3, M.gold);
    F.thing(0, 5.4, 1.1, .9, .7, M.gold); const [bx, bz] = F.at(6.2, 4); round(bx, .7, bz, .62, 1.4, M.red); round(bx, 1.6, bz, .4, .5, M.gold); stop(bx, bz, 1.2, 1.2, 0, 1.8, 0, false, false); U.pots(...F.at(-6, 3.6), Math.PI / 2, 3);
  }

  // Kampong houses: timber and zinc, a verandah in front, two rooms and a kitchen door at the back; four stand on stilts.
  const PAINT = [M.mint, M.cream, M.sky, M.ochre, M.rose, M.plank];
  UBIN_HOUSES.forEach((h, n) => {
    const base = ubinPadLevel(h.x, h.z)!, lift = h.raised ? .9 : 0, F = on(h.x, h.z, h.yaw ?? 0, base), w = h.w / 2, back = -h.d / 2 + .12, front = h.d / 2 - 2.5, paint = pick(PAINT, n * 5 + 1), trim = pick(PAINT, n * 5 + 3), H = 2.8, inner2 = w * (n % 2 ? .22 : -.18), L = lift;
    F.wall('u', front, -w, w, H, paint, [[n % 2 ? -w * .3 : w * .4, 1.5, 'door'], [n % 2 ? w * .6 : -w * .55, 1.7, 'window']], L); F.wall('u', back, -w, w, H, paint, [[n % 2 ? w * .6 : -w * .6, h.raised ? 2.2 : 1.5, 'door'], [n % 2 ? -w * .4 : w * .4, 1.5, 'window']], L);
    F.wall('v', -w + .12, back + .12, front - .12, H, paint, [[(back + front) / 2, 1.6, 'window']], L); F.wall('v', w - .12, back + .12, front - .12, H, paint, [[(back + front) / 2 + .4, 1.6, 'window']], L); F.wall('v', inner2, back + .12, front - .12, H - .2, trim, [[(back + front) / 2 + (n % 3 - 1) * 1.1, 1.5, 'door']], L);
    F.pitched(0, (back + front) / 2, h.w, front - back, H + L, 1.9, n % 3 ? M.zinc : M.rust, { overhang: .7, ends: trim }); F.lean(0, h.d / 2 - 1.1, h.w + .8, 3.1, H + L - .05, H + L - .7, n % 3 ? M.rust : M.zinc);
    for (const u of [-w + .15, -w * .3, w * .3, w - .15]) F.pole(u, h.d / 2 - .15, H - .65, .16, M.timber, L);
    F.thing(-w + 1.1, back + (h.raised ? 2.1 : 1.5), 1.4, .55, 2, pick([M.sky, M.rose, M.ochre], n), L); F.thing(w - .7, front - 1.2, .6, 1.7, 1.3, M.timber, L); F.thing(inner2 + (inner2 > 0 ? -1.6 : 1.7), front - 1.5, 1.2, .76, .9, M.pale, L);
    // A half wall along part of the verandah, with a long chair behind it.
    F.wall('u', h.d / 2 - .15, w * .3, w - .2, .95, trim, [], L, false, .14); F.thing(w * .72, h.d / 2 - 1.5, 1.5, .5, .6, M.plank, L);
    if (h.raised) {
      const flip = Math.abs(h.yaw ?? 0) > 1 ? -1 : 1;
      places.push({ id: `house-${h.id}`, name: 'House on stilts', note: 'A kampong house raised off the ground; authored.', floors: [{ id: 'floor', x: h.x, z: h.z, y: base + L, width: h.w, depth: h.d, rails: false, supports: false, color: '#8d7253' }], connections: [
        { id: 'front', from: { x: h.x - flip * w * .05, y: base, z: h.z + flip * (h.d / 2 + 2.4) }, to: { x: h.x - flip * w * .05, y: base + L, z: h.z + flip * h.d / 2 }, width: 2.4, stairs: true, rails: false, color: '#8d7253' },
        { id: 'back', from: { x: h.x + flip * (n % 2 ? w * .6 : -w * .6), y: base, z: h.z - flip * (h.d / 2 + 2.4) }, to: { x: h.x + flip * (n % 2 ? w * .6 : -w * .6), y: base + L, z: h.z - flip * h.d / 2 }, width: 2.4, stairs: true, rails: false, color: '#8d7253' }] });
      for (const u of [-w + .3, -w * .35, w * .35, w - .3]) for (const v of [-h.d / 2 + .3, 0, h.d / 2 - .3]) F.put(u, L / 2 - .15, v, .24, L, .24, M.concrete); F.put(0, .28, 0, h.w - 1, .6, h.d - 1, M.black);
    } else F.put(0, .05, (back + front) / 2, h.w - .3, .1, front - back - .3, M.concrete);
  });

  // The visitor cottage: a half-timbered house of two floors, with a fireplace, by its own little jetty.
  {
    const f = cottage, y = ubinPadLevel(f.x, f.z)!, F = on(f.x, f.z, 0, y), x0 = -f.w / 2, x1 = f.w / 2, z0 = -f.d / 2, z1 = f.d / 2, up = 3.6;
    F.wall('u', z1 - .12, x0, x1, 3.34, M.white, [[-6, 1.8, 'window'], [0, 2, 'door'], [6, 1.8, 'window']]); F.wall('u', z0 + .12, x0, x1, 3.34, M.white, [[6.8, 1.7, 'door'], [2.6, 1.6, 'glass'], [-4, 1.6, 'glass']]);
    F.wall('v', x0 + .12, z0 + .24, z1 - .24, 3.34, M.white, [[2.6, 1.8, 'door'], [-2.4, 1.6, 'window']]); F.wall('v', x1 - .12, z0 + .24, z1 - .24, 3.34, M.white, [[2.4, 1.8, 'door'], [-3, 1.6, 'window']]); F.wall('v', 3, z0 + 3.4, z1 - .24, 3.34, M.cream, [[1, 1.8, 'door']]);
    F.put(0, .06, 0, f.w - .5, .1, f.d - .5, M.tile); F.thing(-8.2, -.4, .9, 1.5, 2, M.granite); F.thing(-3.6, 1.4, 2.2, .78, 1, M.timber); F.thing(-6, 4.6, 2, .8, .8, M.green); F.thing(6.4, 1, 2.4, 1.05, .7, M.timber); F.thing(4, -1.4, .7, 1.7, 1.8, M.dark);
    places.push({ id: 'visitor-cottage', name: 'Visitor cottage', note: 'A stylised half-timbered cottage; its rooms are authored.', floors: [
      { id: 'rooms', x: f.x, z: f.z + 1.4, y: y + up, width: f.w, depth: f.d - 2.8, rails: false, supports: false, color: '#7d6148' }, { id: 'landing', x: f.x + 5.15, z: f.z + z0 + 1.4, y: y + up, width: 7.7, depth: 2.8, rails: false, supports: false, color: '#7d6148' }, { id: 'balcony', x: f.x, z: f.z + z1 + 1.2, y: y + up, width: 10, depth: 2.4, supports: false, color: '#7d6148' }],
      connections: [{ id: 'stair', from: { x: f.x - 7.2, y, z: f.z + z0 + 1.5 }, to: { x: f.x + 1.3, y: y + up, z: f.z + z0 + 1.5 }, width: 2.4, stairs: true, rails: false, color: '#7d6148' }] });
    F.wall('u', z1 - .12, x0, x1, 2.8, M.white, [[-6.4, 1.7, 'window'], [0, 1.8, 'door'], [6.4, 1.7, 'window']], up, true); F.wall('u', z0 + .12, x0, x1, 2.8, M.white, [[-5, 1.7, 'window'], [5, 1.7, 'window']], up, true); F.wall('v', x0 + .12, z0 + .24, z1 - .24, 2.8, M.white, [[1.6, 1.7, 'window']], up, true); F.wall('v', x1 - .12, z0 + .24, z1 - .24, 2.8, M.white, [[1.6, 1.7, 'window'], [-3.4, 1.6, 'window']], up, true); F.wall('v', -2.6, z0 + 2.9, z1 - .24, 2.8, M.cream, [[1, 1.8, 'door']], up, true); F.wall('u', z0 + 2.86, x0 + .24, 1.3, 1, M.dark, [], up, true, .12);
    F.thing(-6.4, 2.6, 2, .55, 1.4, M.rose, up, true); F.thing(-8.3, 5.2, .7, 1.7, 1.4, M.dark, up, true); F.thing(4.6, 2.2, 2.4, .8, 1.2, M.timber, up, true); F.thing(8.2, 4.4, .7, 1.7, 1.8, M.dark, up, true);
    // The black timbers over the plaster, a steep roof and a chimney.
    for (const s of [-1, 1]) { const v = s * (f.d / 2 + .03); for (let u = x0 + .1; u <= x1; u += 2.2) if (s < 0 || Math.abs(u) > 1.4) F.put(u, up + 1.4, v, .2, 2.8, .1, M.black); for (const h of [up - .1, up + 2.75]) F.put(0, h, v, f.w, .24, .12, M.black); const e = s * (f.w / 2 + .03); for (let u = z0 + .1; u <= z1; u += 2.1) F.put(e, up + 1.4, u, .1, 2.8, .2, M.black); for (const h of [up - .1, up + 2.75]) F.put(e, h, 0, .12, .24, f.d, M.black); }
    F.pitched(0, 0, f.w, f.d, up + 2.8, 4.2, M.tile, { overhang: .8, ends: M.white }); F.put(-7.4, up + 5.4, -1, 1.2, 5.4, 1.2, M.granite, true); F.put(-7.4, up + 8.1, -1, 1.5, .3, 1.5, M.tile);
    for (const u of [-4.8, 4.8]) { const [px, pz] = F.at(u, z1 + 2.2); U.post(px, pz, y, up - .26, .22, M.black); }
    label('VISITOR COTTAGE', f.x, y + 2.9, f.z + z1 + .1, 5, .6); U.board(218, 26.4, 0); U.bench(229, 27, Math.PI); U.pots(...F.at(-6, z1 + .8), 0, 4, y); U.pots(...F.at(6.4, z1 + .8), 0, 4, y); U.bin(214.6, 27.4); U.buoy(240, 26.6, 0, .02); U.crates(259.6, 22.6, .1, 4, .02); U.bicycles(207, 40, 1.2, 5); U.nets(233, 31, 1.1, 4);
  }
  // Chek Jawa's viewing tower: four flights inside a steel frame, open to the wind.
  {
    const T = D.tower, x = T.x + 6, z = T.z, W = '#8f8a7c', zA = z - 3.2, zB = z - .1, xa = x - 4.5, xb = x + 3, flight = (id: string, a: number, y0: number, b: number, y1: number, at: number) => ({ id, from: { x: a, y: y0, z: at }, to: { x: b, y: y1, z: at }, width: 2.4, stairs: true, color: W });
    const land = (id: string, px: number, y: number): PlaceFloor => ({ id, x: px, z: (zA + zB) / 2, y, width: 3, depth: 5.8, supports: false, color: W });
    places.push({ id: 'chek-jawa-tower', name: 'Viewing tower', note: 'An open steel tower over the mangroves, about twelve metres to its deck; its frame is authored.',
      floors: [land('east-1', xb + 1.5, 3), land('west-1', xa - 1.5, 6), land('east-2', xb + 1.5, 9), { id: 'deck-west', x: xa - 1.5, z: z + .5, y: 12, width: 3, depth: 10, supports: false, color: W }, { id: 'deck', x: x + .75, z: z + 3.35, y: 12, width: 10.5, depth: 4.3, supports: false, color: W }],
      connections: [flight('flight-1', xa, 0, xb, 3, zA), flight('flight-2', xb, 3, xa, 6, zB), flight('flight-3', xa, 6, xb, 9, zA), flight('flight-4', xb, 9, xa, 12, zB)] });
    for (const px of [xa - 2.8, xb + 2.8]) for (const pz of [z - 4.4, z + 5.4]) { piece(px, 7, pz, .3, 15.4, .3, M.steel, 0, true); stop(px, pz, .4, .4, -.5, 15, 0, false, false); } for (const h of [3, 6, 9, 12]) { for (const pz of [z - 4.4, z + 5.4]) piece((xa + xb) / 2, h - .32, pz, xb - xa + 5.8, .18, .18, M.steel); for (const px of [xa - 2.8, xb + 2.8]) piece(px, h - .32, z + .5, .18, .18, 9.8, M.steel); }
    const F = on((xa + xb) / 2, z + .5, 0, 0); F.pitched(0, 0, xb - xa + 6, 10, 14.7, 1.2, M.green, { overhang: .4 }); U.board(203.2, 83.6, -.8, .02); U.bench(190, 96.4, Math.PI, .02); U.crates(177.4, 95.4, .2, 5, .02); U.stack(187.6, 84.2, 0, 2.6, 1.1, M.dark); U.traps(176.6, 84.6, .4);
  }
  // The boardwalks' shelters.
  for (const [f, east] of [[D.seaShelter, true], [D.coveShelter, false], [D.mangroveShelter, false]] as const) {
    const F = on(f.x, f.z, 0, .02), w = f.w / 2 - .6, d = f.d / 2 - .6; for (const u of [-w, w]) for (const v of [-d, d]) F.pole(u, v, 2.8, .22, M.timber); F.pitched(0, 0, f.w - .8, f.d - .8, 2.8, 1.7, M.rust, { overhang: .6, ends: M.plank });
    // One side is walled to the waist, away from the boards that come in; what stands about is along it.
    if (east) { F.wall('v', w, -d, d, 1, M.plank, [], 0, false, .14); U.bench(...F.at(w - .7, -1.6), -Math.PI / 2, .02); F.thing(w - 1, 2.6, 1.2, .5, 1.6, M.plank); U.board(...F.at(-w - .1, 3.4), Math.PI / 2, .02); }
    else { F.wall('u', d, -w, w, 1, M.plank, [], 0, false, .14); U.bench(...F.at(-w * .4, d - .7), Math.PI, .02); F.thing(w * .5, d - .8, 1.6, .5, 1.1, M.plank); U.board(...F.at(w * .5, -d - .1), 0, .02); F.thing(-w + .6, d - .6, .7, 1.05, .7, M.timber); }
  }

  // Ubin Quarry. Its faces are blocks of cut granite standing from the floor to the rim, in two lifts where the hill is high.
  const pits = [[UBIN_QUARRY, 4], [PEKAN_QUARRY, 3.4]] as const;
  for (const [ring, step] of pits) {
    let carry = 0; for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], length = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
      for (let t = carry; t < length; t += step) {
        const x = a[0] + (b[0] - a[0]) * t / length, z = a[1] + (b[1] - a[1]) * t / length, side = insidePit(...spot(x, z, yaw, 0, 1)) ? 1 : -1, [ox, oz] = spot(x, z, yaw, 0, -side * 4), rim = ground(ox, oz);
        const at = (v: number) => spot(x, z, yaw, 0, side * v), near = Math.min(distanceToLanes(x, z), distanceToLanes(...at(2))); if (rim < 1 || near < 1.5 || Math.abs(x + 104.6) < 3.8 && z > -60 || Math.hypot(x + 165.6, z + 78) < 5) continue;
        const turn = yaw + (hash(x, z, 60) - .5) * .16, h = rim + .1 + hash(x, z, 61) * .75, [px, pz] = at(-.35); U.block(px, pz, step + .5, h, 5.1, turn, 0, .5);
        if (rim > 4 && hash(x, z, 62) < .8) { const [qx, qz] = at(3.1); if (distanceToLanes(qx, qz) > 1.6) U.block(qx, qz, step * (.8 + hash(x, z, 63) * .5), rim * (.3 + hash(x, z, 64) * .3), 2.4, turn + .05, 0, 2.6); }
      }
      carry = (step - ((length - carry) % step)) % step;
    }
  }
  {
    // The works on the quarry's floor: the engine house's roofless walls, dressed stone waiting for a boat, a winch and tipped rubble.
    const e = engineHouse, F = on(e.x, e.z, 0, 0), w = e.w / 2, d = e.d / 2; F.wall('u', d - .2, -w, w, 2.7, M.stained, [[-3, 2.4, 'door'], [2.6, 2, 'window']], 0, false, .5); F.wall('u', -d + .2, -w, 1.6, 2.2, M.stained, [[-2.8, 2, 'window']], 0, false, .5); F.wall('u', -d + .2, 4, w, 1.1, M.stained, [], 0, false, .5); F.wall('v', -w + .2, -d + .4, d - .4, 3.1, M.stained, [[.6, 2, 'door']], 0, false, .5); F.wall('v', w - .2, -d + .4, .4, 1.6, M.stained, [], 0, false, .5); F.wall('v', w - .2, 2.6, d - .4, 2.6, M.stained, [], 0, false, .5);
    F.put(4.4, 2, 3.4, 1.4, 5.6, 1.4, M.tile, true); F.bar(4.4, 3.4, 1.4, 1.4, 0, 4.6, false, false); F.thing(-.6, .4, 2.4, 1, 1.4, M.rust); { const [x, z] = F.at(-.6, .4), drum = round(x, 1.35, z, .6, 2, M.iron); drum.rotation.z = Math.PI / 2; } U.shrub(...F.at(3, -2), .8, 1.1);
    for (const [x, z, n, yaw] of [[-134, -50, 3, .3], [-109, -61.6, 3, .1], [-129, -62, 2, -.2], [-101, -49, 2, .8], [-91, -61, 2, -.5], [-146, -61, 2, .9], [-113.6, -53.6, 1, .2]] as const) for (let i = 0; i < n; i++) { const [x1, z1] = spot(x, z, yaw, (i - (n - 1) / 2) * 1.75, (hash(x, i) - .5) * .5); if (distanceToLanes(x1, z1) < .7) continue; U.block(x1, z1, 1.6, .95 + (hash(i, z) < .4 ? .8 : 0), 1.2, yaw + (hash(x, i, 3) - .5) * .2, 0, .4); }
    U.cart(-126, -53.4, .3); U.rock(-95, -52, 1.6, 1.5); U.rock(-141, -50.6, 1.7, 1.7); U.rock(-86, -58.4, 1.4, 1.2); U.rock(-122, -63.4, 1.2, 1); U.drums(-116.6, -41.6, 3); U.stack(-131.6, -45.4, 1.4, 2.6, .9, M.dark);
    // A derrick's mast and boom over the water's edge.
    U.beam([-114, 0, -65], [-114, 8.4, -65], .2, M.timber); U.beam([-114, 1, -65], [-108.4, 7.2, -70], .14, M.timber); U.beam([-114, 8.3, -65], [-108.4, 7.2, -70], .03, M.iron); U.beam([-114, 8.3, -65], [-119.6, 0, -61], .03, M.iron); stop(-114, -65, .6, .6, 0, 8, 0, false, false);
    // Timber steps straight down the south face, between the two ramps.
    const x = -104.6, top = ground(x, -34.4), foot = -37 - top / .42; places.push({ id: 'quarry-steps', name: 'Quarry steps', note: 'Timber steps down the working face; authored.', floors: [{ id: 'head', x, z: -35.4, y: top, width: 4.4, depth: 3.2, supports: false, color: '#8d7253' }], connections: [{ id: 'steps', from: { x, y: 0, z: foot }, to: { x, y: top, z: -37 }, width: 2.6, stairs: true, color: '#8d7253' }] });
    // The old lookout on the west rim, raised over the trees.
    const lx = -165.6, lz = -78, ly = ground(lx, lz) + 2.8; places.push({ id: 'ubin-quarry-lookout', name: 'Quarry lookout', note: 'An authored timber lookout on the quarry\'s west rim, not a surveyed one.', floors: [{ id: 'lookout', x: lx, z: lz, y: ly, width: 7, depth: 8, color: '#9a8b6b' }], connections: [{ id: 'stairs', from: { x: lx, y: ground(lx, lz + 11), z: lz + 11 }, to: { x: lx, y: ly, z: lz + 4 }, width: 2.6, stairs: true, color: '#9a8b6b' }], fixtures: [{ x: lx - 2.4, y: ly + .5, z: lz - 1, width: .6, height: 1, depth: 3.4, color: '#80604b', supportsTop: true }] });
    U.board(-161.6, -31.6, -.4); U.finger(-159.6, -22, [.2, 1.9]); label('UBIN QUARRY', -92.4, ground(-92.4, -30) + 1.9, -30, 5, .8, .2); for (const u of [-2.3, 2.3]) U.post(...spot(-92.4, -30.1, .2, u, 0), ground(-92.4, -30), 2.4, .18, M.timber);
  }
  // Pekan Quarry: benches and a board on the ledge, and rocks along the water.
  U.bench(-66, 74.6, Math.PI); U.board(-84, 73.4, Math.PI); U.buoy(-60, 73.8, Math.PI); U.rock(-78, 75, 1.3, 1.4); U.rock(-52.4, 76.8, 1.4, 1.6); U.rock(-95, 70.8, 1.2, 1.1); U.bench(-74, 25.4, 0); U.rock(-60, 27.4, 1.5, 1.5);
  // Puaka Hill: bare rock, boulders to get behind, a rail over the drop and a board that says what you are looking at.
  for (const [x, z, r, h] of [[-54, -96, 2.4, 2.6], [-57.6, -89, 2, 1.7], [-52, -83.6, 1.8, 1.5], [-40.4, -96.6, 2.2, 2.3], [-37.4, -87, 1.7, 1.4], [-42.6, -82, 1.4, 1.1], [-47.6, -99.6, 1.6, 1.5], [-59.6, -95, 1.5, 1.3]] as const) U.rock(x, z, r, h);
  U.fence([[-57, -84], [-61, -90], [-59, -98]]); U.board(-55.4, -86.8, Math.PI / 2 + .4); U.bench(-51.6, -88.6, Math.PI / 2); U.bin(-43.6, -98); U.finger(-24.4, -96.8, [.9, 3]); U.board(-24, -9.6, .3); label('PUAKA HILL', -33.6, ground(-33.6, -12) + 1.7, -12, 4, .7, .9);

  // The prawn ponds: sluices, a keeper's hut frame, drying nets, reeds at the water, and the Ketam trail's kit.
  for (const [x, z, yaw] of [[-179.6, 100, 1.57], [-176.8, 118, 1.2], [-198, 118, .1]] as const) { const y = ground(x, z), f = on(x, z, yaw, y); if (distanceToLanes(x, z) > .5) { f.thing(-.9, 0, .3, 1.2, 1.2, M.concrete); f.thing(.9, 0, .3, 1.2, 1.2, M.concrete); f.put(0, .7, 0, 1.6, 1, .14, M.timber); } }
  U.nets(-181.4, 118.6, .3, 5); U.nets(-168, 86, .1, 5); U.traps(-151, 126.4, .6); U.stack(-201.6, 88, .4, 2.6, 1.1); U.drums(-170.6, 83.4, 3); U.boat(-155.4, 124.2, .4, 4.4); U.generator(-186.4, 84, .2); U.crates(-188, 142.4, .3, 6); U.traps(-164.6, 143.6, 1.4); U.board(-201.4, 78.4, -.6); U.cart(-212.6, 112, 1.3); U.stack(-176, 142.8, .3, 2.6, 1);
  U.board(-201.4, -36.8, 2.4); U.finger(-212.6, -36.6, [2.6, 1.2]); label('KETAM TRAILS', -203.6, ground(-203.6, -33) + 2.4, -33, 4.4, .7, 1.9);
  // The beaches: shelters, tents at the campsite, driftwood, boats drawn up, and a kayak rack.
  for (const [i, f] of UBIN_SHELTERS.entries()) {
    const base = ubinPadLevel(f.x, f.z)!, F = on(f.x, f.z, 0, base), w = f.w / 2 - .3, d = f.d / 2 - .3; for (const u of [-w, w]) for (const v of [-d, d]) F.pole(u, v, 2.7, .22, M.timber); F.pitched(0, 0, f.w, f.d, 2.7, 1.5, i % 2 ? M.zinc : M.rust, { overhang: .7, ends: M.plank }); F.wall('u', i % 2 ? d : -d, -w, w, .95, M.plank, [], 0, false, .14); U.bench(...F.at(0, (i % 2 ? 1 : -1) * (d - .7)), i % 2 ? Math.PI : 0, base); F.thing(w * .5, (i % 2 ? -1 : 1) * d * .4, 1.5, .76, .8, M.timber);
  }
  for (const [x, z, yaw] of [[64, -178, .3], [84, -180, -.2], [94, -164, .9], [70, -156, .1]] as const) { const y = ground(x, z), f = on(x, z, yaw, y); f.pitched(0, 0, 2.6, 3.4, .06, 1.6, pick([M.orange, M.tarp, M.green], Math.round(x)), { along: 'v', overhang: 0 }); f.bar(0, 0, 2.2, 3.2, 0, 1.2, false, false); }
  round(78, ground(78, -174) + .14, -174, .9, .3, M.grey); for (let i = 0; i < 4; i++) U.log(...spot(78, -174, i * Math.PI / 2 + .4, 0, 3.4), 2.4, i * Math.PI / 2 + .4); U.boat(190, -158, .5, 4.4); U.boat(176, -160, -.3, 4.8); U.boat(-222, -132, 1.1, 4.6); U.boat(-98, -172, .2, 5); U.boat(-242, 12, 1.4, 4.6); U.crates(160, -157, .4, 5); U.nets(184, -146, .2, 5); U.board(148, -146, .6); U.stack(104, -166, .5, 3, 1); U.traps(58, -166, 1);
  // The old plantation field: a line of drums and tyres where people shoot at cans, and a leaning store.
  U.fence([[62, 32], [62, 6], [63, -22]], { gap: (x, z) => distanceToLanes(x, z) < 1 }); U.fence([[105, 26], [106, 0], [105, -26]], { gap: (x, z) => distanceToLanes(x, z) < 1 });

  // Yards: what stands about the houses. Each is `u` along the house and `v` before it, and is left out if it would stand on a lane.
  type Yard = readonly [kind: string, u: number, v: number, yaw?: number, size?: number];
  const YARDS: Record<string, readonly Yard[]> = {
    'well-house': [['well', 10, 5], ['washing', -9, -4, 1.2], ['jars', 8.4, -3], ['coop', -9.6, 3.4], ['stack', 3, -7.4]], 'lane-house': [['tank', 9, -3], ['bikes', -8.4, 3.4, 1.5], ['pots', 2, 7.4], ['washing', 8.6, 5, .2]], 'fruit-house': [['net', -11, 6], ['net', 11.4, 4], ['jars', 9, -4], ['cart', -9.4, -3.6]], 'stump-house': [['coop', 9.6, 4], ['stack', -9, 4, .3], ['drums', 8.4, -4], ['pots', -3, 8]],
    'corner-house': [['tank', -9, -3], ['bikes', 8.6, 3, 1.6], ['washing', -8.4, 5, .5], ['pots', 3, 8]], 'field-house': [['coop', -9.6, 3], ['boat', 9.6, 0, 1.5], ['generator', -9.4, -4], ['stack', 4, 8.4]], 'lower-house': [['washing', 10, 3, 1.2], ['stack', -9.4, 4, 1.4], ['jars', -9, -3], ['coop', 9.4, -5]], 'durian-house': [['net', 9.6, 6], ['net', -10.4, 6], ['drums', 8.4, -3], ['cart', -8.6, -3]],
    'shore-house': [['boat', 10.4, 2, 1.3], ['nets', -10, 5, .4], ['traps', -9, -3], ['jars', 9, -4]], 'road-house': [['bikes', -8.6, 3, 1.5], ['tank', 8.8, -3], ['pots', 4, 7.6], ['stack', -8.4, -4]], 'pond-house': [['nets', 9.6, 4, .9], ['traps', -8.8, 4], ['generator', 9, -4]], 'creek-house': [['boat', 10, 4, 1.4], ['traps', -9.6, 3], ['washing', -9.6, -4, 1.3], ['jars', 9, -4]],
    'north-house': [['stack', 9, 3, 1.5], ['coop', -9.4, 4], ['tank', -8.8, -4]], 'ketam-house': [['bikes', 8.6, 4, 1.5], ['drums', -8.4, 3], ['washing', -9, -4, 1.2], ['jars', 8.6, -4]],
  };
  const free = (x: number, z: number, r: number, lane = .7) => distanceToLanes(x, z) > lane + r * .6 && inland(x, z) > 1.5 && !insidePit(x, z) && !obstacles.some(o => o.maxY !== .2 && (o.minY ?? -9) < ground(x, z) + 2 && (o.maxY ?? 99) > ground(x, z) + .05 && x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r) && !places.some(p => p.connections.some(c => x > Math.min(c.from.x, c.to.x) - 2 && x < Math.max(c.from.x, c.to.x) + 2 && z > Math.min(c.from.z, c.to.z) - 2 && z < Math.max(c.from.z, c.to.z) + 2));
  for (const h of UBIN_HOUSES) for (const [kind, u, v, yaw = 0] of YARDS[h.id] ?? []) {
    const [x, z] = spot(h.x, h.z, h.yaw ?? 0, u, v), turn = (h.yaw ?? 0) + yaw; if (!free(x, z, kind === 'boat' || kind === 'net' ? 1.8 : 1.1)) continue;
    if (kind === 'well') U.well(x, z); else if (kind === 'washing') U.washing(x, z, turn, 5); else if (kind === 'stack') U.stack(x, z, turn, 2.4, 1.1, M.dark); else if (kind === 'tank') U.tank(x, z, turn); else if (kind === 'bikes') U.bicycles(x, z, turn, 3); else if (kind === 'pots') U.pots(x, z, turn, 5); else if (kind === 'drums') U.drums(x, z, 3); else if (kind === 'generator') U.generator(x, z, turn); else if (kind === 'cart') U.cart(x, z, turn); else if (kind === 'boat') U.boat(x, z, turn, 4.6); else if (kind === 'nets') U.nets(x, z, turn, 4.4); else if (kind === 'traps') U.traps(x, z, turn);
    else if (kind === 'jars') { const y = ground(x, z); for (const [a, b, r] of [[0, 0, .5], [.95, .2, .42], [.4, .9, .46]] as const) { round(x + a, y + .42, z + b, r, 1, M.clay); round(x + a, y + .94, z + b, r * .8, .08, M.plank); } stop(x + .4, z + .35, 1.8, 1.6, y - .2, y + .96); }
    else if (kind === 'coop') { const F = on(x, z, turn); F.thing(0, 0, 2.2, .95, 1.3, M.net); F.lean(0, 0, 2.6, 1.8, 1.3, 1, M.zinc); for (let i = 0; i < 4; i++) hen(...F.at(1.6 + hash(i, x) * 2.4, 1.4 + hash(i, z) * 2.4)); }
    // Young durian or longan with a net slung under it to catch the fruit.
    else if (kind === 'net') { fruit(x, z, 5.4); const y = ground(x, z); for (const [a, b] of [[-2, -2], [2, -2], [2, 2], [-2, 2]] as const) piece(x + a, y + .8, z + b, .08, 1.8, .08, M.timber); for (const s of [-1, 1]) { piece(x + s * 2, y + 1.5, z, .04, .04, 4, M.net); piece(x, y + 1.5, z + s * 2, 4, .04, .04, M.net); } U.shrub(x + 1.3, z - 1.4, .7, .9); }
  }
  // A rail fence or a hedge across the front of each yard, open before the steps.
  UBIN_HOUSES.forEach((h, n) => {
    const at = (u: number, v: number) => spot(h.x, h.z, h.yaw ?? 0, u, v), w = h.w / 2 + 4.4, v = h.d / 2 + 5.4, door = at(-.3, v), shut = (x: number, z: number) => Math.hypot(x - door[0], z - door[1]) < 2.4 || !free(x, z, .5, .5) || inland(x, z) < 3;
    if (n % 3) { U.fence([at(-w, v), at(w, v)], { m: n % 2 ? M.timber : M.plank, h: 1.1, gap: shut }); U.fence([at(n % 2 ? w : -w, v), at(n % 2 ? w : -w, -h.d / 2 - 3)], { m: M.timber, h: 1.1, gap: shut }); }
    else for (let u = -w; u <= w; u += 1.25) { const [x, z] = at(u, v); if (!shut(x, z)) U.shrub(x, z, .8, 1.5, U.leaves[2]); }
  });
  function hen(x: number, z: number) { const y = ground(x, z), m = pick([M.rust, M.white, M.dark], Math.floor(hash(x, z) * 3)), yaw = hash(z, x) * 6, f = on(x, z, yaw, y); f.put(0, .26, 0, .34, .24, .2, m); f.put(.2, .42, 0, .12, .24, .1, m); f.put(.22, .57, 0, .08, .06, .04, M.red); f.put(-.2, .38, 0, .14, .2, .06, M.black); f.put(0, .08, 0, .05, .18, .1, M.ochre); }
  function trunk(x: number, z: number, girth: number, height = 7) { const y = ground(x, z); stop(x, z, girth, girth, y - 1, y + height, 0, false, false); }
  function fruit(x: number, z: number, height: number) { plant('yellow-rain-tree', x, z, height, ground(x, z)); trunk(x, z, .5, 4); }

  // Lamps where people live, a bench, a bin or a finger post along the lanes elsewhere.
  const match = arenaPoints('pulau-ubin');
  UBIN_LANES.forEach((l, index) => {
    let walked = 7; for (let i = 1; i < l.points.length; i++) {
      const [ax, az] = l.points[i - 1], [bx, bz] = l.points[i], length = Math.hypot(bx - ax, bz - az); walked += length; if (walked < (l.kind === 'concrete' ? 15 : 27)) continue; walked = 0;
      const yaw = Math.atan2(-(bz - az), bx - ax), side = hash(index, i) < .5 ? 1 : -1, [x, z] = spot(bx, bz, yaw, 0, side * (l.width / 2 + 1.1)); if (!free(x, z, .7, .1) || match.some(p => Math.hypot(p.x - x, p.z - z) < 5)) continue;
      if (l.kind === 'concrete') U.lamp(x, z, yaw + (side > 0 ? Math.PI : 0)); else if (l.kind !== 'rock') { const n = hash(i, index, 3); if (n < .5) U.bench(x, z, yaw + (side > 0 ? Math.PI : 0)); else if (n < .7) U.bin(x, z); else U.finger(x, z, [yaw, yaw + Math.PI]); }
    }
  });

  // Planting. `clear` is every place a trunk may not stand; `free` is somewhere nothing stands yet.
  const kept = [...PULAU_UBIN_STAMPS.map(p => ({ ...p, r: 5 })), ...arenaPoints('pulau-ubin').flatMap(p => [-7, 0, 7].map(dx => ({ x: p.x + dx, z: p.z, r: dx ? 2.4 : 3.4 }))), ...REGION_SECTORS['pulau-ubin'].flatMap(s => [...s.anchors, ...s.foodAnchors ?? []]).map(p => ({ ...p, r: 3.4 })), { ...PULAU_UBIN_SPAWN, r: 7 }, { ...PUAKA_TOP, r: 9 }, { x: UBIN_RANGE.x, z: UBIN_RANGE.z, r: 12 }];
  const lots: readonly Lot[] = [...Object.values(B), ...UBIN_HOUSES, ...UBIN_SHELTERS, ...UBIN_LANDINGS, UBIN_COURT, UBIN_SQUARE, { x: UBIN_RANGE.x, z: -3, w: UBIN_RANGE.halfX * 2, d: 62 }, { x: -165.6, z: -74, w: 8, d: 18 }, { x: -104.6, z: -36, w: 6, d: 5 }, ...UBIN_SHEDS.map(([, x, z, w, d]) => ({ x, z, w: w + 1, d: d + 1 }))];
  const fallen = (x: number, z: number) => { const s = Math.sin(UBIN_TREE.heading), c = Math.cos(UBIN_TREE.heading), a = (x - UBIN_TREE.x) * s + (z - UBIN_TREE.z) * c, b = (x - UBIN_TREE.x) * c - (z - UBIN_TREE.z) * s; return a > -3 && a < 15 && Math.abs(b) < 5; };
  const clear = (x: number, z: number, margin = 0) => inland(x, z) > 2.4 + margin && distanceToLanes(x, z) > 1.3 + margin && !insidePit(x, z) && lineDistance(UBIN_QUARRY, x, z, true) > 3 + margin && lineDistance(PEKAN_QUARRY, x, z, true) > 2.6 + margin && !UBIN_PONDS.some(p => lineDistance(p, x, z, true) < 1.4 + margin) && !insideWater(x, z) && !lots.some(f => inLot(f, x, z, 2 + margin)) && !fallen(x, z) && !kept.some(p => Math.hypot(x - p.x, z - p.z) < p.r + margin);
  stageTree(k, 'village-tree', UBIN_TREE.x, UBIN_TREE.z, UBIN_TREE.heading, UBIN_TREE.length);
  // Sheds that come down: a shade over the dressed stone, one over the bicycles where the road forks, one by the orchard path.
  for (const [id, x, z, w, d] of UBIN_SHEDS) stageCanopy(k, id, x, z, w, d, ground(x, z));
  const tree = (species: Parameters<typeof plant>[0], x: number, z: number, height: number) => { const placed = plant(species, x, z, height, ground(x, z)); trunk(x, z, Math.max(.6, placed.model.radius * placed.scale * 2.2), height * .6); };
  const palm = (species: Parameters<typeof k.palm>[0], x: number, z: number, height: number, girth = .45) => { k.palm(species, x, z, height, ground(x, z)); if (girth) trunk(x, z, girth, height * .8); };
  function under(x: number, z: number, wild = false) { const n = hash(x, z, 50), y = ground(x, z); if (n < .12) plant('torch-ginger', x, z, 1.9 + hash(x, z, 51) * 1.3, y); else if (n < .24) plant('heliconia', x, z, 1.3 + hash(x, z, 51) * .6, y); else if (wild && n < .5) k.palm('tree-fern', x, z, 1.5 + hash(x, z, 51) * 1.9, y); else if (n < .58) k.palm('cycad', x, z, .9 + hash(x, z, 51) * .8, y); else U.shrub(x, z, .9 + hash(x, z, 51) * .7, 1 + hash(x, z, 52) * 1.1); }
  // Rubber in rows where the plantation was, and coconuts in rows above the south-east shore.
  for (let x = 66; x < 122; x += 6.4) for (let z = 34; z < 98; z += 7.6) { const px = x + (hash(x, z) - .5) * .8 + (z - 60) * .12, pz = z + (hash(z, x) - .5) * .8; if (x > 90 && z > 80 || !clear(px, pz, -.1) || !free(px, pz, .8)) continue; if (hash(x, z, 5) < .86) tree('jelutong-young', px, pz, 8 + hash(x, z, 6) * 2.4); }
  for (let x = 88; x < 150; x += 7) for (let z = 100; z < 146; z += 7.4) { const px = x + (hash(x, z) - .5) * 1.4, pz = z + (hash(z, x) - .5) * 1.4; if (clear(px, pz, -.2) && free(px, pz, .8) && hash(x, z, 5) < .84) palm('coconut', px, pz, PALM_SPECS.coconut.height * (.62 + hash(x, z, 6) * .35)); }
  // The forest: tembusu, jelutong and a few great kapur and jelawai inland; coconuts lean out along the shore.
  for (let x = -248; x <= 246; x += 7.4) for (let z = -194; z <= 166; z += 7.4) {
    const px = x + (hash(x, z) - .5) * 4.6, pz = z + (hash(x, z, 1) - .5) * 4.6, d = inland(px, pz); if (d < 2.6 || !clear(px, pz, .3) || !free(px, pz, .9)) continue;
    const n = hash(x, z, 2), size = hash(x, z, 3);
    if (d < 13 && Math.abs(px + 131) > 24 && (px < 140 || pz < 40)) { if (n < .5) palm('coconut', px, pz, PALM_SPECS.coconut.height * (.6 + size * .4)); continue; }
    if (hash(x, z, 4) > wood(px, pz)) continue;
    if (px > -38 && px < 78 && pz > -14 || pz > 80 && px > -108 && px < 82) { if (n < .4) palm('coconut', px, pz, PALM_SPECS.coconut.height * (.6 + size * .3)); else fruit(px, pz, 5 + size * 2.4); }
    else if (n > .95 && clear(px, pz, 2)) { const giant = plant('jelawai-jaha', px, pz, 22 + size * 6, ground(px, pz)); trunk(px, pz, giant.model.footing * giant.scale, 12); } else if (n > .84) tree('kapur', px, pz, 14 + size * 5); else if (n > .5) tree('jelutong-young', px, pz, 9 + size * 6); else tree('tembusu', px, pz, 8 + size * 5);
  }
  // Mangroves stand in the water of the eastern bay and along the creek, on arching roots.
  for (let x = -154; x <= 244; x += 5) for (let z = 24; z <= 152; z += 5) {
    const px = x + (hash(x, z, 70) - .5) * 3, pz = z + (hash(x, z, 71) - .5) * 3, d = -inland(px, pz), bay = px > 146 && pz > 58, creek = px < -112; if (!(bay || creek) || d < .8 || d > (bay ? 46 : 9) || onDeck(px, pz, 1.5) || hash(x, z, 72) > (bay ? .74 : .6)) continue;
    const height = 4.4 + hash(x, z, 73) * 2.4; plant('tembusu', px, pz, height, .5); stop(px, pz, .5, .5, -1, height * .6, 0, false, false);
    U.beam([px, -.2, pz], [px, 1.4, pz], .13, M.dark); for (let i = 0; i < 5; i++) { const a = i * 1.257 + hash(x, z, 74) * 6, r = 1 + hash(x + i, z, 75) * .7; U.beam([px, .9 + hash(i, x) * .4, pz], [px + Math.cos(a) * r * .6, .45, pz + Math.sin(a) * r * .6], .05, M.dark); U.beam([px + Math.cos(a) * r * .6, .45, pz + Math.sin(a) * r * .6], [px + Math.cos(a) * r, -1, pz + Math.sin(a) * r], .05, M.dark); }
  }
  // Their breathing roots, like pencils in the mud along both sides of the creek and the bay's shore.
  const mud = createWaterScenery(k, UBIN_WATER, 17);
  for (let x = -154; x <= 200; x += .35) { if (x > -112 && x < 146) continue; for (let z = 22; z <= 156; z += .35) {
    const px = x + hash(x, z, 91) * .35, pz = z + hash(x, z, 92) * .35, y = ubinBedHeight(px, pz); if (y < UBIN_WATER - .25 || y > UBIN_WATER + .3 || hash(Math.floor(px / 2.5), Math.floor(pz / 2.5), 93) < .35 || hash(x, z, 94) > .6) continue;
    const d = inland(px, pz); if (d > .5 || d < -5 || onDeck(px, pz, .3)) continue;
    mud.pencil(px, y, pz);
  } }
  mud.finish('mangrove-roots');
  // Rocks and fallen trunks in the trees, then the undergrowth; reeds at the ponds.
  for (let x = -244; x <= 242; x += 13) for (let z = -188; z <= 160; z += 13) {
    const px = x + (hash(x, z, 80) - .5) * 9, pz = z + (hash(x, z, 81) - .5) * 9, w = wood(px, pz); if (hash(x, z, 82) > .3 + w * .5 || !clear(px, pz, .9) || !free(px, pz, 2)) continue;
    const yaw = hash(x, z, 83) * Math.PI; if (hash(x, z, 84) < .42 && [-2.8, 2.8].every(u => { const [a, b] = spot(px, pz, yaw, u, 0); return clear(a, b, .2) && free(a, b, .7); })) U.log(px, pz, 5.6, yaw); else U.rock(px, pz, 1.2 + hash(x, z, 85) * 1.2, 1.1 + hash(x, z, 86) * 1.3);
  }
  for (let x = -246; x <= 244; x += 4.4) for (let z = -192; z <= 164; z += 4.4) { const px = x + (hash(x, z, 53) - .5) * 3.4, pz = z + (hash(x, z, 54) - .5) * 3.4, w = wood(px, pz); if (hash(x, z, 55) < .05 + w * .5 && clear(px, pz, -.6) && free(px, pz, .5)) under(px, pz, w > .5); }
  for (const p of [...UBIN_PONDS, UBIN_QUARRY_WATER, PEKAN_QUARRY_WATER]) p.forEach(([x, z], i) => { const a = i * 2.4, px = x + Math.cos(a) * 1.2, pz = z + Math.sin(a) * 1.2; if (hash(x, z, 90) < .55 && distanceToLanes(px, pz) > .5) for (let n = 0; n < 6; n++) U.reed(px + (hash(i, n) - .5) * 1.8, pz + (hash(n, i) - .5) * 1.8, 1 + hash(i, n, 2) * .9, 0); });
  // Whatever is still bare for a dozen metres gets a rock, a stack or a fallen trunk, so that no ground is only crossed.
  for (let x = -240; x <= 240; x += 8) for (let z = -186; z <= 160; z += 8) {
    const stands = (px: number, pz: number, r: number) => obstacles.some(o => { if (o.maxY === .2) return false; const y = ground((o.minX + o.maxX) / 2, (o.minZ + o.maxZ) / 2); return (o.maxY ?? 99) > y + .7 && Math.hypot(Math.max(0, o.minX - px, px - o.maxX), Math.max(0, o.minZ - pz, pz - o.maxZ)) < r; });
    if (inland(x, z) < 3 || insidePit(x, z) || stands(x, z, 7.5)) continue; const spots = [[0, 0], [3, 2], [-3, 2], [2, -3], [-2, -3], [5, 0], [0, 5], [-5, 0], [0, -5]].map(([a, b]) => [x + a, z + b] as const).find(([a, b]) => clear(a, b, .5) && free(a, b, 1.5)); if (!spots) continue;
    const [px, pz] = spots, n = hash(px, pz, 95); if (pz > 82 && px > -108 && px < 82) { if (n < .3) U.crates(px, pz, n * 9, 6); else if (n < .5) U.cart(px, pz, n * 9); else if (n < .75) U.stack(px, pz, n * 9, 2.4, 1.1, M.dark); else U.drums(px, pz, 3); continue; }
    if (n < .6) U.rock(px, pz, 1.1 + n, 1.1 + n * .8); else U.stack(px, pz, n * 9, 2.4, 1, M.dark);
  }

  const car = k.car(M.mint, mat('#769b9f', .3, .2), M.cream, M.black), stamps = k.stampRings(PULAU_UBIN_STAMPS, mat('#eda047'));
  stamps.forEach((stamp, i) => { stamp.userData.baseY = ground(PULAU_UBIN_STAMPS[i].x, PULAU_UBIN_STAMPS[i].z); });
  // No reviewed photograph informed this geometry: it is drawn from general knowledge and the pages docs/PULAU-UBIN.md names.
  scene.userData.referenceFeatures = [];
  // No grass on the sand, in the water or on the quarries' stone and the hill's bare top, and no lamp there either.
  scene.userData.bareGround = (x: number, z: number) => inland(x, z) < 3.6 || insideWater(x, z) || insidePit(x, z) || Math.min(lineDistance(UBIN_QUARRY, x, z, true), lineDistance(PEKAN_QUARRY, x, z, true)) < 2 || Math.hypot(x - PUAKA_TOP.x, z - PUAKA_TOP.z) < 11;
  scene.userData.districtFeatures = ['bending-island-shore', 'bumboat-landing', 'village-street', 'eating-places-on-stilts', 'wayang-stage', 'kampong-houses', 'granite-quarries', 'puaka-hill', 'prawn-ponds', 'ketam-trails', 'mangrove-boardwalk', 'viewing-tower', 'visitor-cottage'];
  const world = withVerticalPlaces(k.finish({ car, stamps, beforeBatch() {
    // One draw casts or does not, whichever piece of it is asked; and where two materials' pieces share a plane, the surface
    // pass would cut one up into a draw of its own: each material's pieces are larger than drawn by a different hair.
    const casting = new Set<string>(), size = new THREE.Box3(), order = new Map<string, number>(), solids = new Set(['BoxGeometry', 'CylinderGeometry', 'ExtrudeGeometry']);
    const plain = scene.children.filter((child): child is THREE.Mesh => child instanceof THREE.Mesh && !Array.isArray(child.material) && solids.has(child.geometry.type));
    const key = (mesh: THREE.Mesh) => `${mesh.geometry.uuid}:${(mesh.material as THREE.Material).uuid}`;
    for (const mesh of plain) if (mesh.castShadow) casting.add(key(mesh));
    for (const mesh of plain) { const id = (mesh.material as THREE.Material).uuid; if (!order.has(id)) order.set(id, order.size + 1); mesh.scale.addScalar(order.get(id)! * .0005); }
    // The ground cover lays every low level piece flat, for paving's sake; one the least bit out of level is left standing.
    for (const mesh of plain) if (Math.abs(mesh.rotation.x) + Math.abs(mesh.rotation.z) < 1e-6) { size.setFromObject(mesh); if (size.max.y > .24 && size.max.y <= .61) mesh.rotation.z = 2e-4; }
    for (const mesh of plain) if (casting.has(key(mesh))) mesh.castShadow = true;
  }, animate: time => { ferry.animate(time); stamps.forEach(stamp => { stamp.position.y += stamp.userData.baseY; }); } }), places);
  const dispose = world.dispose; world.dispose = () => { terrain.dispose(); dispose(); };
  return world;
}
