/** The Esplanade Mall: a shopping arcade beside the Esplanade, on the lawn between its east stair and Bayfront Road.
 * Two blocks of shops stand either side of a passage that is in line with the stair. The ground floor stands back
 * behind columns on both long sides, so there is a covered walk on each; upstairs stands back on the west to leave an
 * open gallery that looks over the Esplanade concourse. Two stairs reach the gallery: one in the passage, one outside
 * at the south-west. The shops are the engine's designed shop windows (`nightShopWindow`); nobody goes into them.
 * World metres. Built from the basin plan's Esplanade Mall as drawn in detail by src/plans/marina-mall.ts; the owner
 * agreed the mall in conversation on 2026-12-13. The shape is from general knowledge of Marina Centre, not a
 * reviewed image. The game reads this file, not the plan. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Obstacle } from './region-collision';
import type { PlaceFixture, VerticalPlace } from './vertical-places';

const STAIR_RUN = 8 / 3;
export const MARINA_ARCADE = {
  minX: 34, maxX: 53, minZ: -124, maxZ: -76, storey: 5.5, slab: .4, eave: 10.4, ridge: 2,
  /** The passage through, from the stair side to Bayfront Road. */
  passage: { minZ: -111, maxZ: -105 },
  /** How deep each covered walk is, and how far apart its columns stand. */
  walk: 3, bay: 6, column: .6,
  /** The stair outside the west walk: where its head is, and how wide it and its landing are. */
  southStair: { head: -91, width: 2.4 },
  stairWidth: 2.4,
  /** A grass verge with trees between the east walk and the road, and a lawn at the south end. */
  verge: { minX: 53.3, maxX: 55.3, trees: [-120, -114, -99, -91, -83] }, lawn: { minZ: -75.4, maxZ: -73.2, trees: [39, 48] },
};
const a = MARINA_ARCADE, gallery = a.minX + a.walk, shopEast = a.maxX - a.walk, run = a.storey * STAIR_RUN;
const blocks = (): [number, number][] => [[a.minZ, a.passage.minZ], [a.passage.maxZ, a.maxZ]];
/** Where the columns of the two walks stand. */
export function arcadeColumns() {
  return blocks().flatMap(([z0, z1]) => { const count = Math.round((z1 - z0 - 1) / a.bay); return Array.from({ length: count + 1 }, (_, n) => z0 + .5 + (z1 - z0 - 1) * n / count); })
    .flatMap(z => [a.minX + .4, a.maxX - .4].map(x => ({ x, z })));
}
const trees = () => [...a.verge.trees.map(z => ({ x: (a.verge.minX + a.verge.maxX) / 2, z })), ...a.lawn.trees.map(x => ({ x, z: (a.lawn.minZ + a.lawn.maxZ) / 2 }))];
const top = a.eave + a.ridge;

/** What stops a walker and a shot on the ground and from the gallery. The stairs and the gallery are `arcadePlace`. */
export function arcadeObstacles(): Obstacle[] {
  const h = a.column / 2;
  return [
    // Upstairs comes out over the east walk; that part is a fixture of `arcadePlace`, since a walker passes under it.
    ...blocks().map(([minZ, maxZ]) => ({ minX: gallery, maxX: shopEast, minZ, maxZ, maxY: top })),
    ...arcadeColumns().map(c => ({ minX: c.x - h, maxX: c.x + h, minZ: c.z - h, maxZ: c.z + h, maxY: a.storey - a.slab })),
    ...trees().map(t => ({ minX: t.x - .22, maxX: t.x + .22, minZ: t.z - .22, maxZ: t.z + .22, maxY: 3 })),
  ];
}

