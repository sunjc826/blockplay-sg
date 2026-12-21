/** The Shoppes on the bay's east bank: three humped halls against the hotel, a lower row of shopfronts on the
 * promenade, and a covered street between the two, where Bayfront Road used to run. Two open squares cross it, each
 * in line with a ground door of the hotel atrium. The halls and the shopfront row are solid; the street and the
 * squares are the play space. Every wall of glass is a row of shop windows with a shop drawn behind each one (the
 * engine's designed shop windows, `nightShopWindow`, as on Orchard Road), between stone piers, under a sign band, on
 * two or three floors; nobody goes into the shops. The owner agreed that finish on 2026-12-13
 * (src/plans/marina-shoppes-look.ts). World metres. Built by hand from the agreed plan (src/plans/marina-shoppes.ts); the
 * game reads this file, not the plan. The arrangement is from the owner's photographs of the Marina Bay Sands model;
 * the entrance canopy, its fins and the bollards at the south end follow the accepted sands-canopy and
 * sands-streetscape references, moved from the old podium's south door. Since the finish the fins are a short row
 * over the mouth of the street, not the height of the wall. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Obstacle } from './region-collision';
import { accelerateTriangleRaycast } from './triangle-raycast';

export const MARINA_SHOPPES = {
  minZ: -40, maxZ: 44, west: 58, east: 80, frontHeight: 9, streetWidth: 6,
  /** The two squares. The hotel's ground doors are at z −13 and 17. */
  crossings: [{ minZ: -17, maxZ: -9 }, { minZ: 13, maxZ: 21 }],
  /** North to south: where the street's west side is, and how tall the hall is. The middle length is set 3 m east, so
   * the street steps sideways at each square. */
  lengths: [{ street: 62, height: 16 }, { street: 65, height: 22 }, { street: 62, height: 19 }],
  /** A kiosk stands in each square on the line the street's two halves share, so nobody sees down all of it. */
  kiosk: { x: 66.5, size: 3, height: 3.2 },
  /** The entrance canopy over the south end. */
  canopy: { depth: 6, height: 6.8 },
};
const s = MARINA_SHOPPES;

export interface ShoppesLength { minZ: number; maxZ: number; height: number; front: { minX: number; maxX: number }; street: { minX: number; maxX: number }; hall: { minX: number; maxX: number } }
/** The three lengths of the Shoppes, north to south. */
export function shoppesLengths(): ShoppesLength[] {
  const [a, b] = s.crossings, spans = [[s.minZ, a.minZ], [a.maxZ, b.minZ], [b.maxZ, s.maxZ]];
  return s.lengths.map((l, i) => ({ minZ: spans[i][0], maxZ: spans[i][1], height: l.height, front: { minX: s.west, maxX: l.street }, street: { minX: l.street, maxX: l.street + s.streetWidth }, hall: { minX: l.street + s.streetWidth, maxX: s.east } }));
}
/** How much of a hall's height is its humped roof. */
const hump = (l: ShoppesLength) => Math.min(6, (l.hall.maxX - l.hall.minX) * .45);
/** A clump of sealing-wax palm grows in each planter (palm-models); the scene plants it on the soil. */
export const shoppesPlanterPalms = () => shoppesPlanters().map(p => ({ x: (p.minX + p.maxX) / 2, z: (p.minZ + p.maxZ) / 2, base: 1.1, height: 3.4 }));
/** Low planters in the street, two to a length, on alternate sides, each flush with a wall so there is no slot behind it. */
export function shoppesPlanters() {
  return shoppesLengths().flatMap(l => [.3, .7].map((t, k) => {
    const z = l.minZ + (l.maxZ - l.minZ) * t, minX = k ? l.street.minX : l.street.maxX - 1.2;
    return { minX, maxX: minX + 1.2, minZ: z - 1.5, maxZ: z + 1.5, maxY: 1.2 };
  }));
}
/** Café tables in the squares, two each side of the kiosk, clear of the line between the hotel door and the bay. */
export const shoppesTables = () => s.crossings.flatMap(c => { const z = (c.minZ + c.maxZ) / 2; return [61, 73.5].flatMap(x => [-2.9, 2.9].map(dz => ({ x, z: z + dz }))); });
const kiosks = () => s.crossings.map(c => { const z = (c.minZ + c.maxZ) / 2, h = s.kiosk.size / 2; return { minX: s.kiosk.x - h, maxX: s.kiosk.x + h, minZ: z - h, maxZ: z + h, maxY: s.kiosk.height }; });
const canopyPosts = () => [s.west + 3.5, s.east - .5].map(x => ({ x, z: s.maxZ + s.canopy.depth - .7 }));
const bollards = () => [62.6, 64.9, 67.4].map(x => ({ x, z: s.maxZ + s.canopy.depth + .8 }));

