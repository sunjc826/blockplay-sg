/** The gardens east of the boulevard, without their road: lawn out to the edge of the district, one walk that winds
 * from the Flyer forecourt past both conservatories, along a lake and through the Supertrees to the south, a walk
 * over from the Sands garden, one between the conservatories, and a boardwalk straight across the lake, which is the
 * short way and the open one. Two shelters, four hedges and two more Supertrees give the walks cover, and the lawn is
 * planted with the island's own species, modelled as the Botanic Gardens' are (plant-models, palm-models): rain
 * trees, tembusu and kapur in groups, and beds of heliconia, torch ginger, cycads, tree ferns and
 * sealing-wax palms along the walks. This module says where each stands; the scene plants them. World metres. Built from the plan the owner
 * agreed on the review board on 2026-12-13 (src/plans/marina-gardens.ts), who asked for more planting than was
 * drawn. The lake, the shelters and the planting are invented for the level; the game reads this file, not the plan. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Obstacle } from './region-collision';
import { smoothPlanLine, type PlanPoint } from './level-plan';
import { PLANT_SPECS, type PlantSpecies } from './plant-species';
import type { PalmSpecies } from './palm-species';

export interface GardenWalk { id: string; name?: string; width: number; path: PlanPoint[]; smooth?: boolean }
export const MARINA_GARDENS = {
  /** The lake, as the corners its shore is rounded through. The district ends at x 232.8, so it is narrower than drawn. */
  lake: [[213, -44], [221, -47], [225, -32], [224, -8], [218, 3], [211, -1], [208, -20]] as PlanPoint[],
  boardwalk: { z: -26, minX: 205, maxX: 229.5, width: 3 },
  walks: [
    { id: 'garden-walk', name: 'Garden walk', width: 5, path: [[150, -124], [170, -128], [192, -122], [205, -108], [208, -84], [204, -60], [203, -30], [204, -6], [200, 14], [196, 26], [197, 50], [201, 70], [192, 90], [160, 99], [150, 99]] },
    { id: 'supertree-walk', name: 'Supertree walk', width: 4, path: [[134, 18], [150, 18], [162, 22], [176, 24], [196, 26]] },
    { id: 'dome-walk', name: 'Dome walk', width: 4, path: [[134, -74], [160, -74], [188, -74], [206, -70]] },
    { id: 'lake-walk', width: 3.5, path: [[204, -52], [216, -55], [227, -48], [229.5, -20], [227, 6], [216, 12], [203, 10]] },
  ] as GardenWalk[],
  shelters: [{ id: 'shelter-flower', minX: 194, maxX: 201, minZ: -104, maxZ: -97, open: 1 }, { id: 'shelter-lake', minX: 212, maxX: 220, minZ: 15, maxZ: 21, open: -1 }],
  hedges: [{ id: 'hedge-domes', minX: 212, maxX: 213.5, minZ: -96, maxZ: -84 }, { id: 'hedge-cloud', minX: 196, maxX: 197.5, minZ: -46, maxZ: -34 },
    { id: 'hedge-grove', minX: 201, maxX: 211, minZ: 42, maxZ: 43.5 }, { id: 'hedge-south', minX: 176, maxX: 188, minZ: 84, maxZ: 85.5 }],
  hedgeHeight: 1.4, shelterHeight: 4.5,
  supertrees: [{ id: 'supertree-east', x: 205, z: 32, radius: 5, height: 15 }, { id: 'supertree-far', x: 209, z: 58, radius: 5, height: 13 }],
};
const g = MARINA_GARDENS;
export const gardenWalkLine = (walk: GardenWalk) => walk.smooth === false ? walk.path : smoothPlanLine(walk.path, false, 8);
/** The lake's shore, rounded. */
export const gardenLakeShore = () => smoothPlanLine(g.lake, true, 5);
/** A convex outline cut off on one side of a line across it. */
function clip(outline: readonly PlanPoint[], z: number, keepBelow: boolean): PlanPoint[] {
  const inside = (p: PlanPoint) => keepBelow ? p[1] <= z : p[1] >= z, out: PlanPoint[] = [];
  outline.forEach((a, i) => { const b = outline[(i + 1) % outline.length]; if (inside(a)) out.push(a); if (inside(a) !== inside(b)) out.push([a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]), z]); });
  return out;
}
/** The water either side of the boardwalk. */
export function gardenLakeWaters(): PlanPoint[][] { const shore = gardenLakeShore(), b = g.boardwalk; return [clip(shore, b.z - b.width / 2, true), clip(shore, b.z + b.width / 2, false)]; }
const inLake = (x: number, z: number, grow = 0) => { const shore = g.lake, c = [shore.reduce((s, p) => s + p[0], 0) / shore.length, shore.reduce((s, p) => s + p[1], 0) / shore.length]; return shore.every((a, i) => { const b = shore[(i + 1) % shore.length], cross = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]), ref = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); return cross * Math.sign(ref) > -grow * Math.hypot(b[0] - a[0], b[1] - a[1]); }); };
export const gardenInLake = inLake;
const lines = () => g.walks.map(w => ({ walk: w, line: gardenWalkLine(w) }));
const gap = (x: number, z: number) => lines().reduce((least, { walk, line }) => Math.min(least, line.reduce((m, p) => Math.min(m, Math.hypot(p[0] - x, p[1] - z)), Infinity) - walk.width / 2), Infinity);
/** What already stands in the gardens and must be kept clear: the conservatories, the three Supertrees and their
 * walkway, and the row of rain trees by the boulevard. */
