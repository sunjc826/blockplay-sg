/**
 * Builds the roads that lead from one district into the next (passages.ts): the banks beside a district's own road out,
 * and, past the border, the first of the next district's road as it really is, with its banks. The two halves are made
 * by the same code from the same data on both sides, so the border cannot be seen when it is crossed.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { boundaryFrame, BOUNDARY_SIDES } from './district-boundaries';
import { streetGroundSteps } from './street-ground';
import { onLine, createKerbedStreets, type KerbedStreet } from './kerbed-streets';
import { createPlantKit, type PlantKit } from './plant-models';
import type { RegionBounds, Obstacle } from './region-collision';
import type { RegionId } from './region-ids';
import type { RegionWorld } from './regions';
import type { PlanPoint } from './level-plan';
import { takeAllSteps, type Steps } from './district-standby';
import { batchTrees } from './tree-wind';
import { getWorldZone } from './world-zones';
import { PASSAGE_VIEWS } from './passage-views';
import { PASSAGE, passageOf, passagesOf, passageStations, reverseGateway, type Passage, type PassageBridge } from './passages';

const hash = (x: number, z: number) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
/** A half of the ground: the points where `x * nx + z * nz >= at`. */
interface Half { nx: number; nz: number; at: number }

/** A mesh's triangles cut by a set of halves: with `keep`, what lies in all of them; without it, everything else. */
export const cutByHalves = (source: THREE.BufferGeometry, halves: readonly Half[], keep: boolean) => takeAllSteps(cutSteps(source, halves, keep));
/** `cutByHalves`, able to stop between its pieces. */
function* cutSteps(source: THREE.BufferGeometry, halves: readonly Half[], keep: boolean): Steps<THREE.BufferGeometry> {
  const g = source.index ? source.toNonIndexed() : source, names = Object.keys(g.attributes), stride = names.map(n => g.attributes[n].itemSize);
  const from = names.map((_, i) => stride.slice(0, i).reduce((a, b) => a + b, 0)), p = from[names.indexOf('position')];
  type Vertex = number[];
  /** A corner of the result: a source vertex by its number, or one made where an edge was cut. */
  const out: (number | Vertex)[] = [], xyz = g.attributes.position.array, side = (v: Vertex, h: Half) => v[p] * h.nx + v[p + 2] * h.nz - h.at;
  const clip = (polygon: Vertex[], h: Half, sign: 1 | -1) => {
    const kept: Vertex[] = [];
    polygon.forEach((a, i) => {
      const b = polygon[(i + 1) % polygon.length], da = side(a, h) * sign, db = side(b, h) * sign;
      if (da >= 0) kept.push(a);
      if (da > 0 && db < 0 || da < 0 && db > 0) { const t = da / (da - db); kept.push(a.map((v, k) => v + (b[k] - v) * t)); }
    });
    return kept;
  };
  const fan = (polygon: Vertex[]) => { for (let i = 1; i + 1 < polygon.length; i++) out.push(polygon[0], polygon[i], polygon[i + 1]); };
  const count = g.attributes.position.count;
  for (let i = 0; i < count; i += 3) {
    if (i % 6000 === 0) yield 'passage cut';
    // Most of a district's ground is nowhere near: all of it past one half, so taken or left as it is.
    if (halves.some(h => [i, i + 1, i + 2].every(v => xyz[v * 3] * h.nx + xyz[v * 3 + 2] * h.nz <= h.at))) { if (!keep) out.push(i, i + 1, i + 2); continue; }
    let polygon: Vertex[] = [0, 1, 2].map(k => names.flatMap(n => { const a = g.attributes[n]; return Array.from({ length: a.itemSize }, (_, c) => a.array[(i + k) * a.itemSize + c]); }));
    for (const h of halves) {
      if (!keep) { const outside = clip(polygon, h, -1); if (outside.length > 2) fan(outside); }
      polygon = clip(polygon, h, 1); if (polygon.length < 3) break;
    }
    if (keep && polygon.length > 2) fan(polygon);
  }
  const result = new THREE.BufferGeometry();
  names.forEach((n, i) => {
    const array = new Float32Array(out.length * stride[i]);
    const original = g.attributes[n].array;
    out.forEach((v, k) => { for (let c = 0; c < stride[i]; c++) array[k * stride[i] + c] = typeof v === 'number' ? original[v * stride[i] + c] : v[from[i] + c]; });
    result.setAttribute(n, new THREE.BufferAttribute(array, stride[i]));
  });
  result.userData = { ...source.userData }; if (g !== source) g.dispose();
  return result;
}