/** What stops a walker and a shot. */
export function shoppesObstacles(): Obstacle[] {
  return [
    ...shoppesLengths().flatMap(l => [{ ...l.hall, minZ: l.minZ, maxZ: l.maxZ, maxY: l.height }, { ...l.front, minZ: l.minZ, maxZ: l.maxZ, maxY: s.frontHeight }]),
    ...kiosks(), ...shoppesPlanters(),
    // A table is low cover: its parasol stops nothing.
    ...shoppesTables().map(t => ({ minX: t.x - .5, maxX: t.x + .5, minZ: t.z - .5, maxZ: t.z + .5, maxY: .8 })),
    ...canopyPosts().map(p => ({ minX: p.x - .35, maxX: p.x + .35, minZ: p.z - .35, maxZ: p.z + .35, maxY: s.canopy.height })),
    ...bollards().map(p => ({ minX: p.x - .2, maxX: p.x + .2, minZ: p.z - .2, maxZ: p.z + .2, maxY: 1 })),
  ];
}

/** One floor of shops: where its glass starts, and the bands over it. The engine glazes 2.8 m of it. */
const FLOORS = [.3, 5, 9.7], GLASS = 3, BAY = 3, DEPTH = .25;
const SHOPS = ['fashion', 'jeweller', 'cafe', 'bookshop', 'bags', 'electronics', 'beauty', 'florist', 'toys', 'sports'];