const KEEP = [{ x: 172, z: -100, r: 22 }, { x: 173, z: -57, r: 19 }, { x: 174.6, z: 9, r: 8 }, { x: 182.4, z: 39, r: 8 }, { x: 173.4, z: 69.6, r: 8 },
  // The gardens sector's anchors (region-sectors): bots gather on them and the range parks a car on them. The
  // south one is a meadow with no trees, wide enough to set a helicopter down.
  { x: 196.2, z: 84, r: 17 }, { x: 195.6, z: -78, r: 7 }, { x: 226.8, z: 10.2, r: 7 }, { x: 148.8, z: .6, r: 7 }, { x: 148.8, z: -108.6, r: 7 }];
const taken = (x: number, z: number, clear: number) => gap(x, z) < clear || inLake(x, z, 1.5) || KEEP.some(k => Math.hypot(k.x - x, k.z - z) < k.r) || (x > 184 && x < 192 && z > 6 && z < 80)
  || g.shelters.some(s => x > s.minX - 2 && x < s.maxX + 2 && z > s.minZ - 2 && z < s.maxZ + 2) || g.hedges.some(h => x > h.minX - 1.5 && x < h.maxX + 1.5 && z > h.minZ - 1.5 && z < h.maxZ + 1.5)
  || g.supertrees.some(s => Math.hypot(s.x - x, s.z - z) < s.radius + 2) || x < 153 || x > 231 || z < -127 || z > 89.5 || (Math.abs(z - g.boardwalk.z) < 4 && x > 203);