/** A bank in cross-section: how far back from the footway and how high. The first and last points are the grass at its
 * foot; those between are its shrubs, uneven along the road. */
const SECTION = [[0, -.05], [.55, .62], [1, .95], [.95, 1.7], [1.35, 2.5], [2.1, 2.85], [3.1, 2.8], [3.9, 2.35], [4.2, .95], [PASSAGE.bank, -.05]] as const;
const SHRUBS = ['#4c6f3c', '#567a41', '#426437', '#5f8246'].map(c => new THREE.Color(c)), TURF = new THREE.Color('#7f9a60');

/** How far in from the border a district's own ground still lies on the far side's side of it, at most. */
const OVERLAP = 4;

/** The banks of one end in its own district's metres: one piece of planting, the trees on it, and what stops a body. */
function buildBanks(passage: Passage, parent: THREE.Object3D, plants: PlantKit, material: THREE.Material, keep: (g: THREE.BufferGeometry) => void, obstacles?: Obstacle[], level = 0) {
  const positions: number[] = [], colors: number[] = [];
  const corner = (p: readonly number[], c: THREE.Color) => { positions.push(p[0], p[1], p[2]); colors.push(c.r, c.g, c.b); };
  for (const bank of passage.end.banks) {
    const list = passageStations(passage, bank.from, bank.to, 1.6, bank.side);
    const rings = list.map((s, i) => SECTION.map(([off, y], k) => {
      const shrub = k > 1 && k < SECTION.length - 1, end = i === 0 || i === list.length - 1;
      const base = s.edge + PASSAGE.gap, x = s.x + s.nx * (base + off), z = s.z + s.nz * (base + off), jitter = shrub ? hash(x + k * 3.7, z) - .5 : 0;
      return [x + s.nx * jitter * .5, end ? Math.min(y, .4) : y * (1 + jitter * .3), z + s.nz * jitter * .5] as const;
    }));
    for (let i = 1; i < rings.length; i++) for (let k = 1; k < SECTION.length; k++) {
      const a = rings[i - 1], b = rings[i], shrub = k > 2 && k < SECTION.length - 1;
      const tone = shrub ? SHRUBS[Math.floor(hash(a[k][0] * 1.3, a[k][2] + k) * SHRUBS.length)] : TURF;
      // Facing up and out, whichever way the road runs.
      const face = (p: readonly number[], q: readonly number[], r: readonly number[]) => { for (const v of [p, q, r]) corner(v, tone); };
      const flip = (b[k][0] - a[k][0]) * list[i].nz - (b[k][2] - a[k][2]) * list[i].nx > 0;
      if (flip) { face(a[k - 1], b[k], b[k - 1]); face(a[k - 1], a[k], b[k]); } else { face(a[k - 1], b[k - 1], b[k]); face(a[k - 1], b[k], a[k]); }
    }
    if (obstacles) for (let i = 0; i + 1 < list.length; i += 3) {
      const a = list[i], b = list[Math.min(list.length - 1, i + 3)], near = PASSAGE.gap + .5, far = PASSAGE.gap + PASSAGE.bank - .5;
      const footprint = [[a, near], [b, near], [b, far], [a, far]].map(([s, o]) => { const p = s as typeof a, off = p.edge + (o as number); return { x: p.x + p.nx * off, z: p.z + p.nz * off }; });
      obstacles.push({ minX: Math.min(...footprint.map(p => p.x)), maxX: Math.max(...footprint.map(p => p.x)), minZ: Math.min(...footprint.map(p => p.z)), maxZ: Math.max(...footprint.map(p => p.z)), footprint, minY: level, maxY: level + 3 });
    }
    // From past the few metres both districts have, so that neither draws a tree the other does not.
    for (const s of passageStations(passage, Math.max(bank.from, OVERLAP) + 1.5, bank.to - 2, 6.5, bank.side)) {
      const o = s.edge + PASSAGE.gap + 2.2 + hash(s.x, s.z) * .9, x = s.x + s.nx * o, z = s.z + s.nz * o, pick = hash(z, x);
      plants.place(pick < .5 ? 'rain-tree' : pick < .8 ? 'tembusu' : 'yellow-rain-tree', parent, x, .6, z, 9.5 + hash(x, z) * 3.5);
    }
  }
  const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); geometry.computeVertexNormals();
  keep(geometry); const mesh = new THREE.Mesh(geometry, material); mesh.name = 'Passage banks'; mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh;
}

