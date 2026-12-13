/** The Shoppes on the bay's east bank: three humped halls against the hotel, a lower row of shopfronts on the
 * promenade, and a covered street between the two, where Bayfront Road used to run. Two open squares cross it, each
 * in line with a ground door of the hotel atrium. The halls and the shopfront row are solid; the street and the
 * squares are the play space. World metres. Built by hand from the agreed plan (src/plans/marina-shoppes.ts); the
 * game reads this file, not the plan. The arrangement is from the owner's photographs of the Marina Bay Sands model;
 * the entrance canopy, its fins and the bollards at the south end follow the accepted sands-canopy and
 * sands-streetscape references, moved from the old podium's south door. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Obstacle } from './region-collision';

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
/** Low planters in the street, two to a length, on alternate sides, each flush with a wall so there is no slot behind it. */
export function shoppesPlanters() {
  return shoppesLengths().flatMap(l => [.3, .7].map((t, k) => {
    const z = l.minZ + (l.maxZ - l.minZ) * t, minX = k ? l.street.minX : l.street.maxX - 1.2;
    return { minX, maxX: minX + 1.2, minZ: z - 1.5, maxZ: z + 1.5, maxY: 1.2 };
  }));
}
const kiosks = () => s.crossings.map(c => { const z = (c.minZ + c.maxZ) / 2, h = s.kiosk.size / 2; return { minX: s.kiosk.x - h, maxX: s.kiosk.x + h, minZ: z - h, maxZ: z + h, maxY: s.kiosk.height }; });
const canopyPosts = () => [s.west + 3.5, s.east - .5].map(x => ({ x, z: s.maxZ + s.canopy.depth - .7 }));
const bollards = () => [62.6, 64.9, 67.4].map(x => ({ x, z: s.maxZ + s.canopy.depth + .8 }));

/** What stops a walker and a shot. */
export function shoppesObstacles(): Obstacle[] {
  return [
    ...shoppesLengths().flatMap(l => [{ ...l.hall, minZ: l.minZ, maxZ: l.maxZ, maxY: l.height }, { ...l.front, minZ: l.minZ, maxZ: l.maxZ, maxY: s.frontHeight }]),
    ...kiosks(), ...shoppesPlanters(),
    ...canopyPosts().map(p => ({ minX: p.x - .35, maxX: p.x + .35, minZ: p.z - .35, maxZ: p.z + .35, maxY: s.canopy.height })),
    ...bollards().map(p => ({ minX: p.x - .2, maxX: p.x + .2, minZ: p.z - .2, maxZ: p.z + .2, maxY: 1 })),
  ];
}

