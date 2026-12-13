/** A proposed finish for the Shoppes (marina-shoppes.ts), for the review only. The game does not load this file.
 * It stands where the built Shoppes stands and changes nothing a walker or a shot meets except the café tables:
 * the same halls, shopfront row, street, squares, planters and kiosks, given faces. Every wall of glass is a row of
 * shop windows with a shop drawn behind each one (the engine's designed shop windows, `nightShopWindow`, as on
 * Orchard Road), between stone piers, under a sign band, on two or three floors. World metres. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MARINA_SHOPPES, shoppesLengths, shoppesPlanters, type ShoppesLength } from '../game/marina-shoppes';

const s = MARINA_SHOPPES;
/** One floor of shops: where its glass starts, and the bands over it. The engine glazes 2.8 m of it. */
const FLOORS = [.3, 5, 9.7], GLASS = 3, BAY = 3, DEPTH = .25;
const SHOPS = ['fashion', 'jeweller', 'cafe', 'bookshop', 'bags', 'electronics', 'beauty', 'florist', 'toys', 'sports'];
const hump = (l: ShoppesLength) => Math.min(6, (l.hall.maxX - l.hall.minX) * .45);
/** Tables in the squares, two each side of the kiosk, clear of the line between the hotel door and the bay. */
export const shoppesTables = () => s.crossings.flatMap(c => { const z = (c.minZ + c.maxZ) / 2; return [61, 73.5].flatMap(x => [-2.9, 2.9].map(dz => ({ x, z: z + dz }))); });

type Part = 'stone' | 'dark' | 'roof' | 'paving' | 'band' | 'vault' | 'fin' | 'awningA' | 'awningB' | 'wood' | 'leaf' | 'lamp' | 'brass';
export function buildShoppesFinish(): THREE.Group {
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

  // Ground: paving from the promenade to the hotel, with a darker band every few metres across the street.
  box(parts.paving, 55.5, -.03, -62.7, 82, .03, 51.9);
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
  // Planters: a stone box with a timber seat on the street side, a hedge and a small tree.
  for (const p of shoppesPlanters()) {
    const x = (p.minX + p.maxX) / 2, z = (p.minZ + p.maxZ) / 2, side = lengths.some(l => l.street.minX === p.minX) ? 1 : -1;
    box(parts.stone, p.minX, 0, p.minZ, p.maxX, .8, p.maxZ); box(parts.leaf, p.minX + .12, .8, p.minZ + .12, p.maxX - .12, 1.15, p.maxZ - .12);
    box(parts.wood, side > 0 ? p.maxX : p.minX - .4, .42, p.minZ + .2, side > 0 ? p.maxX + .4 : p.minX, .5, p.maxZ - .2);
    parts.wood.push(plain(new THREE.CylinderGeometry(.08, .11, 2.6, 6).translate(x, 2.1, z)));
    for (const [dx, dy, dz, r] of [[0, 3.9, 0, .85], [.3, 3.45, .45, .6], [-.25, 3.5, -.5, .62]]) parts.leaf.push(plain(new THREE.IcosahedronGeometry(r, 1).translate(x + dx, dy, z + dz)));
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

  const group = new THREE.Group(); group.name = 'Shoppes finish';
  const standard = (color: string, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...more });
  const materials: Record<Part, THREE.Material> = {
    stone: standard('#e3ddcd'), dark: standard('#353d42', { roughness: .6, metalness: .2 }), roof: standard('#9a988a', { roughness: .45, metalness: .3 }), paving: standard('#b3afa3', { roughness: .95 }),
    band: standard('#8c897f', { roughness: .95, side: THREE.DoubleSide }), vault: standard('#b9d6da', { roughness: .15, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false }),
    fin: standard('#385f9a', { roughness: .6 }), awningA: standard('#a8402f'), awningB: standard('#e9e2cf'), wood: standard('#7d6248'), leaf: standard('#4f7d3d', { roughness: .9 }),
    lamp: standard('#fff2cf', { emissive: '#ffe2a6', emissiveIntensity: .9 }), brass: standard('#b8964a', { roughness: .4, metalness: .6 }),
  };
  const merged = (list: THREE.BufferGeometry[]) => { const geometry = mergeGeometries(list.map(plain))!; list.forEach(g => g.dispose()); geometry.computeVertexNormals(); return geometry; };
  for (const key of Object.keys(parts) as Part[]) {
    const mesh = new THREE.Mesh(merged(parts[key]), materials[key]); mesh.name = `Shoppes ${key}`; mesh.castShadow = !['paving', 'band', 'vault', 'lamp'].includes(key); mesh.receiveShadow = key !== 'lamp';
    if (key === 'vault') mesh.renderOrder = 2;
    group.add(mesh);
  }
  // Shop glass: one mesh for each floor, since the engine measures a shop window from the foot of its mesh.
  const shopGlass = standard('#5f8798', { roughness: .18, metalness: .42 }); shopGlass.userData.nightShopWindow = SHOPS;
  glass.forEach((list, f) => { if (!list.length) return; const mesh = new THREE.Mesh(merged(list), shopGlass); mesh.name = `Shop windows, floor ${f + 1}`; mesh.receiveShadow = true; group.add(mesh); });
  return group;
}
export const buildShoppesCorner = async (): Promise<THREE.Object3D> => buildShoppesFinish();