/** The road sign for the district a road leads to, on its left as one drives out: white on green, as Singapore's are. */
function buildSign(passage: Passage, parent: THREE.Object3D, keep: (thing: { dispose(): void }) => void, obstacles?: Obstacle[], level = 0) {
  const { gateway } = passage, { axis, direction } = gateway.border!;
  // Driving out along +x the left is -z; along +z it is +x.
  const left = (axis === 'x' ? -direction : direction) as 1 | -1, [s] = passageStations(passage, 20, 24, 4, left), o = s.edge - .25, x = s.x + s.nx * o, z = s.z + s.nz * o;
  const group = new THREE.Group(); group.name = 'Passage sign'; group.position.set(x, 0, z);
  // Its face, which looks along +z, turned towards whoever is driving out.
  group.rotation.y = Math.atan2(axis === 'x' ? -direction : 0, axis === 'z' ? -direction : 0);
  const steel = new THREE.MeshStandardMaterial({ color: '#8d9599', roughness: .5, metalness: .4 }), face = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .6 }); keep(steel); keep(face);
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas'), ctx = canvas?.getContext('2d');
  if (canvas && ctx) {
    canvas.width = 512; canvas.height = 208; ctx.fillStyle = '#0f6b43'; ctx.fillRect(0, 0, 512, 208); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7; ctx.strokeRect(9, 9, 494, 190);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 62px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(getWorldZone(gateway.to).name, 256, 70, 460);
    ctx.lineWidth = 15; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(256, 180); ctx.lineTo(256, 122); ctx.moveTo(230, 146); ctx.lineTo(256, 120); ctx.lineTo(282, 146); ctx.stroke();
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; keep(texture); face.map = texture;
  } else face.color.set('#0f6b43');
  const unit = new THREE.BoxGeometry(1, 1, 1), plate = new THREE.PlaneGeometry(2.6, 1.06); keep(unit); keep(plate);
  const box = (px: number, y: number, pz: number, w: number, h: number, d: number) => { const m = new THREE.Mesh(unit, steel); m.position.set(px, y, pz); m.scale.set(w, h, d); m.castShadow = true; group.add(m); };
  box(0, 1.55, -.08, .1, 3.1, .1); box(0, 3.05, -.03, 2.7, 1.16, .05);
  const panel = new THREE.Mesh(plate, face); panel.position.set(0, 3.05, .002); group.add(panel);
  parent.add(group); if (obstacles) obstacles.push({ minX: x - .12, maxX: x + .12, minZ: z - .12, maxZ: z + .12, minY: level, maxY: level + 3.6 });
}

/** A river inside the next district's border and the bridge over it, as geylang-scene.ts draws them: the water, and
 * the parapets from the border to the bank. */
function buildBridge(bridge: PassageBridge, border: number, parent: THREE.Object3D, keep: (thing: { dispose(): void }) => void) {
  const finish = (color: string, roughness = .9) => { const m = new THREE.MeshStandardMaterial({ color, roughness }); keep(m); return m; };
  const water = finish('#4b7f86', .25), stone = finish('#b6b4ab'), concrete = finish('#a9a89e');
  for (const outline of bridge.waters) {
    const shape = new THREE.Shape(); outline.forEach(([x, z], i) => i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)); shape.closePath();
    const sheet = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, .13, 0), water); keep(sheet.geometry); sheet.receiveShadow = true; parent.add(sheet);
  }
  const box = (x0: number, x1: number, y: number, z: number, h: number, d: number, m: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, d).translate((x0 + x1) / 2, y, z), m); keep(mesh.geometry); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh);
  };
  for (const z of [bridge.minZ, bridge.maxZ]) {
    const end = bridge.bank(z) + 1; box(border, end, .45, z, 1.7, .8, stone); box(border, end, 1.4, z, .16, 1, concrete);
  }
}