/** The gallery and its two stairs as walking surfaces, with what guards them. */
export function arcadePlace(): VerticalPlace {
  const STONE = '#c9c5b8', s = a.southStair, y = a.storey, stairX = a.minX - s.width / 2, passZ = a.passage.minZ + a.stairWidth / 2;
  const fixtures: PlaceFixture[] = [];
  const parapet = (x0: number, z0: number, x1: number, z1: number) => fixtures.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, y: y + .55, width: Math.max(.12, x1 - x0), height: 1.1, depth: Math.max(.12, z1 - z0), color: '#d9d2c2' });
  // The gallery's open edge, with a gap where the south stair's landing joins it.
  parapet(a.minX, a.minZ, a.minX, s.head - s.width); parapet(a.minX, s.head, a.minX, a.maxZ);
  parapet(a.minX, a.minZ, gallery, a.minZ); parapet(a.minX, a.maxZ, gallery, a.maxZ);
  // Over the passage, the side of the bridge the stair does not arrive on.
  parapet(gallery, a.passage.minZ + a.stairWidth, gallery, a.passage.maxZ);
  // The landing of the south stair stands on a block of its own, which is cover at the foot of the walk.
  parapet(a.minX - s.width, s.head - s.width, a.minX - s.width, s.head); parapet(a.minX - s.width, s.head - s.width, a.minX, s.head - s.width);
  fixtures.push({ x: stairX, z: s.head - s.width / 2, y: (y - .3) / 2, width: s.width, height: y - .3, depth: s.width, color: STONE });
  /** A flight's base and the stepped walls beside it, so nobody gets under it or onto it from the side. */
  const flight = (along: 'x' | 'z', centre: number, head: number, dir: number, width: number, walls: number[]) => {
    const parts = 8, len = run / parts;
    for (let k = 0; k < parts; k++) {
      const from = head + dir * len * k, to = from + dir * len, high = y * (1 - k / parts), low = y * (1 - (k + 1) / parts), mid = (from + to) / 2;
      const place = (across: number, wide: number, y0: number, y1: number, more: Partial<PlaceFixture> = {}) => fixtures.push(along === 'x'
        ? { x: mid, z: across, y: (y0 + y1) / 2, width: len, height: y1 - y0, depth: wide, color: STONE, ...more }
        : { x: across, z: mid, y: (y0 + y1) / 2, width: wide, height: y1 - y0, depth: len, color: STONE, ...more });
      if (low > .5) place(centre, width, 0, low - .25);
      for (const side of walls) place(centre + side * (width / 2 + .07), .14, 0, high + .9);
    }
  };
  for (const [z0, z1] of blocks()) fixtures.push({ x: (shopEast + a.maxX) / 2, z: (z0 + z1) / 2, y: (a.storey - a.slab + top) / 2, width: a.walk, height: top - a.storey + a.slab, depth: z1 - z0, render: false });
  flight('x', passZ, gallery, 1, a.stairWidth, [1]);
  flight('z', stairX, s.head, 1, s.width, [-1, 1]);
  return {
    id: 'esplanade-mall', name: 'Esplanade Mall',
    note: 'A gallery over the west walk of the arcade, looking across to the Esplanade concourse, with a bridge over the passage. One stair climbs to it inside the passage, another outside the west walk at the south end.',
    floors: [
      { id: 'gallery', x: (a.minX + gallery) / 2, z: (a.minZ + a.maxZ) / 2, y, width: a.walk, depth: a.maxZ - a.minZ, color: STONE, rails: false, supports: false },
      { id: 'south-landing', x: stairX, z: s.head - s.width / 2, y, width: s.width, depth: s.width, color: STONE, rails: false, supports: false },
    ],
    connections: [
      { id: 'passage-stair', width: a.stairWidth, stairs: true, rails: false, color: '#aeb0aa', from: { x: gallery, y, z: passZ }, to: { x: gallery + run, y: 0, z: passZ } },
      { id: 'south-stair', width: s.width, stairs: true, rails: false, color: '#aeb0aa', from: { x: stairX, y, z: s.head }, to: { x: stairX, y: 0, z: s.head + run } },
    ],
    fixtures,
  };
}