/** The whole Shoppes as a handful of draws, one for each material. */
export function buildMarinaShoppes() {
  const parts: Record<'glass' | 'frame' | 'roof' | 'paving' | 'vault' | 'fin' | 'kiosk' | 'hedge', THREE.BufferGeometry[]> = { glass: [], frame: [], roof: [], paving: [], vault: [], fin: [], kiosk: [], hedge: [] };
  const plain = (g: THREE.BufferGeometry) => { const flat = g.index ? g.toNonIndexed() : g; if (flat !== g) g.dispose(); flat.deleteAttribute('uv'); return flat; };
  /** A box from its low corner to its high corner. */
  const box = (list: THREE.BufferGeometry[], x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => list.push(plain(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)));
  // Ground: paving from the promenade to the hotel, over where the road and the old podium were.
  box(parts.paving, 55.5, -.03, -62.7, 82, .03, 51.9);

  for (const l of shoppesLengths()) {
    const eave = l.height - hump(l), depth = l.hall.maxX - l.hall.minX, length = l.maxZ - l.minZ, top = s.frontHeight - .6;
    // The hall: glass to the eave under one long humped roof.
    box(parts.glass, l.hall.minX, 0, l.minZ, l.hall.maxX, eave, l.maxZ);
    const arch = new THREE.Shape(); arch.moveTo(-depth / 2 - .4, 0); arch.quadraticCurveTo(0, hump(l) * 2, depth / 2 + .4, 0); arch.closePath();
    parts.roof.push(plain(new THREE.ExtrudeGeometry(arch, { depth: length + .8, bevelEnabled: false, curveSegments: 10 }).translate((l.hall.minX + l.hall.maxX) / 2, eave, l.minZ - .4)));
    // The shopfront row: glass under a flat roof, with an awning over the promenade.
    box(parts.glass, l.front.minX, 0, l.minZ, l.front.maxX, top, l.maxZ);
    box(parts.frame, l.front.minX - .5, top, l.minZ - .3, l.front.maxX + .3, s.frontHeight, l.maxZ + .3);
    box(parts.roof, l.front.minX - 1.3, 3.3, l.minZ + .5, l.front.minX, 3.45, l.maxZ - .5);
    // Frames: a plinth, a sign band and posts every four metres on each face that has people in front of it.
    const faces: [number, number, number][] = [[l.hall.minX, -1, eave], [l.front.maxX, 1, top], [l.front.minX, -1, top]];
    for (const [x, out, height] of faces) {
      box(parts.frame, x + out * .12, 0, l.minZ, x, .4, l.maxZ); box(parts.frame, x + out * .3, 4.1, l.minZ, x, 4.7, l.maxZ);
      for (let n = 0, count = Math.round(length / 4); n <= count; n++) { const z = l.minZ + length * n / count; box(parts.frame, x + out * .14, 0, z - .14, x - out * .02, height, z + .14); }
    }
    // The ends that face a square or the open ground are framed the same way.
    for (const [z, out] of [[l.minZ, -1], [l.maxZ, 1]] as const) for (const [x0, x1, height] of [[l.hall.minX, l.hall.maxX, eave], [l.front.minX, l.front.maxX, top]] as const) {
      box(parts.frame, x0, 4.1, z + out * .3, x1, 4.7, z);
      for (let n = 0, count = Math.max(1, Math.round((x1 - x0) / 4)); n <= count; n++) { const x = x0 + (x1 - x0) * n / count; box(parts.frame, x - .14, 0, z + out * .14, x + .14, height, z - out * .02); }
    }
    // A glass vault over the street, springing from the shopfront roof.
    const radius = s.streetWidth / 2;
    parts.vault.push(plain(new THREE.CylinderGeometry(radius, radius, length, 12, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(l.street.minX + radius, s.frontHeight, (l.minZ + l.maxZ) / 2)));
    for (let n = 0, count = Math.round(length / 6); n <= count; n++) { const z = l.minZ + length * n / count; parts.frame.push(plain(new THREE.TorusGeometry(radius, .09, 4, 12, Math.PI).translate(l.street.minX + radius, s.frontHeight, z))); }
  }
  for (const p of shoppesPlanters()) { box(parts.frame, p.minX, 0, p.minZ, p.maxX, .9, p.maxZ); box(parts.hedge, p.minX + .15, .9, p.minZ + .15, p.maxX - .15, p.maxY, p.maxZ - .15); }
  for (const k of kiosks()) { box(parts.kiosk, k.minX, 0, k.minZ, k.maxX, k.maxY - .2, k.maxZ); box(parts.frame, k.minX - .4, k.maxY - .2, k.minZ - .4, k.maxX + .4, k.maxY, k.maxZ + .4); }
  // The south entrance: a slatted canopy on two posts, blue and pale fins on the wall behind it, and banded bollards at the kerb.
  const c = s.canopy, south = s.maxZ;
  box(parts.kiosk, s.west + 3, c.height - .2, south, s.east, c.height, south + c.depth);
  for (let x = s.west + 3.5; x <= s.east - .5; x += 2) box(parts.frame, x - .08, c.height, south, x + .08, c.height + .15, south + c.depth);
  for (const p of canopyPosts()) box(parts.frame, p.x - .3, 0, p.z - .3, p.x + .3, c.height - .2, p.z + .3);
  const last = shoppesLengths()[2];
  for (let x = s.west + .75, n = 0; x <= s.east - .5; x += 1.5, n++) if (x < last.street.minX - .3 || x > last.street.maxX + .3) box(n % 2 ? parts.fin : parts.frame, x - .18, 0, south + .05, x + .18, 6.4, south + .55);
  for (const p of bollards()) { parts.kiosk.push(plain(new THREE.CylinderGeometry(.2, .2, 1, 8).translate(p.x, .5, p.z))); box(parts.fin, p.x - .21, .62, p.z - .21, p.x + .21, .86, p.z + .21); }

  const group = new THREE.Group(); group.name = 'Shoppes';
  const materials: Record<keyof typeof parts, THREE.Material> = {
    glass: new THREE.MeshStandardMaterial({ color: '#4a6a78', roughness: .22, metalness: .3 }), frame: new THREE.MeshStandardMaterial({ color: '#e6e2d6', roughness: .8 }),
    roof: new THREE.MeshStandardMaterial({ color: '#8d8a78', roughness: .5, metalness: .25 }), paving: new THREE.MeshStandardMaterial({ color: '#a9a69c', roughness: .95 }),
    vault: new THREE.MeshStandardMaterial({ color: '#b9d6da', roughness: .15, transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false }),
    fin: new THREE.MeshStandardMaterial({ color: '#385f9a', roughness: .6 }), kiosk: new THREE.MeshStandardMaterial({ color: '#3a4347', roughness: .7 }), hedge: new THREE.MeshStandardMaterial({ color: '#4f7d3d', roughness: .9 }),
  };
  for (const key of Object.keys(parts) as (keyof typeof parts)[]) {
    const geometry = mergeGeometries(parts[key])!; parts[key].forEach(g => g.dispose()); geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, materials[key]); mesh.name = `Shoppes ${key}`; mesh.castShadow = key !== 'paving' && key !== 'vault'; mesh.receiveShadow = true;
    if (key === 'vault') mesh.renderOrder = 2;
    group.add(mesh);
  }
  return { group };
}