/**
 * The part of a line inside a box grown by `margin`, begun a whole number of `STEP`s along it: what stands and is
 * painted along a street every so many metres then falls where it does in the street's own district.
 */
const STEP = 36;
function within(line: readonly PlanPoint[], box: { minX: number; maxX: number; minZ: number; maxZ: number }, margin: number): PlanPoint[] {
  const hit = line.map(([x, z]) => x > box.minX - margin && x < box.maxX + margin && z > box.minZ - margin && z < box.maxZ + margin);
  const first = hit.indexOf(true), last = hit.lastIndexOf(true);
  if (first < 0) return [];
  const walked = [0]; for (let i = 1; i < line.length; i++) walked.push(walked[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const at = Math.floor(walked[Math.max(0, first - 1)] / STEP) * STEP; let i = 1; while (i < line.length - 1 && walked[i] <= at) i++;
  const t = (at - walked[i - 1]) / (walked[i] - walked[i - 1]), [ax, az] = line[i - 1], [bx, bz] = line[i];
  return [[ax + (bx - ax) * t, az + (bz - az) * t], ...line.slice(i, last + 2)];
}

/** Adds a district's roads into its neighbours, in steps so the next district can be made ready during play. */
export function* passageSteps<T extends RegionWorld>(id: RegionId, world: T, bounds: RegionBounds): Steps<T> {
  const own = passagesOf(id);
  if (!own.length) return world;
  const root = new THREE.Group(); root.name = 'district-passages'; world.scene.add(root);
  const kept: { dispose(): void }[] = [], keep = (thing: { dispose(): void }) => { kept.push(thing); };
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }); material.userData.impactSurface = 'foliage'; keep(material);
  const plants = createPlantKit({ geometry: keep, material: keep });
  for (const passage of own) {
    const { gateway } = passage, { axis, direction } = gateway.border!, back = reverseGateway(gateway), far = passageOf(back);
    if (!far) throw new Error(`${gateway.id} has no road on the far side`);
    // On a hillside the banks, the sign and all that lies beyond stand as high as the road does at the border.
    const level = gateway.border!.level ?? 0, near = level ? new THREE.Group() : root; if (level) { near.position.y = level; root.add(near); }
    const banks = buildBanks(passage, near, plants, material, keep, world.obstacles, level);
    banks.userData.passageBank = true; buildSign(passage, near, keep, world.obstacles, level); yield 'passage banks';

    // The district's own ground stops at its edge across the passage's width: the next district's lies there.
    const side = BOUNDARY_SIDES.find(s => { const f = boundaryFrame(bounds, s); return f.axis === axis && f.direction === direction; })!, edge = boundaryFrame(bounds, side).fixed;
    const lateral = axis === 'x' ? gateway.position.z : gateway.position.x;
    const beyond: Half[] = [axis === 'x' ? { nx: direction, nz: 0, at: edge * direction } : { nx: 0, nz: direction, at: edge * direction },
      ...([1, -1] as const).map(s => axis === 'x' ? { nx: 0, nz: s, at: lateral * s - PASSAGE.half } : { nx: s, nz: 0, at: lateral * s - PASSAGE.half })];
    world.scene.updateMatrixWorld(true);
    const box = new THREE.Box3(), reaching: THREE.Mesh[] = [];
    world.scene.traverse(node => {
      if (!(node instanceof THREE.Mesh) || node instanceof THREE.InstancedMesh || Array.isArray(node.material) || !node.geometry.attributes.position) return;
      for (let up: THREE.Object3D | null = node; up; up = up.parent) if (up === root) return;
      if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
      box.copy(node.geometry.boundingBox!).applyMatrix4(node.matrixWorld);
      const reach = axis === 'x' ? direction > 0 ? box.max.x - edge : edge - box.min.x : direction > 0 ? box.max.z - edge : edge - box.min.z;
      if (reach < .02 || !node.userData.groundSurface && box.max.y > 1.2 && box.max.y - box.min.y > 6 || !LEVEL.every(i => Math.abs(node.matrixWorld.elements[i] - IDENTITY.elements[i]) < 1e-6)) return;
      const lo = axis === 'x' ? box.min.z : box.min.x, hi = axis === 'x' ? box.max.z : box.max.x;
      if (lo > lateral + PASSAGE.half || hi < lateral - PASSAGE.half) return;
      reaching.push(node);
    });
    for (const node of reaching) { node.geometry = yield* cutSteps(node.geometry, beyond, false); keep(node.geometry); }

    // The next district's half, built where it stands in that district and moved across.
    const group = new THREE.Group(); group.name = `beyond-${gateway.to}`; root.add(group);
    group.position.set(gateway.position.x - back.position.x, level, gateway.position.z - back.position.z);
    const start = edge - (axis === 'x' ? group.position.x : group.position.z), there = axis === 'x' ? back.position.z : back.position.x, end = start + direction * PASSAGE.reach;
    const strip = axis === 'x' ? { minX: Math.min(start, end), maxX: Math.max(start, end), minZ: there - PASSAGE.half, maxZ: there + PASSAGE.half }
      : { minX: there - PASSAGE.half, maxX: there + PASSAGE.half, minZ: Math.min(start, end), maxZ: Math.max(start, end) };
    const land: PlanPoint[] = [[strip.minX, strip.minZ], [strip.maxX, strip.minZ], [strip.maxX, strip.maxZ], [strip.minX, strip.maxZ]];
    const streets = far.streets.streets.map((s): KerbedStreet => ({ ...s, line: within(s.line, strip, s.width), outs: s.outs?.filter(o => o.x > strip.minX - 8 && o.x < strip.maxX + 8 && o.z > strip.minZ - 8 && o.z < strip.maxZ + 8) })).filter(s => s.line.length > 1);
    const crossings = far.streets.crossings.filter(c => streets.some(s => s.id === c.road) && c.x > strip.minX - 4 && c.x < strip.maxX + 4 && c.z > strip.minZ - 4 && c.z < strip.maxZ + 4);
    const tarmac = new THREE.MeshStandardMaterial({ color: far.tarmac, roughness: .9 }), grass = new THREE.MeshStandardMaterial({ color: far.grass, roughness: .9 }); keep(tarmac); keep(grass);
    const ground = yield* streetGroundSteps({ scene: group as unknown as THREE.Scene, geo: g => { keep(g); return g; }, material: keep, texture: keep },
      createKerbedStreets(streets, crossings.map(c => [c.road, c.x, c.z] as const)), { key: `passage:${back.id}`, land, tarmac });
    const shape = new THREE.Shape(); land.forEach(([x, z], i) => i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)); shape.closePath();
    const lawn = new THREE.Mesh(yield* ground.offRoadSteps('land', new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, -.02, 0)), grass); keep(lawn.geometry); lawn.receiveShadow = true; group.add(lawn);
    keep(yield* ground.finishSteps());
    if (far.end.bridge) buildBridge(far.end.bridge, start, group, keep);
    const inside: Half[] = [{ nx: 1, nz: 0, at: strip.minX }, { nx: -1, nz: 0, at: -strip.maxX }, { nx: 0, nz: 1, at: strip.minZ }, { nx: 0, nz: -1, at: -strip.maxZ }];
    const laid: THREE.Mesh[] = []; group.traverse(node => { if (node instanceof THREE.Mesh) laid.push(node); });
    for (const node of laid) { node.geometry = yield* cutSteps(node.geometry, inside, true); keep(node.geometry); }
    yield 'passage road';
    const planting = buildBanks({ ...far, end: { ...far.end, banks: far.end.banks.map(b => ({ ...b, from: b.from < 0 ? Math.abs(start - (axis === 'x' ? back.position.x : back.position.z)) : b.from })) } }, group, plants, material, keep);
    planting.name = 'Passage banks beyond';
    const view = PASSAGE_VIEWS[back.id];
    for (const [x, z, height, species, y] of view?.trees ?? []) plants.place(species, group, x, y, z, height);
    buildSign(far, group, keep); yield 'passage planting';
    if (view?.blocks.length || far.end.masses?.length) {
      const part = (g: THREE.BufferGeometry, x: number, y: number, z: number, turn: number, color: string) => {
        const flat = g.index ? g.toNonIndexed() : g, c = new THREE.Color(color); flat.deleteAttribute('uv');
        flat.rotateY(-turn * Math.PI / 180).translate(x, y, z);
        flat.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: flat.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3)); return flat;
      };
      const parts = [
        ...(far.end.masses ?? []).map(m => part(new THREE.IcosahedronGeometry(1, 2).scale(m.w / 2, m.h * .62, m.d / 2), m.x, m.h * .42, m.z, 0, m.color)),
        // A floor of windows every three metres, a little proud of the wall.
        // A deck or a wide roof stands on columns, or it would hang there; none of them in a road.
        ...(view?.blocks ?? []).filter(([, , , , h, , , low]) => low > 4 && h - low < 7).flatMap(([x, z, w, d, , turn, color, low]) => {
          const long = Math.max(w, d), n = Math.max(2, Math.round(long / 22)), c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180);
          return Array.from({ length: n }, (_, i) => ((i + .5) / n - .5) * long).map(at => [x + (w >= d ? at * c : -at * s), z + (w >= d ? at * s : at * c)])
            .filter(([px, pz]) => far.streets.streets.every(street => onLine(street.line, px, pz).d > street.width / 2 + 1.5)).map(([px, pz]) => part(new THREE.BoxGeometry(1.8, low, 1.8), px, low / 2, pz, turn, color));
        }),
        ...(view?.blocks ?? []).flatMap(([x, z, w, d, h, turn, color, low]) => [part(new THREE.BoxGeometry(w, h - low, d), x, (h + low) / 2, z, turn, color), ...Array.from({ length: Math.max(0, Math.floor((h - Math.max(low, 1) - 3) / 3)) }, (_, i) => {
          const y = Math.max(low, 1) + 3.2 + i * 3; return [part(new THREE.BoxGeometry(w * .86, 1.2, d + .2), x, y, z, turn, '#6f95a6'), part(new THREE.BoxGeometry(w + .2, 1.2, d * .7), x, y, z, turn, '#6f95a6')];
        }).flat()]),
      ];
      const merged = mergeGeometries(parts, false)!; parts.forEach(p => p.dispose()); keep(merged); const mesh = new THREE.Mesh(merged, material); mesh.name = 'Passage far blocks'; group.add(mesh);
    }
    // Nobody can go there: it takes no part in rays, cover or flight.
    group.traverse(node => { Object.assign(node.userData, BEYOND); if (node instanceof THREE.Mesh) node.raycast = () => {}; });
  }
  yield 'passages';
  for (const batch of batchTrees(world.scene, keep, keep)) { keep(batch); for (let up = batch.parent; up; up = up.parent) if (up.name.startsWith('beyond-')) { batch.raycast = () => {}; Object.assign(batch.userData, BEYOND); } }
  // The near leaves of those trees are not among the batches.
  root.traverse(node => { if (node.name.startsWith('beyond-')) node.traverse(part => { if (part.name.startsWith('Near leaves')) Object.assign(part.userData, BEYOND); }); });
  const { dispose } = world;
  world.dispose = () => { root.removeFromParent(); kept.forEach(thing => thing.dispose()); dispose.call(world); };
  return world;
}
/** Scenery past the border: nothing strikes it, hides behind it or flies into it. */
const BEYOND = { fpsEffect: true, coverMetricIgnore: true, boundaryScenery: true, coverApart: true };
const IDENTITY = new THREE.Matrix4();
/** The places in a matrix that move a mesh other than up and down: the ground may have been sunk a little, no more. */
const LEVEL = [0, 1, 2, 4, 6, 8, 9, 10, 12, 14];