/** A repeatable scatter: the same gardens every time. */
function scatter(seed: number) { let s = seed; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
/** How tall each kind of tree is grown here, as a share of its full height (plant-species): a garden's trees, not a forest's. */
const TREES: readonly { species: PlantSpecies; share: number; trunk: number }[] = [
  { species: 'rain-tree', share: .5, trunk: .5 }, { species: 'yellow-rain-tree', share: .5, trunk: .45 }, { species: 'tembusu', share: .55, trunk: .4 },
  { species: 'kapur', share: .6, trunk: .4 }];
export interface GardenPlant { kit: 'plant' | 'palm'; species: PlantSpecies | PalmSpecies; x: number; z: number; height: number; /** Half the width of what stops a walker; 0 for a clump that stops nobody. */ solid: number }
/** Trees, in groups on the lawn and singly along the walks. Each has a trunk that stops a walker. */
export function gardenTrees(): GardenPlant[] {
  const random = scatter(71), out: GardenPlant[] = [];
  const add = (x: number, z: number, pick: number) => {
    if (taken(x, z, 2.6) || out.some(t => Math.hypot(t.x - x, t.z - z) < 6.5)) return;
    // Kapur, the tallest, keeps to the far edge; the broad rain trees keep off the walks' shoulders.
    const kind = x > 216 && pick > .5 ? TREES[3] : TREES[Math.floor(pick * 3) % 3];
    out.push({ kit: 'plant', species: kind.species, x, z, height: PLANT_SPECS[kind.species as PlantSpecies].height * kind.share * (.88 + random() * .26), solid: kind.trunk });
  };
  // Along the walks, a tree every so often on alternate sides.
  for (const { walk, line } of lines()) for (let i = 6; i < line.length - 4; i += walk.id === 'garden-walk' ? 9 : 11) {
    const a = line[i - 1], b = line[i + 1], length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, side = (i / 9 | 0) % 2 ? 1 : -1, by = walk.width / 2 + 4 + random() * 2;
    add(line[i][0] - (b[1] - a[1]) / length * side * by, line[i][1] + (b[0] - a[0]) / length * side * by, random());
  }
  // Groups on the open lawn, most of them out towards the east edge where the road was.
  for (const [cx, cz, count] of [[220, -112, 6], [224, -74, 5], [218, -64, 4], [222, 34, 5], [224, 62, 6], [214, 84, 5], [166, -20, 5], [162, 34, 4], [164, 88, 4], [186, -22, 4], [158, -40, 5], [160, 60, 5], [214, -98, 5], [226, 12, 4], [192, -66, 4], [226, 84, 5], [168, 50, 4]])
    for (let n = 0; n < count; n++) add(cx + (random() - .5) * 20, cz + (random() - .5) * 22, random());
  return out;
}
/** Planting beds beside the walks and round the lake: a round of ground cover with one kind of plant on it. */
export function gardenBeds() {
  const random = scatter(29), out: { x: number; z: number; r: number; kind: number }[] = [], trees = gardenTrees();
  const add = (x: number, z: number, r: number) => { if (!taken(x, z, r + .4) && !trees.some(t => Math.hypot(t.x - x, t.z - z) < r + 1.2) && !out.some(b => Math.hypot(b.x - x, b.z - z) < b.r + r + .6)) out.push({ x, z, r, kind: random() * 8 | 0 }); };
  for (const { walk, line } of lines()) for (let i = 2; i < line.length - 2; i += 3) for (const side of [-1, 1]) {
    const a = line[i - 1], b = line[i + 1], length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, r = 1.5 + random() * .9, by = walk.width / 2 + r + .5 + random() * 1.6;
    if (random() > .2) add(line[i][0] - (b[1] - a[1]) / length * side * by, line[i][1] + (b[0] - a[0]) / length * side * by, r);
  }
  const shore = gardenLakeShore(), mid = [shore.reduce((s, p) => s + p[0], 0) / shore.length, shore.reduce((s, p) => s + p[1], 0) / shore.length];
  shore.forEach((p, i) => { if (i % 3) return; const d = Math.hypot(p[0] - mid[0], p[1] - mid[1]); add(p[0] + (p[0] - mid[0]) / d * 2.6, p[1] + (p[1] - mid[1]) / d * 2.6, 1.4 + random() * .5); });
  return out;
}
/** What grows on each bed. Heliconia is the commonest and stands chest high; torch ginger hides a standing figure;
 * cycads and tree ferns are low and stiff; a sealing-wax palm is a clump of red stems that stops a walker. */
export function gardenBedPlants(): GardenPlant[] {
  const random = scatter(53), out: GardenPlant[] = [];
  for (const bed of gardenBeds()) {
    const round = (count: number, make: (x: number, z: number, n: number) => GardenPlant) => { for (let n = 0; n < count; n++) { const a = n / count * Math.PI * 2 + random() * 2, r = count > 1 ? bed.r * .5 : 0; out.push(make(bed.x + Math.cos(a) * r, bed.z + Math.sin(a) * r, n)); } };
    if (bed.kind < 4) round(bed.r > 1.9 ? 4 : 3, (x, z) => ({ kit: 'plant', species: 'heliconia', x, z, height: 1.4 + random() * .5, solid: 0 }));
    else if (bed.kind < 6) round(2, (x, z) => ({ kit: 'plant', species: 'torch-ginger', x, z, height: 2.5 + random() * .9, solid: 0 }));
    else if (bed.kind < 7) round(3, (x, z, n) => n ? ({ kit: 'palm', species: 'cycad', x, z, height: 1 + random() * .7, solid: .45 }) : ({ kit: 'palm', species: 'tree-fern', x, z, height: 2.2 + random() * 1, solid: .3 }));
    else round(1, (x, z) => ({ kit: 'palm', species: 'sealing-wax', x, z, height: 4.6 + random() * 1.4, solid: .8 }));
  }
  return out;
}
/** Everything the scene plants in the gardens. */
/** Planting on the two new Supertrees' trunks: where on the trunk and which way out. The scene plants it. */
export function gardenTrunkPlanting() {
  const out: { x: number; z: number; y: number; angle: number; r: number; n: number }[] = [];
  for (const s of MARINA_GARDENS.supertrees) for (let i = 0; i < 12; i++) for (const y of [2, 4, 6, 8]) if (y < s.height * .64)
    out.push({ x: s.x, z: s.z, y: y + (i % 3) * .3, angle: i * Math.PI / 6, r: 1.3 - .55 * y / (s.height - 1.8), n: i });
  return out;
}
export const gardenPlants = (): GardenPlant[] => [...gardenTrees(), ...gardenBedPlants()];

/** What stops a walker and a shot: the water, the hedges, each shelter's back wall and posts, the new Supertrees,
 * the tree trunks and the stiff plants on the beds. */
export function gardenObstacles(): Obstacle[] {
  const box = (minX: number, maxX: number, minZ: number, maxZ: number, maxY: number): Obstacle => ({ minX, maxX, minZ, maxZ, maxY });
  return [
    ...gardenLakeWaters().map(outline => ({ minX: Math.min(...outline.map(p => p[0])), maxX: Math.max(...outline.map(p => p[0])), minZ: Math.min(...outline.map(p => p[1])), maxZ: Math.max(...outline.map(p => p[1])), maxY: 2, water: true, footprint: outline.map(([x, z]) => ({ x, z })) })),
    ...g.hedges.map(h => box(h.minX, h.maxX, h.minZ, h.maxZ, g.hedgeHeight)),
    ...g.shelters.flatMap(s => { const wall = s.open > 0 ? s.minZ : s.maxZ - .4; return [box(s.minX, s.maxX, wall, wall + .4, g.shelterHeight - .6),
      ...[s.minX + .2, s.maxX - .2].map(x => { const z = s.open > 0 ? s.maxZ - .2 : s.minZ + .2; return box(x - .2, x + .2, z - .2, z + .2, g.shelterHeight - .6); })]; }),
    ...g.supertrees.map(s => box(s.x - 1.3, s.x + 1.3, s.z - 1.3, s.z + 1.3, s.height)),
    ...gardenPlants().filter(p => p.solid).map(p => box(p.x - p.solid, p.x + p.solid, p.z - p.solid, p.z + p.solid, p.kit === 'plant' ? p.height * .5 : Math.min(p.height, 3))),
  ];
}

type Part = 'path' | 'edge' | 'timber' | 'stone' | 'hedge' | 'leafLight' | 'trunk' | 'shrub' | 'steel' | 'bed' | 'water' | 'roof';
/** The gardens' new parts as a handful of draws, one for each material. */
export function buildMarinaGardens(options: { water?: THREE.Material } = {}) {
  const keys: Part[] = ['path', 'edge', 'timber', 'stone', 'hedge', 'leafLight', 'trunk', 'shrub', 'steel', 'bed', 'water', 'roof'];
  const parts = {} as Record<Part, THREE.BufferGeometry[]>; for (const key of keys) parts[key] = [];
  const plain = (geometry: THREE.BufferGeometry) => { const flat = geometry.index ? geometry.toNonIndexed() : geometry; if (flat !== geometry) geometry.dispose(); flat.deleteAttribute('uv'); flat.deleteAttribute('normal'); return flat; };
  const box = (list: THREE.BufferGeometry[], x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => list.push(plain(new THREE.BoxGeometry(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)));
  /** A flat strip along a line, facing up. */
  const ribbon = (list: THREE.BufferGeometry[], line: readonly PlanPoint[], width: number, y: number, shift = 0) => {
    const edge = (side: number) => line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, by = shift + side * width / 2; return new THREE.Vector3(p[0] - (b[1] - a[1]) / length * by, y, p[1] + (b[0] - a[0]) / length * by); });
    const l = edge(-1), r = edge(1), points: THREE.Vector3[] = [];
    for (let i = 0; i < line.length - 1; i++) points.push(l[i], r[i], r[i + 1], l[i], r[i + 1], l[i + 1]);
    const geometry = new THREE.BufferGeometry().setFromPoints(points); geometry.computeVertexNormals();
    // Wound to face up whichever way the line runs.
    if ((geometry.getAttribute('normal') as THREE.BufferAttribute).getY(0) < 0) { const flipped: THREE.Vector3[] = []; for (let i = 0; i < points.length; i += 3) flipped.push(points[i], points[i + 2], points[i + 1]); geometry.setFromPoints(flipped); }
    geometry.deleteAttribute('normal'); list.push(geometry);
    return { l, r };
  };
  /** A wall down from a line to below the lawn, seen from both sides, so a strip laid on the grass has an edge. */
  const skirt = (list: THREE.BufferGeometry[], top: readonly THREE.Vector3[]) => {
    const points: THREE.Vector3[] = [];
    for (let i = 0; i < top.length - 1; i++) { const a = top[i], b = top[i + 1], c = b.clone().setY(-.14), d = a.clone().setY(-.14); points.push(a, b, c, a, c, d, a, c, b, a, d, c); }
    list.push(new THREE.BufferGeometry().setFromPoints(points));
  };
  /** A flat shape from an outline, facing up. */
  const sheet = (list: THREE.BufferGeometry[], outline: readonly PlanPoint[], y: number) => list.push(plain(new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, y, 0)));

  for (const { walk, line } of lines()) { ribbon(parts.path, line, walk.width, .034); for (const side of [-1, 1]) { const edge = ribbon(parts.edge, line, .22, .04, side * (walk.width / 2 + .11)); skirt(parts.edge, side < 0 ? edge.l : edge.r); } }
  // The lake: a bed, the water just under the lawn, a stone shore, and the boardwalk across it on short piles.
  const shore = gardenLakeShore(), b = g.boardwalk;
  sheet(parts.bed, shore, .02); sheet(parts.water, shore, .07); { const rim = ribbon(parts.stone, [...shore, shore[0]], .6, .11); skirt(parts.stone, rim.l); skirt(parts.stone, rim.r); }
  for (const [x0, x1] of [[shore.reduce((m, p) => Math.min(m, p[0]), Infinity) - .5, shore.reduce((m, p) => Math.max(m, p[0]), -Infinity) + .5]]) {
    box(parts.timber, x0, -.12, b.z - b.width / 2, x1, .16, b.z + b.width / 2);
    for (let x = x0 + .4; x < x1; x += .8) box(parts.trunk, x - .02, .16, b.z - b.width / 2, x + .02, .165, b.z + b.width / 2);
  }
  for (const h of g.hedges) { box(parts.stone, h.minX - .1, -.12, h.minZ - .1, h.maxX + .1, .25, h.maxZ + .1); box(parts.hedge, h.minX, .25, h.minZ, h.maxX, g.hedgeHeight, h.maxZ); }
  for (const s of g.shelters) {
    const top = g.shelterHeight, wall = s.open > 0 ? s.minZ : s.maxZ - .4, front = s.open > 0 ? s.maxZ - .2 : s.minZ + .2, mid = (s.minX + s.maxX) / 2;
    box(parts.stone, s.minX - .4, -.12, s.minZ - .4, s.maxX + .4, .1, s.maxZ + .4); box(parts.stone, s.minX, .1, wall, s.maxX, top - .6, wall + .4);
    for (const x of [s.minX + .2, s.maxX - .2]) box(parts.timber, x - .14, .1, front - .14, x + .14, top - .6, front + .14);
    box(parts.roof, s.minX - .9, top - .6, s.minZ - .9, s.maxX + .9, top - .42, s.maxZ + .9); box(parts.timber, s.minX - .6, top - .42, s.minZ - .6, s.maxX + .6, top - .3, s.maxZ + .6);
    for (let x = s.minX - .6; x <= s.maxX + .6; x += .7) box(parts.timber, x - .06, top - .3, s.minZ - .8, x + .06, top - .18, s.maxZ + .8);
    // A bench along the wall, and planting hard against its back.
    box(parts.timber, mid - 2.2, .45, wall + s.open * .5 + .2 - .25, mid + 2.2, .55, wall + s.open * .5 + .2 + .25); box(parts.hedge, s.minX + .3, -.12, wall - s.open * .9 + .2 - .45, s.maxX - .3, .8, wall - s.open * .9 + .2 + .45);
  }
  // Two more Supertrees, smaller than the three that stand: a trunk wrapped in planting, ribs, and an open crown.
  for (const s of g.supertrees) {
    parts.path.push(plain(new THREE.CylinderGeometry(.75, 1.3, s.height - 1.8, 9).translate(s.x, (s.height - 2) / 2 - .1, s.z)));
    parts.steel.push(plain(new THREE.TorusGeometry(s.radius, .14, 5, 18).rotateX(Math.PI / 2).translate(s.x, s.height, s.z)));
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6, c = Math.cos(angle), n = Math.sin(angle);
      const rib = (r0: number, y0: number, r1: number, y1: number, thick: number) => { const from = new THREE.Vector3(s.x + c * r0, y0, s.z + n * r0), to = new THREE.Vector3(s.x + c * r1, y1, s.z + n * r1), length = from.distanceTo(to), geometry = new THREE.CylinderGeometry(thick, thick, length, 4); geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize())); parts.steel.push(plain(geometry.translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2))); };
      rib(1.25, .6, 1.1, s.height * .66, .09); rib(1.1, s.height * .66, s.radius * .6, s.height - 1.6, .09); rib(s.radius * .6, s.height - 1.6, s.radius, s.height, .07);
    }
  }
  // Each bed is a low round of ground cover inside a stone edge; what grows on it is planted by the scene.
  for (const bed of gardenBeds()) {
    parts.edge.push(plain(new THREE.CylinderGeometry(bed.r + .12, bed.r + .12, .2, 18).translate(bed.x, -.02, bed.z)));
    parts.shrub.push(plain(new THREE.CylinderGeometry(bed.r, bed.r, .24, 18).translate(bed.x, 0, bed.z)));
  }

  const group = new THREE.Group(); group.name = 'Marina gardens';
  const standard = (color: string, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: .9, ...more });
  const materials: Record<Part, THREE.Material> = {
    path: standard('#d9cfb6'), edge: standard('#b7ad95'), timber: standard('#8a6b4b'), stone: standard('#c2bdaf'), hedge: standard('#46733a'), leafLight: standard('#5b8f45'),
    trunk: standard('#5c4634'), shrub: standard('#3f5f35'), steel: standard('#703b5d', { roughness: .5, metalness: .3 }), bed: standard('#3d5a52'), roof: standard('#6f7f63', { roughness: .7 }),
    water: options.water ?? standard('#4d8a96', { roughness: .12, metalness: .1, transparent: true, opacity: .82 }),
  };
  for (const key of keys) {
    if (!parts[key].length) continue;
    // Each part keeps its own bounds for flight (flight-obstacles): one box round a merged mesh would roof the gardens.
    const bounds = parts[key].map(part => { part.computeBoundingBox(); return part.boundingBox!.clone(); });
    const geometry = mergeGeometries(parts[key].map(plain))!; parts[key].forEach(p => p.dispose()); geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, materials[key]); mesh.userData.flightBounds = bounds; mesh.name = key === 'water' ? 'marina-garden-lake-water' : `Marina gardens ${key}`;
    mesh.castShadow = !['path', 'edge', 'water', 'bed'].includes(key); mesh.receiveShadow = key !== 'water';
    if (key === 'path' || key === 'edge') { const m = materials[key] as THREE.MeshStandardMaterial; m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = -1; }
    group.add(mesh);
  }
  return { group };
}
