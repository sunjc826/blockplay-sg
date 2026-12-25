/** Builds the west bank of Marina Bay from marina-river.ts: paved ground with the river cut through it, the two
 * curved streets, the lanes, the quay blocks and towers, Boat Quay's shophouses, the Padang and City Hall.
 * Everything is in game metres and is added after the authored scene has been compacted. Boxes share the
 * scene's box geometry and materials, so the scene's own batching pass turns them into a few draws. */
import * as THREE from 'three';
import { BAND, BAY, STOREY } from './block-module';
import type { PlanPoint } from './level-plan';
import type { Obstacle } from './region-collision';
import { MARINA_BASIN } from './marina-basin';
import { buildMarinaBayEdge } from './marina-bay-edge';
import { MARINA_KERBED } from './marina-streets';
import { MARINA_CIVIC_LAWN, MARINA_VERGE_WIDTH, MARINA_WEST_LAWNS, marinaWestVerges, MARINA_CIVIC_SQUARE, MARINA_PADANG, MARINA_RIVER, MARINA_WEST_BLOCKS, MARINA_WEST_LANES, MARINA_WEST_STREETS, blockCorners, marinaRiverObstacles, type MarinaBlock } from './marina-river';

type Mat = THREE.Material;
/** The street trees the west bank is planted with. */
export type TreeKind = 'rain-tree' | 'yellow-rain-tree' | 'tembusu';
export interface WestBankKit {
  scene: THREE.Scene; obstacles: Obstacle[];
  box(x: number, y: number, z: number, w: number, h: number, d: number, material: Mat, parent?: THREE.Object3D, shadow?: boolean): THREE.Mesh;
  geo<T extends THREE.BufferGeometry>(g: T): T;
  mat(color: string, extra?: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial;
  /** Hands a material to the scene to dispose of. */
  own(material: Mat): void;
  water: Mat;
  /** Plants a broadleaf tree of the scene's plant kit, `height` metres tall. It adds no collider. */
  plant(species: TreeKind, x: number, z: number, height: number): void;
  /** Cuts a flat piece of ground back to the streets' kerbs and lowers it with their dropped kerbs (street-ground): for the verges, which lie on the footways. */
  offRoad(name: string, geometry: THREE.BufferGeometry): THREE.BufferGeometry;
  /** Cuts a flat piece of ground back to the back of the streets' footways (marina-street-ground). */
  underFootways(name: string, geometry: THREE.BufferGeometry): THREE.BufferGeometry;
  /** Plants a royal palm of the scene's own kit. */
  palm(x: number, z: number, height: number): void;
  m: Record<'cream' | 'pale' | 'glass' | 'dark' | 'steel' | 'stone' | 'wood' | 'hedge' | 'leaf' | 'trunk' | 'quay' | 'paving' | 'slab' | 'sett' | 'grass', Mat>;
}

/** Ground west of the bay, with the channel left out: the land north of the river and the land south of it.
 * The south piece also wraps the bay's bowl: its apron runs round the rim to a strip along the east quay. */
function land(): { north: PlanPoint[]; south: PlanPoint[] } {
  const r = MARINA_RIVER;
  return {
    north: [[r.westX, -210], [-44, -210], [-44, -54.3], [r.mouthX, -54.3], ...[...r.north].reverse()],
    south: [...r.south, [r.mouthX, MARINA_BASIN.chord], ...MARINA_BASIN.rim, [48.3, MARINA_BASIN.chord], ...offset([...MARINA_BASIN.corner].reverse(), .3).map((p, i, all): PlanPoint => i === 0 ? [48.3, MARINA_BASIN.corner[8][1]] : i === all.length - 1 ? [MARINA_BASIN.corner[0][0], -54.3] : p), [53, -54.3], [53, 39.5], [-56.4, 39.5], [-56.4, 106], [r.westX, 106]],
  };
}
const offset = (path: readonly PlanPoint[], by: number): PlanPoint[] => path.map((p, i) => {
  const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [p[0] - (b[1] - a[1]) / length * by, p[1] + (b[0] - a[0]) / length * by];
});
const riverGap = (x: number, z: number) => MARINA_RIVER.centre.reduce((least, p) => Math.min(least, Math.hypot(p[0] - x, p[1] - z)), Infinity);

/** Where the river's water stands, level with the bay it runs into. */
const RIVER_SURFACE = -.24;

export function buildMarinaWestBank(k: WestBankKit) {
  const { m } = k, river = MARINA_RIVER;
  const streetField = MARINA_KERBED.field();
  const terracotta = k.mat('#a5604a'), ochre = k.mat('#d9b98f'), duckEgg = k.mat('#b9c7cf');
  // Two curtain-wall tones: the scene's own blue glass and one grey, so the towers add a single batch.
  const faces = [m.glass, k.mat('#81969f', { roughness: .35, metalness: .1 })];
  const flat = (outline: readonly PlanPoint[], y: number, material: Mat, name: string) => {
    const mesh = new THREE.Mesh(k.geo(new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z))))), material);
    mesh.rotation.x = -Math.PI / 2; mesh.position.y = y; mesh.name = name; mesh.receiveShadow = true; k.scene.add(mesh); return mesh;
  };
  // Streets, lanes and quay edges are continuous surfaces, one mesh a material, not rows of boxes: the ground
  // system would flatten low boxes into one plane and then cut each where it met the next.
  const sheets = new Map<Mat, number[]>(), va = new THREE.Vector3(), vb = new THREE.Vector3();
  type P3 = readonly [number, number, number];
  /** A four-cornered face, wound so that it faces `toward`. */
  const face = (material: Mat, a: P3, b: P3, c: P3, d: P3, toward: P3) => {
    const list = sheets.get(material) ?? []; sheets.set(material, list);
    va.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(vb.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]));
    if (va.x * toward[0] + va.y * toward[1] + va.z * toward[2] >= 0) list.push(...a, ...b, ...c, ...a, ...c, ...d); else list.push(...a, ...c, ...b, ...a, ...d, ...c);
  };
  /** A flat area of any outline, as part of its material's one surface. */
  const area = (material: Mat, outline: readonly PlanPoint[], y: number) => {
    const contour = outline.map(([x, z]) => new THREE.Vector2(x, z));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(contour, [])) face(material, [contour[a].x, y, contour[a].y], [contour[b].x, y, contour[b].y], [contour[c].x, y, contour[c].y], [contour[c].x, y, contour[c].y], [0, 1, 0]);
  };
  /** A flat band along a line. With `skirt` it is a raised kerb: the band and a face down each side. */
  const band = (material: Mat, path: readonly PlanPoint[], width: number, y: number, skirt = 0) => {
    const left = offset(path, width / 2), right = offset(path, -width / 2);
    for (let i = 1; i < path.length; i++) {
      if (Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]) < .05) continue;
      const [a, b, c, d] = [left[i - 1], left[i], right[i], right[i - 1]];
      face(material, [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]], [0, 1, 0]);
      if (skirt) for (const [p, q, other] of [[a, b, d], [d, c, a]] as const)
        face(material, [p[0], y, p[1]], [q[0], y, q[1]], [q[0], y - skirt, q[1]], [p[0], y - skirt, p[1]], [p[0] - other[0], 0, p[1] - other[1]]);
    }
  };
  /** A box turned about the vertical, and optionally pitched about its own long axis. */
  const turned = (x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, material: Mat, shadow = false, pitch = 0) => {
    const mesh = k.box(x, y, z, w, h, d, material, k.scene, shadow); mesh.rotation.order = 'YXZ'; mesh.rotation.set(pitch, yaw, 0); return mesh;
  };
  const solid = (corners: { x: number; z: number }[], maxY: number, minY?: number) => k.obstacles.push({
    minX: Math.min(...corners.map(p => p.x)), maxX: Math.max(...corners.map(p => p.x)), minZ: Math.min(...corners.map(p => p.z)), maxZ: Math.max(...corners.map(p => p.z)),
    maxY, ...(minY === undefined ? {} : { minY }), footprint: corners,
  });
  const post = (x: number, z: number, size: number, maxY: number) => k.obstacles.push({ minX: x - size / 2, maxX: x + size / 2, minZ: z - size / 2, maxZ: z + size / 2, maxY });
  /** Points every `step` metres along a line, with the direction of travel. */
  const along = (path: readonly PlanPoint[], step: number, start = step / 2) => {
    const out: { x: number; z: number; dx: number; dz: number }[] = []; let next = start, walked = 0;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], length = Math.hypot(b[0] - a[0], b[1] - a[1]); if (length < .05) continue;
      for (; next <= walked + length; next += step) { const t = (next - walked) / length; out.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx: (b[0] - a[0]) / length, dz: (b[1] - a[1]) / length }); }
      walked += length;
    }
    return out;
  };
  /** A street or square tree of a named species (plant-models), about twice as tall as the clear trunk asked for. */
  const tree = (x: number, z: number, height = 5.2, species: TreeKind = 'rain-tree') => { k.plant(species, x, z, height * 2); post(x, z, .8, height + 2); };
  const lamp = (x: number, z: number, yaw = 0) => {
    k.box(x, 3, z, .14, 6, .14, m.steel, k.scene, true); turned(x + Math.sin(yaw) * .5, 6, z + Math.cos(yaw) * .5, .4, .14, 1.3, yaw, m.dark); post(x, z, .35, 6.2);
  };
  const bench = (x: number, z: number, yaw: number) => {
    turned(x, .42, z, 2.2, .1, .55, yaw, m.wood); for (const end of [-.9, .9]) turned(x + Math.cos(yaw) * end, .2, z - Math.sin(yaw) * end, .12, .4, .5, yaw, m.dark);
    const c = Math.cos(yaw), s = Math.sin(yaw); solid([[-1.1, -.28], [1.1, -.28], [1.1, .28], [-1.1, .28]].map(([lx, lz]) => ({ x: x + lx * c + lz * s, z: z - lx * s + lz * c })), .5);
  };

  // Ground: paving with the channel left out, the water in it, its bed and its walls.
  const ground = land();
  area(m.paving, ground.north, -.03); area(m.paving, ground.south, -.03);
  // The water is laid in the three reaches the bridges leave open: under a deck the carriageway lies a hand above
  // it, and at a low angle the water's sheet showed through the tarmac.
  const reaches = [[0, river.bridges[0].from], [river.bridges[0].to, river.bridges[1].from], [river.bridges[1].to, river.centre.length - 1]].map(([from, to]) => {
    const within = (bank: readonly PlanPoint[]) => bank.slice(from, to + 1).filter(p => p[0] >= river.westX && p[0] <= river.mouthX);
    const cut = (bank: readonly PlanPoint[], line: readonly PlanPoint[]) => [...(from === 0 ? [line[0]] : []), ...within(bank), ...(to === river.centre.length - 1 ? [line[line.length - 1]] : [])];
    return new THREE.Shape([...cut(river.banks.north, river.north), ...cut(river.banks.south, river.south).reverse()].map(([x, z]) => new THREE.Vector2(x, -z)));
  });
  const water = new THREE.Mesh(k.geo(new THREE.ShapeGeometry(reaches)), k.water);
  water.rotation.x = -Math.PI / 2; water.position.y = RIVER_SURFACE; water.name = 'marina-river-water'; water.receiveShadow = true; k.scene.add(water);
  water.userData.fpsWater = true; water.userData.rainContact = 'water'; water.renderOrder = 1;
  // The bed is the quay walls' stone: it is seen only through the water, and so shares their surface.
  area(m.quay, river.outline, -1.8);
  // Quay walls and their coping stop at each bridge, where the deck takes over.
  const station = (p: PlanPoint) => river.centre.reduce((best, q, i) => Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(river.centre[best][0] - p[0], river.centre[best][1] - p[1]) ? i : best, 0);
  for (const line of [river.north, river.south]) {
    const runs: PlanPoint[][] = [[]];
    for (const p of line) { const at = station(p); if (river.bridges.some(bridge => at > bridge.from && at < bridge.to)) { if (runs[runs.length - 1].length) runs.push([]); } else runs[runs.length - 1].push(p); }
    for (const run of runs.filter(r => r.length > 1)) {
      const stations = run.filter((_, i) => i % 3 === 0 || i === run.length - 1);
      for (let i = 1; i < stations.length; i++) {
        const a = stations[i - 1], b = stations[i], mid = river.centre[station(a)];
        face(m.quay, [a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], -1.8, b[1]], [a[0], -1.8, a[1]], [mid[0] - a[0], 0, mid[1] - a[1]]);
      }
      band(m.cream, stations, .7, .14, .15);
    }
  }
  k.obstacles.push(...marinaRiverObstacles());
  for (const bridge of river.bridges) {
    area(m.paving, river.deck(bridge), -.03);
    const n = river.banks.north, s = river.banks.south;
    for (const at of [bridge.from, bridge.to]) {
      const a = n[at], b = s[at], dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
      turned(x, .5, z, .5, 1, length + 3, yaw, m.stone); turned(x, 1.06, z, .7, .12, length + 3.2, yaw, m.cream); turned(x, -.75, z, .7, 1.4, length, yaw, m.quay);
      for (const t of [.33, .67]) turned(a[0] + dx * t, -.9, a[1] + dz * t, 1.4, 1.8, 1, yaw, m.quay);
      const ux = dx / length, uz = dz / length, half = length / 2 + 1.5;
      solid([[-.25, -half], [.25, -half], [.25, half], [-.25, half]].map(([lx, lz]) => ({ x: x + lx * uz + lz * ux, z: z - lx * ux + lz * uz })), 1.1);
      for (const end of [-1, 1]) lamp(x + ux * end * (half - .6), z + uz * end * (half - .6), yaw);
    }
  }

  // Streets: the carriageway, its kerbs, its granite footways and its paint are the street ground's (marina-streets),
  // a kerb below the paving. What stands here is what grows and lights them.
  for (const street of MARINA_WEST_STREETS) {
    const edge = street.width / 2;
    // Trees and lamps on the outer strip of each pavement, clear of the bridges and of the street's two junctions.
    const ends = [street.path[0], street.path[street.path.length - 1]], lanes = MARINA_WEST_LANES.flatMap(l => [l.path[0], l.path[l.path.length - 1]]);
    along(street.path, 15).forEach((p, i) => {
      const side = i % 2 ? 1 : -1, by = side * (edge + street.pavement - .9), x = p.x - p.dz * by, z = p.z + p.dx * by;
      if (riverGap(x, z) < river.half + 6 || ends.some(e => Math.hypot(e[0] - x, e[1] - z) < 16) || lanes.some(e => Math.hypot(e[0] - x, e[1] - z) < 6)) return;
      if (i % 4 === 3) lamp(x, z, Math.atan2(-p.dz * side, p.dx * side) + Math.PI); else tree(x, z, 4.8 + (i % 3) * .5, street.id === 'boulevard' ? 'rain-tree' : 'yellow-rain-tree');
    });
  }
  for (const lane of MARINA_WEST_LANES) { band(m.sett, lane.path, lane.width, .017); for (const side of [-1, 1]) band(m.dark, offset(lane.path, side * (lane.width / 2 + .1)), .2, .017); }
  // Boat Quay: trees on the bank side of the walk and lamps on the shop side.
  const quayWalk = MARINA_WEST_LANES.find(l => l.id === 'boat-quay')!;
  along(quayWalk.path, 11).forEach((p, i) => {
    const boulevard = MARINA_WEST_STREETS[0].path.reduce((least, q) => Math.min(least, Math.hypot(q[0] - p.x, q[1] - p.z)), Infinity); if (boulevard < 13) return;
    if (i % 3 === 1) lamp(p.x + p.dz * 3.1, p.z - p.dx * 3.1, Math.atan2(p.dx, p.dz) + Math.PI / 2); else tree(p.x - p.dz * 3, p.z + p.dx * 3, 4.4, 'tembusu');
  });

  // Buildings.
  const frame = (b: Pick<MarinaBlock, 'x' | 'z' | 'yaw'>) => {
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    return (lx: number, y: number, lz: number, w: number, h: number, d: number, material: Mat, shadow = false, pitch = 0) => turned(b.x + lx * c + lz * s, y, b.z - lx * s + lz * c, w, h, d, b.yaw, material, shadow, pitch);
  };
  /** Storey bands and a window in every bay, on all four faces, between two heights. */
  const facade = (put: ReturnType<typeof frame>, w: number, d: number, from: number, to: number, trim: Mat, pane: Mat | null) => {
    for (let y = from + STOREY; y < to - STOREY / 3; y += STOREY) for (const side of [-1, 1]) {
      put(0, y, side * (d / 2 + .05), w + .2, BAND, .1, trim); put(side * (w / 2 + .05), y, 0, .1, BAND, d + .2, trim);
    }
    for (const side of [-1, 1]) {
      for (let lx = -w / 2 + BAY / 2; lx < w / 2; lx += BAY) for (let y = from + STOREY / 2; pane && y < to - 1; y += STOREY) put(lx, y + .1, side * (d / 2 + .03), 1.7, 1.7, .06, pane);
      for (let lz = -d / 2 + BAY / 2; lz < d / 2; lz += BAY) for (let y = from + STOREY / 2; pane && y < to - 1; y += STOREY) put(side * (w / 2 + .03), y + .1, lz, .06, 1.7, 1.7, pane);
      if (!pane) {
        for (let lx = -w / 2 + BAY; lx < w / 2 - BAY / 3; lx += BAY) put(lx, (from + to) / 2, side * (d / 2 + .05), .2, to - from, .1, trim);
        for (let lz = -d / 2 + BAY; lz < d / 2 - BAY / 3; lz += BAY) put(side * (w / 2 + .05), (from + to) / 2, lz, .1, to - from, .2, trim);
      }
    }
  };
  function podium(b: MarinaBlock, carriesTower: boolean) {
    const put = frame(b), w = b.width, d = b.depth, h = b.height, floor = 3.6, office = b.tone !== undefined;
    // Ground floor: shopfronts set back behind a colonnade, under a canopy.
    put(0, floor / 2, 0, w - 2.6, floor, d - 2.6, m.dark);
    for (const side of [-1, 1]) {
      for (let lx = -w / 2 + .45; lx <= w / 2 - .4; lx += (w - .9) / Math.max(1, Math.round(w / 6))) put(lx, floor / 2, side * (d / 2 - .45), .7, floor, .7, m.pale);
      for (let lz = -d / 2 + .45; lz <= d / 2 - .4; lz += (d - .9) / Math.max(1, Math.round(d / 6))) put(side * (w / 2 - .45), floor / 2, lz, .7, floor, .7, m.pale);
    }
    put(0, floor + .15, 0, w + 1.4, .3, d + 1.4, m.steel, true);
    put(0, (floor + .3 + h) / 2, 0, w, h - floor - .3, d, office ? faces[b.tone! % 2] : m.cream, true);
    facade(put, w, d, floor + .3, h, office ? m.steel : m.pale, office ? null : m.glass);
    put(0, h + .25, 0, w + .3, .5, d + .3, m.pale);
    if (!carriesTower) {
      // A roof garden and plant room, so the block does not end in a bare lid.
      put(-w / 4, h + .75, 0, w / 3, .5, d * .6, m.hedge); put(w / 5, h + 1.5, 0, w / 4, 2, d / 3, m.dark);
    }
    solid(blockCorners(b), h + .6);
  }
  function tower(b: MarinaBlock) {
    const put = frame(b), w = b.width, d = b.depth, base = b.base ?? 0, h = b.height;
    // The shaft starts above the podium's parapet, not level with its underside.
    put(0, (base + .5 + h) / 2, 0, w, h - base - .5, d, faces[(b.tone ?? 0) % 2], true);
    facade(put, w, d, base, h, m.steel, null);
    put(0, h + .6, 0, w - 1.8, 1.2, d - 1.8, m.cream); put(0, h + 2.4, 0, w * .55, 2.4, d * .65, m.dark);
    if ((b.tone ?? 0) % 2) put(0, h + 6.6, 0, .3, 6, .3, m.steel);
    solid(blockCorners(b), h + 3.6, base);
  }
  function shophouses(b: MarinaBlock) {
    const put = frame(b), w = b.width, d = b.depth, h = b.height, floor = 3.3, units = Math.round(w / 5), unit = w / units, tones = [m.cream, ochre, m.pale, duckEgg, m.stone];
    // One body for the row and one recess under it, so the row is two buildings' worth of draws, not two a house.
    // Each house is a painted front on that body. The recess is the five-foot way: shopfronts set back under the upper floors.
    put(0, floor + (h - floor) / 2, 0, w, h - floor, d, m.cream, true); put(0, floor / 2, -1.1, w - .3, floor, d - 2.2, m.dark);
    for (let i = 0; i < units; i++) {
      const lx = -w / 2 + unit * (i + .5);
      put(lx, floor + (h - floor) / 2, d / 2 + .02, unit - .34, h - floor - .5, .06, tones[(i * 2 + units) % tones.length]);
      put(lx, floor - .45, d / 2 - 2.12, unit - 1.2, .5, .08, i % 2 ? m.cream : m.pale);
      put(lx, floor + .1, d / 2 + .11, unit, .2, .12, m.pale); put(lx, h - .15, d / 2 + .13, unit, .3, .16, m.pale);
      for (const y of [floor + (h - floor) * .3, floor + (h - floor) * .74]) for (const dx of [-unit / 4, unit / 4]) {
        put(lx + dx, y, d / 2 + .08, .8, 1.5, .06, m.dark);
        for (const leaf of [-.58, .58]) put(lx + dx + leaf, y, d / 2 + .1, .32, 1.5, .05, i % 2 ? m.hedge : m.wood);
      }
    }
    for (let i = 0; i <= units; i++) {
      const lx = -w / 2 + unit * i, end = i === 0 || i === units;
      put(lx, floor / 2, d / 2 - .3, .5, floor, .5, m.pale);
      // Party walls start above the five-foot way, which runs the length of the row, and stand proud of
      // the roof; the two end walls rise to the ridge.
      const top = h + (end ? 3.4 : 1.1);
      put(lx, (floor + top) / 2, 0, .3, top - floor, d + .3, m.pale); put(lx, (floor - .05) / 2, -1, .3, floor - .05, d - 2, m.pale);
    }
    const pitch = .5, slope = d / 2 / Math.cos(pitch) + .35;
    for (const side of [-1, 1]) put(0, h + d / 4 * Math.tan(pitch) + .05, side * d / 4, w, .18, slope, terracotta, true, side * pitch);
    solid(blockCorners(b), h + 3.2);
  }
  function hall(b: MarinaBlock) {
    const put = frame(b), w = b.width, d = b.depth, h = b.height, front = d / 2;
    put(0, h / 2, -1.6, w, h, d - 3.2, m.cream, true);
    // A colonnade along the whole front, closed by a solid pavilion at each end.
    for (let lx = -w / 2 + 14.25; lx <= w / 2 - 14; lx += 4.5) {
      put(lx, (h - 3) / 2, front - .7, .9, h - 3, .9, m.pale, true);
      for (const y of [4.2, 9.4]) put(lx + 2.25, y, front - 3.16, 1.6, 2.8, .08, m.dark);
    }
    for (const side of [-1, 1]) { put(side * (w / 2 - 6), (h + 1.5) / 2, front - 1.5, 12, h + 1.5, 3, m.cream, true); for (const y of [4.2, 9.4]) put(side * (w / 2 - 6), y, front + .03, 2, 2.8, .08, m.dark); }
    put(0, h - 1.5, front - 1.3, w - 24, 3, 2.7, m.stone); put(0, h + .15, -.2, w + .8, .3, d + .4, m.pale);
    put(0, h + 1.4, -1.6, w - 12, 2.2, d - 5, m.cream); put(0, h + 1.9, front - 1.3, 30, 3.5, 2.9, m.stone);
    for (const [step, y] of [[2.6, .1], [1.5, .3]] as const) put(0, y, front + step / 2 + .5, 34, .2, step, m.pale);
    solid(blockCorners(b), h + 3.6);
  }
  const carrying = new Set(MARINA_WEST_BLOCKS.filter(b => b.kind === 'tower').map(t => MARINA_WEST_BLOCKS.find(p => p.kind === 'podium' && Math.hypot(p.x - t.x, p.z - t.z) < 6)?.id));
  for (const b of MARINA_WEST_BLOCKS) {
    if (b.kind === 'podium') podium(b, carrying.has(b.id)); else if (b.kind === 'tower') tower(b); else if (b.kind === 'shophouses') shophouses(b); else hall(b);
  }

  // The Padang: a lawn inside a stone kerb, with a line of trees on the boulevard side.
  flat(MARINA_PADANG, 0, m.grass, 'marina-padang');
  band(m.cream, [...MARINA_PADANG, MARINA_PADANG[0]], .4, .14, .15);
  along(MARINA_PADANG.slice(0, 3), 17, 6).forEach(p => tree(p.x - p.dz * 2.4, p.z + p.dx * 2.4, 6));
  for (const x of [-150, -104]) { k.box(x, 5, -176, .16, 10, .16, m.steel, k.scene, true); post(x, -176, .4, 10); }

  // Civic square: a paved oval ringed by trees, the middle left clear.
  const sq = MARINA_CIVIC_SQUARE, ring = (radius: number, count: number, turn = 0) => Array.from({ length: count }, (_, i) => { const a = i / count * Math.PI * 2 + turn; return { x: sq.x + Math.cos(a) * sq.radiusX * radius, z: sq.z + Math.sin(a) * sq.radiusZ * radius, a }; });
  area(m.slab, ring(1, 40).map(p => [p.x, p.z] as const), .016); area(m.sett, ring(.42, 28).map(p => [p.x, p.z] as const), .022);
  // A ring of lawn between the setts and the benches.
  area(m.grass, [...ring(MARINA_CIVIC_LAWN.outer, 36), ...ring(MARINA_CIVIC_LAWN.outer, 1), ...ring(MARINA_CIVIC_LAWN.inner + .02, 1), ...ring(MARINA_CIVIC_LAWN.inner + .02, 36).reverse()].map(p => [p.x, p.z] as const), .019);
  // Grass put back where the rebuild left paving: lawns, and a verge under the street trees.
  for (const lawn of MARINA_WEST_LAWNS) area(m.grass, lawn.outline, .019);
  // A verge stops for a zebra crossing, where the street's own granite comes down to the road.
  for (const verge of marinaWestVerges()) {
    let run: PlanPoint[] = [];
    for (const p of [...verge.line, null]) {
      if (p && !MARINA_KERBED.crossingAt(p[0], p[1], 1.5)) { run.push(p); continue; }
      if (run.length > 1) band(m.grass, run, MARINA_VERGE_WIDTH, .024);
      run = [];
    }
  }
  // Trees and benches keep to the rim: the command post camps in the middle. The boulevard's bend cuts across the
  // square's west rim, and what would stand on its carriageway or its footway there is left out.
  const offStreet = (p: { x: number; z: number }) => streetField.signed(p.x, p.z) > 1.5;
  ring(1.04, 9, .2).filter(offStreet).forEach(p => tree(p.x, p.z, 5.2, 'yellow-rain-tree')); ring(.9, 5, .55).filter(offStreet).forEach(p => bench(p.x, p.z, -p.a + Math.PI / 2)); ring(1.12, 4, .6).filter(offStreet).forEach(p => lamp(p.x, p.z, -p.a - Math.PI / 2));

  // The bay promenade between Raffles Quay and the water faces the whole bay, so it carries staggered cover:
  // planted beds on the street side here, and planter seats nearer the water (marina-bay-edge).
  // Each is one mass 1.2 m high and at least 2 m across, which is what the cover measure counts as something to crouch behind.
  for (const z of [-30, -13, 4, 23]) { k.box(-66.5, .6, z, 3.4, 1.2, 7, m.cream, k.scene, true); k.box(-66.5, 1.35, z, 3, .3, 6.6, m.hedge); k.obstacles.push({ minX: -68.2, maxX: -64.8, minZ: z - 3.5, maxZ: z + 3.5, maxY: 1.5 }); }
  // One more by the foot of the Helix Bridge stair, where the quay is still straight.
  k.box(-58, .6, -21.5, 5, 1.2, 2.2, m.cream, k.scene, true); k.box(-58, 1.35, -21.5, 4.6, .3, 1.8, m.hedge); k.box(-58, .45, -20.15, 5, .1, .5, m.wood);
  k.obstacles.push({ minX: -60.5, maxX: -55.5, minZ: -22.6, maxZ: -20.4, maxY: 1.5 });
  buildMarinaBayEdge(k, { face, band, offset, along, turned, lamp, bench });

  let sheet = 0;
  for (const [material, list] of sheets) {
    // The base paving runs on under the streets' footways to the kerbs, as the grass does, whose verges lie on
    // them, and both come down with the dropped kerbs; what is laid on the paving (squares, lanes, kerb tops) stops
    // at the back of the footways; walls, kerb faces and the river's bed are left as they are.
    const level: number[] = [], rest: number[] = [];
    for (let i = 0; i < list.length; i += 9) { const into = list[i + 1] === list[i + 4] && list[i + 1] === list[i + 7] && list[i + 1] > -.5 ? level : rest; for (let n = i; n < i + 9; n++) into.push(list[n]); }
    let positions = new Float32Array(rest);
    if (level.length) {
      const source = new THREE.BufferGeometry(); source.setAttribute('position', new THREE.Float32BufferAttribute(level, 3));
      const cut = material === m.grass || material === m.paving ? k.offRoad(`west-${sheet++}`, source) : k.underFootways(`west-${sheet++}`, source), laid = cut.getAttribute('position').array as Float32Array;
      positions = new Float32Array(rest.length + laid.length); positions.set(rest); positions.set(laid, rest.length); cut.dispose();
    }
    const geometry = k.geo(new THREE.BufferGeometry()); geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3)); geometry.computeVertexNormals();
    // Laid over the ground a few centimetres apart, so each is drawn a little towards the eye to keep distant views
    // from flickering: the base paving least, and what lies on it more than the streets' own granite (street-ground), which some of it overlaps.
    const own = (material as THREE.MeshStandardMaterial).clone(), order = material === m.paving || material === m.quay ? 1 : 4;
    own.polygonOffset = true; own.polygonOffsetFactor = -order; own.polygonOffsetUnits = order === 1 ? -1 : -order * 4; k.own(own);
    const mesh = new THREE.Mesh(geometry, own); mesh.name = 'marina-west-paving'; mesh.userData.groundPaving = true; if (material === m.quay) mesh.userData.waterBed = RIVER_SURFACE; mesh.receiveShadow = true; k.scene.add(mesh);
  }
}