type Part = 'stone' | 'dark' | 'roof' | 'paving' | 'band' | 'vault' | 'fin' | 'awningA' | 'awningB' | 'wood' | 'leaf' | 'lamp' | 'brass';
/** The whole Shoppes as a handful of draws, one for each material and one for each floor of shop glass. */
export function buildMarinaShoppes() {
  const parts = {} as Record<Part, THREE.BufferGeometry[]>;
  for (const key of ['stone', 'dark', 'roof', 'paving', 'band', 'vault', 'fin', 'awningA', 'awningB', 'wood', 'leaf', 'lamp', 'brass'] as Part[]) parts[key] = [];
  const glass: THREE.BufferGeometry[][] = FLOORS.map(() => []);
  const plain = (g: THREE.BufferGeometry) => { const flat = g.index ? g.toNonIndexed() : g; if (flat !== g) g.dispose(); flat.deleteAttribute('uv'); flat.deleteAttribute('normal'); return flat; };
  const box = (list: THREE.BufferGeometry[], x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
    list.push(plain(new THREE.BoxGeometry(Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)));

  /** One face of a building, from `a` to `b` along its footprint, facing `out`. Lengths along it are `along`, and
   * `off` is how far a thing stands out from the wall behind the piers. */
  function face(a: [number, number], b: [number, number], out: [number, number], floors: number, options: { awnings?: boolean; doors?: boolean; top: number }) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / length, uz = (b[1] - a[1]) / length, bays = Math.max(1, Math.round(length / BAY)), bay = length / bays;
    const at = (along: number, off: number): [number, number] => [a[0] + ux * along + out[0] * (off - DEPTH), a[1] + uz * along + out[1] * (off - DEPTH)];
    const piece = (list: THREE.BufferGeometry[], from: number, to: number, off0: number, off1: number, y0: number, y1: number) => { const p = at(from, off0), q = at(to, off1); box(list, p[0], y0, p[1], q[0], y1, q[1]); };
    const head = FLOORS[floors - 1] + GLASS;
    piece(parts.stone, 0, length, 0, DEPTH, 0, FLOORS[0]);
    for (let f = 0; f < floors; f++) {
      const y = FLOORS[f], p = at(0, .02), q = at(length, .02), corners = [new THREE.Vector3(p[0], y, p[1]), new THREE.Vector3(q[0], y, q[1]), new THREE.Vector3(q[0], y + GLASS, q[1]), new THREE.Vector3(p[0], y + GLASS, p[1])];
      // One pane the length of the wall: the engine divides it into shop windows about three metres wide.
      const facing = new THREE.Vector3().subVectors(corners[1], corners[0]).cross(new THREE.Vector3().subVectors(corners[2], corners[0])), order = facing.x * out[0] + facing.z * out[1] > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      glass[f].push(new THREE.BufferGeometry().setFromPoints(order.map(i => corners[i])));
      // The sign band over the windows, with a dark board and a brass line for each shop.
      piece(parts.stone, 0, length, 0, DEPTH, y + GLASS, y + GLASS + (f ? .5 : 1));
      if (f) piece(parts.stone, 0, length, 0, DEPTH + .08, y - .22, y);
      for (let n = 0; n < bays; n++) {
        if (!f) { piece(parts.dark, n * bay + .45, (n + 1) * bay - .45, DEPTH, DEPTH + .05, y + GLASS + .18, y + GLASS + .8); piece(parts.brass, n * bay + .45, (n + 1) * bay - .45, DEPTH + .05, DEPTH + .08, y + GLASS + .12, y + GLASS + .17); }
        // A thin dark frame down the middle of each window and along its foot.
        piece(parts.dark, (n + .5) * bay - .03, (n + .5) * bay + .03, .02, .09, y, y + GLASS);
      }
      piece(parts.dark, 0, length, .02, .1, y, y + .08); piece(parts.dark, 0, length, .02, .1, y + GLASS - .08, y + GLASS);
    }
    // Stone piers between the shops, the height of the floors, under a cornice.
    for (let n = 0; n <= bays; n++) piece(parts.stone, Math.max(0, n * bay - .22), Math.min(length, n * bay + .22), 0, DEPTH + (n % 2 ? 0 : .06), 0, head + .5);
    piece(parts.stone, -.12, length + .12, 0, DEPTH + .2, head + .5, head + .8);
    if (options.top > head + .8) piece(parts.stone, 0, length, 0, DEPTH, head + .8, options.top);
    for (let n = 0; n < bays; n++) {
      // A doorway every third shop: a dark portal standing proud of the glass.
      if (options.doors && n % 3 === 1) { for (const side of [-.75, .75]) piece(parts.dark, (n + .5) * bay + side - .06, (n + .5) * bay + side + .06, .02, DEPTH, FLOORS[0], 2.6); piece(parts.dark, (n + .5) * bay - .81, (n + .5) * bay + .81, .02, DEPTH, 2.5, 2.62); piece(parts.brass, (n + .5) * bay + .5, (n + .5) * bay + .56, .1, .16, 1.2, 1.7); }
      if (options.awnings) { piece(n % 2 ? parts.awningA : parts.awningB, n * bay + .3, (n + 1) * bay - .3, DEPTH, DEPTH + 1.3, 3.02, 3.1); piece(n % 2 ? parts.awningA : parts.awningB, n * bay + .3, (n + 1) * bay - .3, DEPTH + 1.24, DEPTH + 1.3, 2.8, 3.02); }
      // On the street, a small hanging sign at each pier instead.
      else if (n) { piece(parts.dark, n * bay - .03, n * bay + .03, DEPTH, DEPTH + .7, 3.3, 3.36); piece(n % 2 ? parts.awningA : parts.fin, n * bay - .03, n * bay + .03, DEPTH + .2, DEPTH + .62, 2.9, 3.3); }
    }
  }

  // Ground: paving from the promenade to the hotel, with a darker band every few metres across the street. It stops
  // at the back of Esplanade Drive's footway and the south road's (marina-streets).
  box(parts.paving, 55.5, -.03, -61.4, 82, .03, 50.1);
  const lengths = shoppesLengths();
  for (const l of lengths) {
    const eave = l.height - hump(l), depth = l.hall.maxX - l.hall.minX, length = l.maxZ - l.minZ, floors = eave >= FLOORS[2] + GLASS + .8 ? 3 : 2, frontTop = FLOORS[1] + GLASS + .8;
    // The hall: a stone body behind its faces, under the long humped roof, with a glazed strip along the ridge.
    box(parts.stone, l.hall.minX + DEPTH, 0, l.minZ + DEPTH, l.hall.maxX, eave, l.maxZ - DEPTH);
    const arch = new THREE.Shape(); arch.moveTo(-depth / 2 - .5, 0); arch.quadraticCurveTo(0, hump(l) * 2, depth / 2 + .5, 0); arch.closePath();
    parts.roof.push(plain(new THREE.ExtrudeGeometry(arch, { depth: length + 1, bevelEnabled: false, curveSegments: 12 }).translate((l.hall.minX + l.hall.maxX) / 2, eave, l.minZ - .5)));
    box(parts.dark, (l.hall.minX + l.hall.maxX) / 2 - .9, eave + hump(l) - .12, l.minZ + 1.5, (l.hall.minX + l.hall.maxX) / 2 + .9, eave + hump(l) + .1, l.maxZ - 1.5);
    box(parts.dark, l.hall.minX - .55, eave - .18, l.minZ - .5, l.hall.minX - .35, eave + .06, l.maxZ + .5);
    face([l.hall.minX, l.maxZ], [l.hall.minX, l.minZ], [-1, 0], floors, { doors: true, top: eave });
    face([l.hall.minX, l.minZ], [l.hall.maxX, l.minZ], [0, -1], floors, { top: eave }); face([l.hall.maxX, l.maxZ], [l.hall.minX, l.maxZ], [0, 1], floors, { top: eave });
    // The shopfront row: two floors of shops under a flat roof with a deep edge, awnings over the promenade.
    box(parts.stone, l.front.minX + DEPTH, 0, l.minZ + DEPTH, l.front.maxX - DEPTH, frontTop, l.maxZ - DEPTH);
    box(parts.dark, l.front.minX - .7, frontTop, l.minZ - .4, l.front.maxX + .4, s.frontHeight, l.maxZ + .4);
    face([l.front.minX, l.minZ], [l.front.minX, l.maxZ], [-1, 0], 2, { awnings: true, doors: true, top: frontTop });
    face([l.front.maxX, l.maxZ], [l.front.maxX, l.minZ], [1, 0], 2, { doors: true, top: frontTop });
    face([l.front.maxX, l.minZ], [l.front.minX, l.minZ], [0, -1], 2, { top: frontTop }); face([l.front.minX, l.maxZ], [l.front.maxX, l.maxZ], [0, 1], 2, { top: frontTop });
    // The glass vault over the street, its ribs, and a lantern hanging from every other rib.
    const radius = s.streetWidth / 2, mid = l.street.minX + radius;
    parts.vault.push(plain(new THREE.CylinderGeometry(radius, radius, length, 12, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(mid, s.frontHeight, (l.minZ + l.maxZ) / 2)));
    for (let n = 0, count = Math.round(length / 3); n <= count; n++) {
      const z = l.minZ + length * n / count; parts.dark.push(plain(new THREE.TorusGeometry(radius, .07, 4, 12, Math.PI).translate(mid, s.frontHeight, z)));
      if (n % 2 && n < count) { box(parts.dark, mid - .015, s.frontHeight - 1.6 + radius, z - .015, mid + .015, s.frontHeight + radius, z + .015); parts.lamp.push(plain(new THREE.SphereGeometry(.22, 10, 8).translate(mid, s.frontHeight - 1.75 + radius, z))); }
    }
    box(parts.dark, mid - .05, s.frontHeight + radius - .05, l.minZ, mid + .05, s.frontHeight + radius + .05, l.maxZ);
    for (let z = l.minZ + 1.5; z < l.maxZ; z += 3) box(parts.band, l.street.minX, .03, z - .12, l.street.maxX, .036, z + .12);
  }
  // Planters: a stone box with a timber seat on the street side and a hedge; the scene plants a palm clump in each.
  for (const p of shoppesPlanters()) {
    const side = lengths.some(l => l.street.minX === p.minX) ? 1 : -1;
    box(parts.stone, p.minX, 0, p.minZ, p.maxX, .8, p.maxZ); box(parts.leaf, p.minX + .12, .8, p.minZ + .12, p.maxX - .12, 1.15, p.maxZ - .12);
    box(parts.wood, side > 0 ? p.maxX : p.minX - .4, .42, p.minZ + .2, side > 0 ? p.maxX + .4 : p.minX, .5, p.maxZ - .2);
  }
  // Each square: a kiosk with a counter and a striped roof, round paving, and tables under parasols.
  for (const c of s.crossings) {
    const z = (c.minZ + c.maxZ) / 2, k = s.kiosk, h = k.size / 2;
    box(parts.dark, k.x - h, 0, z - h, k.x + h, 1.05, z + h); box(parts.wood, k.x - h - .25, 1.05, z - h - .25, k.x + h + .25, 1.13, z + h + .25);
    for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(parts.dark, k.x + dx * (h - .1) - .08, 1.13, z + dz * (h - .1) - .08, k.x + dx * (h - .1) + .08, 2.5, z + dz * (h - .1) + .08);
    box(parts.stone, k.x - .9, 1.13, z - .9, k.x + .9, 2.5, z + .9); box(parts.brass, k.x - .6, 1.5, z - .93, k.x + .6, 1.9, z + .93);
    for (let n = 0; n < 6; n++) box(n % 2 ? parts.awningA : parts.awningB, k.x - h - .6 + n * (k.size + 1.2) / 6, 2.5, z - h - .6, k.x - h - .6 + (n + 1) * (k.size + 1.2) / 6, k.height - .5, z + h + .6);
    box(parts.dark, k.x - .8, k.height - .5, z - .1, k.x + .8, k.height, z + .1);
    parts.band.push(plain(new THREE.RingGeometry(3.2, 3.5, 40).rotateX(-Math.PI / 2).translate(k.x, .036, z)));
  }
  for (const t of shoppesTables()) {
    parts.dark.push(plain(new THREE.CylinderGeometry(.05, .05, 2.3, 6).translate(t.x, 1.15, t.z)), plain(new THREE.CylinderGeometry(.3, .3, .04, 10).translate(t.x, .02, t.z)));
    parts.wood.push(plain(new THREE.CylinderGeometry(.5, .5, .05, 14).translate(t.x, .76, t.z)));
    parts.awningB.push(plain(new THREE.ConeGeometry(1.25, .45, 8).translate(t.x, 2.45, t.z)));
    for (const a of [.6, 2.7, 4.8]) parts.wood.push(plain(new THREE.CylinderGeometry(.19, .16, .46, 8).translate(t.x + Math.cos(a) * .85, .23, t.z + Math.sin(a) * .85)));
  }
  // The south entrance, as built: a slatted canopy on two posts, fins on the wall behind it, bollards at the kerb.
  const c = s.canopy, south = s.maxZ, last = lengths[2];
  box(parts.dark, s.west + 3, c.height - .2, south, s.east, c.height, south + c.depth);
  for (let x = s.west + 3.5; x <= s.east - .5; x += 2) box(parts.stone, x - .08, c.height, south, x + .08, c.height + .15, south + c.depth);
  for (const x of [s.west + 3.5, s.east - .5]) box(parts.stone, x - .3, 0, south + c.depth - 1, x + .3, c.height - .2, south + c.depth - .4);
  for (let x = last.street.minX + .4, n = 0; x <= last.street.maxX - .3; x += 1.3, n++) box(n % 2 ? parts.fin : parts.stone, x - .1, s.frontHeight - 2.4, south + .05, x + .1, s.frontHeight, south + .3);
  for (const x of [62.6, 64.9, 67.4]) { parts.dark.push(plain(new THREE.CylinderGeometry(.2, .2, 1, 8).translate(x, .5, south + c.depth + .8))); box(parts.fin, x - .21, .62, south + c.depth + .59, x + .21, .86, south + c.depth + 1.01); }

  const group = new THREE.Group(); group.name = 'Shoppes';
  const standard = (color: string, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...more });
  const materials: Record<Part, THREE.Material> = {
    stone: standard('#e3ddcd'), dark: standard('#353d42', { roughness: .6, metalness: .2 }), roof: standard('#9a988a', { roughness: .45, metalness: .3 }), paving: standard('#b3afa3', { roughness: .95 }),
    band: standard('#8c897f', { roughness: .95, side: THREE.DoubleSide }), vault: standard('#b9d6da', { roughness: .15, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false }),
    fin: standard('#385f9a', { roughness: .6 }), awningA: standard('#a8402f'), awningB: standard('#e9e2cf'), wood: standard('#7d6248'), leaf: standard('#4f7d3d', { roughness: .9 }),
    lamp: standard('#fff2cf', { emissive: '#ffe2a6', emissiveIntensity: .9 }), brass: standard('#b8964a', { roughness: .4, metalness: .6 }),
  };
  const merged = (list: THREE.BufferGeometry[]) => { const geometry = mergeGeometries(list.map(plain))!; list.forEach(g => g.dispose()); geometry.computeVertexNormals(); return geometry; };
  for (const key of Object.keys(parts) as Part[]) {
    const mesh = new THREE.Mesh(merged(parts[key]), materials[key]); mesh.name = `Shoppes ${key}`; accelerateTriangleRaycast(mesh); mesh.castShadow = !['paving', 'band', 'vault', 'lamp'].includes(key); mesh.receiveShadow = key !== 'lamp';
    if (key === 'vault') mesh.renderOrder = 2;
    group.add(mesh);
  }
  // Shop glass: one mesh for each floor, since the engine measures a shop window from the foot of its mesh.
  const shopGlass = standard('#5f8798', { roughness: .18, metalness: .42 }); shopGlass.userData.nightShopWindow = SHOPS;
  glass.forEach((list, f) => { if (!list.length) return; const mesh = new THREE.Mesh(merged(list), shopGlass); mesh.name = `Shop windows, floor ${f + 1}`; accelerateTriangleRaycast(mesh); mesh.receiveShadow = true; group.add(mesh); });
  return { group };
}