type Part = 'wall' | 'stone' | 'post' | 'tile' | 'dark' | 'paving' | 'grass' | 'vault' | 'wood' | 'leaf' | 'brass';
const SHOPS = ['bookshop', 'cafe', 'bakery', 'florist', 'toys', 'electronics', 'fashion', 'beauty'];
/** The arcade as a handful of draws: one for each material and one for each floor of shop glass. */
export function buildMarinaArcade() {
  const parts = {} as Record<Part, THREE.BufferGeometry[]>;
  for (const key of ['wall', 'stone', 'post', 'tile', 'dark', 'paving', 'grass', 'vault', 'wood', 'leaf', 'brass'] as Part[]) parts[key] = [];
  const glass: THREE.BufferGeometry[][] = [[], []];
  const plain = (g: THREE.BufferGeometry) => { const flat = g.index ? g.toNonIndexed() : g; if (flat !== g) g.dispose(); flat.deleteAttribute('uv'); flat.deleteAttribute('normal'); return flat; };
  const box = (list: THREE.BufferGeometry[], x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
    list.push(plain(new THREE.BoxGeometry(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)));
  const IN = .16, GLASS = 3;
  /** One glazed face of a floor, from `p` to `q` on the ground, facing `out`: a pane for the engine to fill with
   * shops, a plinth, a band over it and a pier between every two shops. */
  function face(floor: 0 | 1, p: [number, number], q: [number, number], out: [number, number], head: number) {
    const foot = floor ? a.storey + .4 : .3, length = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / length, uz = (q[1] - p[1]) / length;
    const at = (along: number, off: number): [number, number] => [p[0] + ux * along + out[0] * off, p[1] + uz * along + out[1] * off];
    const piece = (list: THREE.BufferGeometry[], from: number, to: number, off0: number, off1: number, y0: number, y1: number) => { const c = at(from, off0), d = at(to, off1); box(list, c[0], y0, c[1], d[0], y1, d[1]); };
    const c = at(0, 0), d = at(length, 0), corners = [new THREE.Vector3(c[0], foot, c[1]), new THREE.Vector3(d[0], foot, d[1]), new THREE.Vector3(d[0], foot + GLASS, d[1]), new THREE.Vector3(c[0], foot + GLASS, c[1])];
    const facing = new THREE.Vector3().subVectors(corners[1], corners[0]).cross(new THREE.Vector3().subVectors(corners[2], corners[0])), order = facing.x * out[0] + facing.z * out[1] > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    glass[floor].push(new THREE.BufferGeometry().setFromPoints(order.map(i => corners[i])));
    piece(parts.wall, 0, length, -IN, .04, floor ? a.storey : 0, foot); piece(parts.wall, 0, length, -IN, .04, foot + GLASS, head);
    const bays = Math.max(1, Math.round(length / 6));
    for (let n = 0; n <= bays; n++) piece(parts.wall, Math.max(0, length * n / bays - .25), Math.min(length, length * n / bays + .25), -IN, .1, floor ? a.storey : 0, head);
    for (let n = 0; n < bays; n++) {
      const from = length * n / bays, to = length * (n + 1) / bays;
      if (!floor) { piece(parts.dark, from + .6, to - .6, .04, .09, foot + GLASS + .25, foot + GLASS + .95); piece(parts.brass, from + .6, to - .6, .09, .12, foot + GLASS + .18, foot + GLASS + .23); }
      piece(parts.dark, (from + to) / 2 - .03, (from + to) / 2 + .03, 0, .07, foot, foot + GLASS);
    }
    piece(parts.dark, 0, length, 0, .08, foot, foot + .08); piece(parts.dark, 0, length, 0, .08, foot + GLASS - .08, foot + GLASS);
  }

  const under = a.storey - a.slab;
  box(parts.paving, 28.4, -.03, a.minZ - 1.5, a.verge.minX, .03, a.lawn.maxZ + .2);
  for (const [z0, z1] of blocks()) {
    // Downstairs: shops behind glass, standing back from both fronts under the floor above.
    box(parts.wall, gallery + IN, 0, z0 + IN, shopEast - IN, under, z1 - IN);
    face(0, [gallery, z1], [gallery, z0], [-1, 0], under); face(0, [shopEast, z0], [shopEast, z1], [1, 0], under);
    if (z1 === a.maxZ) { face(0, [gallery, z1], [shopEast, z1], [0, 1], under); face(0, [shopEast, z0], [gallery, z0], [0, -1], under); }
    // The floor between: the roof of the east walk. The gallery over the west walk is a floor of `arcadePlace`.
    box(parts.stone, gallery, under, z0, a.maxX, a.storey, z1); box(parts.stone, a.minX, under - .5, z0, a.minX + .5, under, z1); box(parts.stone, a.maxX - .5, under - .5, z0, a.maxX, under, z1);
    // Upstairs: out to the columns on the east, back from them on the west, under a tiled roof.
    box(parts.wall, gallery + IN, a.storey, z0 + IN, a.maxX - IN, a.eave, z1 - IN);
    face(1, [gallery, z1], [gallery, z0], [-1, 0], a.eave); face(1, [a.maxX, z0], [a.maxX, z1], [1, 0], a.eave);
    const gable = new THREE.Shape(); gable.moveTo(gallery - .7, 0); gable.lineTo((gallery + a.maxX) / 2, a.ridge); gable.lineTo(a.maxX + .7, 0); gable.closePath();
    parts.tile.push(plain(new THREE.ExtrudeGeometry(gable, { depth: z1 - z0 + 1, bevelEnabled: false }).translate(0, a.eave, z0 - .5)));
    box(parts.stone, gallery - .75, a.eave - .2, z0 - .5, a.maxX + .75, a.eave + .02, z1 + .5);
  }
  for (const c of arcadeColumns()) { const h = a.column / 2; box(parts.post, c.x - h, 0, c.z - h, c.x + h, under, c.z + h); box(parts.stone, c.x - h - .08, 0, c.z - h - .08, c.x + h + .08, .35, c.z + h + .08); }
  // The passage: open to the sky under a glass vault, paved in a darker band.
  const p = a.passage, wide = p.maxZ - p.minZ, pz = (p.minZ + p.maxZ) / 2;
  parts.vault.push(plain(new THREE.CylinderGeometry(wide / 2 + .3, wide / 2 + .3, a.maxX - gallery, 14, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).translate((gallery + a.maxX) / 2, a.eave, pz)));
  for (let x = gallery; x <= a.maxX; x += (a.maxX - gallery) / 4) parts.dark.push(plain(new THREE.TorusGeometry(wide / 2 + .3, .07, 4, 12, Math.PI).rotateY(Math.PI / 2).translate(x, a.eave, pz)));
  for (const z of [p.minZ + a.stairWidth + .5, p.maxZ - .3]) box(parts.stone, a.minX, .03, z - .15, a.maxX, .036, z + .15);
  // Grass: a verge with trees by the road, broken where the passage comes out, and a lawn at the south end.
  const v = a.verge, l = a.lawn;
  box(parts.grass, v.minX, 0, a.minZ, v.maxX, .09, p.minZ - .6); box(parts.grass, v.minX, 0, p.maxZ + .6, v.maxX, .09, a.maxZ);
  box(parts.grass, a.minX, 0, l.minZ, a.maxX, .09, l.maxZ);
  for (const [x0, z0, x1, z1] of [[v.minX, a.minZ, v.maxX, p.minZ - .6], [v.minX, p.maxZ + .6, v.maxX, a.maxZ], [a.minX, l.minZ, a.maxX, l.maxZ]]) {
    box(parts.stone, x0 - .12, 0, z0 - .12, x1 + .12, .13, z0); box(parts.stone, x0 - .12, 0, z1, x1 + .12, .13, z1 + .12); box(parts.stone, x0 - .12, 0, z0, x0, .13, z1); box(parts.stone, x1, 0, z0, x1 + .12, .13, z1);
  }
  for (const t of trees()) {
    parts.wood.push(plain(new THREE.CylinderGeometry(.1, .16, 3.2, 6).translate(t.x, 1.6, t.z)));
    for (const [dx, dy, dz, r] of [[0, 4.4, 0, 1.25], [.5, 3.8, .6, .9], [-.45, 3.9, -.6, .95], [.2, 5.1, -.3, .8]]) parts.leaf.push(plain(new THREE.IcosahedronGeometry(r, 1).translate(t.x + dx, dy, t.z + dz)));
  }

  const group = new THREE.Group(); group.name = 'Esplanade Mall';
  const standard = (color: string, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...more });
  const materials: Record<Part, THREE.Material> = {
    wall: standard('#e6dccb'), stone: standard('#c9c5b8'), post: standard('#f1ede2'), tile: standard('#b5553c', { roughness: .7 }), dark: standard('#2f3b40', { roughness: .6, metalness: .2 }),
    paving: standard('#d2ccbc', { roughness: .95 }), grass: standard('#687d4e', { roughness: 1 }), vault: standard('#a9cdd2', { roughness: .15, transparent: true, opacity: .35, side: THREE.DoubleSide, depthWrite: false }),
    wood: standard('#6d563f'), leaf: standard('#4a7a3a', { roughness: .9 }), brass: standard('#b8964a', { roughness: .4, metalness: .6 }),
  };
  const merged = (list: THREE.BufferGeometry[]) => { const geometry = mergeGeometries(list.map(plain))!; list.forEach(g => g.dispose()); geometry.computeVertexNormals(); return geometry; };
  for (const key of Object.keys(parts) as Part[]) {
    const mesh = new THREE.Mesh(merged(parts[key]), materials[key]); mesh.name = `Esplanade Mall ${key}`; mesh.castShadow = !['paving', 'grass', 'vault'].includes(key); mesh.receiveShadow = true;
    if (key === 'vault') mesh.renderOrder = 2;
    group.add(mesh);
  }
  const shopGlass = standard('#4f7482', { roughness: .18, metalness: .42 }); shopGlass.userData.nightShopWindow = SHOPS;
  glass.forEach((list, f) => { const mesh = new THREE.Mesh(merged(list), shopGlass); mesh.name = `Esplanade Mall shop windows, floor ${f + 1}`; mesh.receiveShadow = true; group.add(mesh); });
  return { group };
}
