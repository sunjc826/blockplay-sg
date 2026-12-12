/** The finished pieces for the Esplanade and conservatory proposals (marina-esplanade.ts), for the review's orbit
 * view only. The game does not load this file. Everything is in world metres, where the pieces would stand. */
import * as THREE from 'three';
import { ESPLANADE_LOT, ESPLANADE_TODAY, GLASSHOUSES } from './marina-esplanade';
import { buildMarinaShells } from '../game/marina-esplanade-shells';
import { buildMarinaGlasshouse } from '../game/marina-glasshouses';

export const lambert = (color: string, more: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ color, ...more });
export function block(parent: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, color: string, name = '') {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lambert(color)); mesh.position.set(x, y + h / 2, z); mesh.name = name; parent.add(mesh); return mesh;
}
/** People, for scale. */
export function figures(parent: THREE.Object3D, spots: readonly (readonly [number, number, number])[]) {
  for (const [x, y, z] of spots) { block(parent, x, y, z, .5, 1.45, .35, '#a8322a', 'Person'); block(parent, x, y + 1.45, z, .3, .3, .3, '#d9b08c'); }
}
/** A flat ring on the ground: what stands there today. */
function ring(parent: THREE.Object3D, x: number, y: number, z: number, rx: number, rz: number) {
  const mesh = new THREE.Mesh(new THREE.RingGeometry(.96, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e0701a', side: THREE.DoubleSide }));
  mesh.position.set(x, y, z); mesh.scale.set(rx, 1, rz); mesh.name = 'Today'; parent.add(mesh);
}

export async function buildEsplanadeCorner(): Promise<THREE.Object3D> {
  const group = new THREE.Group(), lot = ESPLANADE_LOT, midX = (lot.minX + lot.maxX) / 2, width = lot.maxX - lot.minX; group.name = 'Esplanade corner';
  // The concourse, the terrace below it and the waterfront paving, as plain steps.
  block(group, midX, 0, (lot.minZ + lot.maxZ) / 2, width, lot.y, lot.maxZ - lot.minZ, '#c9c5b8', 'Concourse');
  block(group, midX, 0, -91, width - 4, 1.8, 6.4, '#bdb9ac', 'Upper steps'); block(group, midX, 0, -88, width - 4, 1.2, 6, '#c6c2b5', 'Terrace'); block(group, midX, 0, -83.5, width - 4, .6, 3.4, '#bdb9ac', 'Lower steps');
  block(group, midX, -.2, -100, width + 50, .2, 110, '#b9b4a8', 'Ground'); block(group, midX, 0, -146, width + 50, .06, 10, '#4a4d52', 'Marina Boulevard'); block(group, -15, 0, -133.2, 8, 1.2, 6.4, '#c6c2b5', 'North stair'); block(group, midX, 0, -66, width + 50, .06, 8, '#4a4d52', 'Esplanade Drive');
  group.add(buildMarinaShells(lot.y).group);
  for (const today of ESPLANADE_TODAY) ring(group, today.x, lot.y + .08, today.z, today.rx, today.rz);
  figures(group, [[-17, lot.y, -100], [-15.5, lot.y, -100.6], [-16, lot.y, -119], [-20, 0, -78], [-18.6, 0, -78.4], [4, 1.2, -88]]);
  return group;
}

/** The domes these replaced: centre and half sizes. */
const DOMES_TODAY = [{ x: 172.2, z: -100.8, rx: 13.2, rz: 19.2 }, { x: 173.4, z: -57, rx: 15, rz: 15.6 }];

export async function buildGlasshouseCorner(): Promise<THREE.Object3D> {
  const group = new THREE.Group(); group.name = 'Conservatory corner';
  block(group, 174, -.2, -80, 80, .2, 120, '#7f9f6a', 'Garden'); block(group, 194.4, 0, -80, 6, .06, 120, '#e2d9c3', 'Conservatory Avenue'); block(group, 150, 0, -80, 10, .06, 120, '#4a4d52', 'Marina Boulevard');
  for (const house of GLASSHOUSES) group.add(buildMarinaGlasshouse(house).group);
  for (const today of DOMES_TODAY) ring(group, today.x, .1, today.z, today.rx, today.rz);
  figures(group, [[194, 0, -70], [195, 0, -71], [158, 0, -78], [171, 0, -75.5], [194, 0, -108]]);
  return group;
}
